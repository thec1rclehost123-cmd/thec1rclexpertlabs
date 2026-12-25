import {
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../../domain/errors.js';
import {
  acceptEventCoverPolicy,
  proposeEventCoverPolicy,
} from '../../domain/models/event-cover.js';
import { requireOrgAccess } from '../context.js';

import type { EntityId } from '../../domain/identity.js';
import type { EventCoverPolicyTerms } from '../../domain/models/event-cover.js';
import type { ActorContext, ServiceDeps } from '../context.js';

/** Host/Venue draft workflow for an exact-version event-cover policy. */
export class EventCoverPolicyService {
  constructor(private readonly deps: ServiceDeps) {}

  async propose(
    actor: ActorContext,
    eventId: EntityId,
    policyVersion: string,
    terms: Omit<
      EventCoverPolicyTerms,
      'eventId' | 'venueOrganizationId' | 'merchantOrganizationId'
    >,
  ) {
    const event = await this.deps.repositories.events.getById(eventId);
    if (!event) throw new NotFoundError('Event', eventId);
    requireOrgAccess(actor, event.organizationId);
    if (!actor.userId) throw new UnauthorizedError('Please sign in as a Host to do this.');
    if (event.status !== 'draft' && event.status !== 'review') {
      throw new ConflictError('The cover terms must be approved before the event is published.');
    }
    const venue = event.venueId ? await this.deps.repositories.venues.getById(event.venueId) : null;
    if (!venue || venue.status !== 'active') {
      throw new ConflictError('This event needs an active Venue to offer cover.');
    }
    const versionedTerms: EventCoverPolicyTerms = {
      ...terms,
      eventId: event.id,
      venueOrganizationId: venue.organizationId,
      merchantOrganizationId: venue.organizationId,
    };
    if (event.organizationId !== venue.organizationId) {
      const partnership = await this.deps.repositories.partnerships.findByPair(
        event.organizationId,
        venue.id,
      );
      if (!partnership || partnership.status !== 'active') {
        throw new ConflictError('The Host and Venue need an active partnership to offer cover.');
      }
    }
    const proposal = proposeEventCoverPolicy({
      id: this.deps.config.ids(),
      hostOrganizationId: event.organizationId,
      venueOrganizationId: venue.organizationId,
      proposedByUserId: actor.userId,
      policyVersion,
      terms: versionedTerms,
      now: this.deps.config.clock.now(),
    });
    await this.deps.repositories.eventCoverPolicies.createProposal(proposal);
    return proposal;
  }

  async accept(actor: ActorContext, eventId: EntityId, proposalId: EntityId) {
    if (this.deps.config.features.m5CoverPolicyFixtures !== true) {
      throw new ServiceUnavailableError(
        "Cover policies can't be accepted yet. Please try again later.",
      );
    }
    const proposal = await this.deps.repositories.eventCoverPolicies.getProposal(proposalId);
    if (!proposal) throw new NotFoundError('Cover policy proposal', proposalId);
    if (proposal.terms.eventId !== eventId) {
      throw new ConflictError('This cover policy is for a different event.');
    }
    const event = await this.deps.repositories.events.getById(proposal.terms.eventId);
    if (!event) throw new NotFoundError('Event', proposal.terms.eventId);
    if (event.organizationId !== proposal.hostOrganizationId) {
      throw new ConflictError(
        'The Host of this event has changed. Please create a new cover policy.',
      );
    }
    if (event.status !== 'draft' && event.status !== 'review') {
      throw new ConflictError(
        "This cover policy can't be accepted because the event is already published.",
      );
    }
    const venue = event.venueId ? await this.deps.repositories.venues.getById(event.venueId) : null;
    if (
      !venue ||
      venue.status !== 'active' ||
      venue.organizationId !== proposal.venueOrganizationId
    ) {
      throw new ConflictError(
        'The Venue for this event has changed. Please create a new cover policy.',
      );
    }
    requireOrgAccess(actor, venue.organizationId);
    if (!actor.userId) throw new UnauthorizedError('Please sign in as a Venue to do this.');
    if (event.organizationId !== venue.organizationId) {
      const partnership = await this.deps.repositories.partnerships.findByPair(
        event.organizationId,
        venue.id,
      );
      if (!partnership || partnership.status !== 'active') {
        throw new ConflictError('The Host and Venue need an active partnership to offer cover.');
      }
    }
    const acceptance = acceptEventCoverPolicy({
      id: this.deps.config.ids(),
      proposal,
      acceptingVenueOrganizationId: venue.organizationId,
      acceptedByUserId: actor.userId,
      now: this.deps.config.clock.now(),
    });
    return this.deps.repositories.eventCoverPolicies.acceptProposal(acceptance);
  }

  async listForEvent(actor: ActorContext, eventId: EntityId) {
    const event = await this.deps.repositories.events.getById(eventId);
    if (!event) throw new NotFoundError('Event', eventId);
    const venue = event.venueId ? await this.deps.repositories.venues.getById(event.venueId) : null;
    if (
      actor.organizationId !== event.organizationId &&
      (!venue || actor.organizationId !== venue.organizationId)
    ) {
      throw new NotFoundError('Event cover policy', eventId);
    }
    const proposals = await this.deps.repositories.eventCoverPolicies.listProposalsByEvent(eventId);
    return {
      acceptanceEnabled: this.deps.config.features.m5CoverPolicyFixtures === true,
      items: await Promise.all(
        proposals.map(async (proposal) => ({
          proposal,
          acceptance: await this.deps.repositories.eventCoverPolicies.getAcceptance(proposal.id),
        })),
      ),
    };
  }
}
