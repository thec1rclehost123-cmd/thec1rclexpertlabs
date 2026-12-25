import { InvalidOperationError, InternalCheckError } from '../../domain/errors.js';
import { activeTicketPricingPhase, assertPromoUsable } from '../../domain/models/event-catalog.js';
import { calculatePricing } from '../../domain/models/pricing.js';

import type { EntityId } from '../../domain/identity.js';
import type { BookingFeePolicy } from '../../domain/models/booking-fee-policy.js';
import type { PromoCode } from '../../domain/models/event-catalog.js';
import type { PricingBreakdown } from '../../domain/models/pricing.js';
import type { TicketAddonSelection } from '../../domain/models/ticket-addon.js';
import type { EventCatalogRepository } from '../../domain/ports/repositories.js';
import type { InventoryService } from '../inventory/inventory-service.js';

/**
 * ─── PricingService (Phase 4) ──────────────────────────────────────────────────
 * Thin wrapper around the domain pricing engine that adds event-catalog lookups.
 * Pure calculation with no side effects — same as `models/pricing.ts` but with
 * repository access for promo code validation.
 */
export class PricingService {
  constructor(
    private readonly deps: {
      eventCatalog: EventCatalogRepository;
      inventory?: Pick<InventoryService, 'getAvailablePricingPhaseQuantity'>;
      bookingFeePolicy?: () => Promise<BookingFeePolicy>;
      /** One injected server clock shared by tier, phase and promo decisions. */
      clock?: () => Date;
    },
  ) {}

  /**
   * Calculates pricing for a set of lines with optional promo code.
   * Validates the promo code against the event catalog.
   */
  async calculate(input: {
    eventId: EntityId;
    lines: {
      tierId: EntityId;
      quantity: number;
      ticketAddons?: { addonId: EntityId; quantityPerEntitlement: number }[];
    }[];
    promoCode?: string | null;
  }): Promise<PricingBreakdown> {
    const { eventId, lines, promoCode } = input;

    // Load event catalog (tiers + promos)
    const catalog = await this.deps.eventCatalog.listTiers(eventId);
    const tierMap = new Map(catalog.map((t) => [t.id, t]));
    const addonCatalog = await this.deps.eventCatalog.listTicketAddons(eventId);
    const addonMap = new Map(addonCatalog.map((addon) => [addon.id, addon]));

    const now = this.deps.clock?.() ?? new Date();
    const seenTiers = new Set<EntityId>();
    const pricingLines = await Promise.all(
      lines.map(async (l) => {
        if (seenTiers.has(l.tierId))
          throw new InvalidOperationError(
            'The same ticket type was added twice. Please add it once and change the quantity.',
          );
        seenTiers.add(l.tierId);
        const tier = tierMap.get(l.tierId);
        if (!tier)
          throw new InternalCheckError(
            `Tier ${l.tierId} not found for event ${eventId}`,
            'A ticket type you chose is no longer available. Please choose your tickets again.',
          );
        if (tier.audienceType === 'STUDENT' || tier.audienceType === 'MEMBER')
          throw new InvalidOperationError("This ticket type isn't available yet.");
        if (tier.status !== 'active')
          throw new InvalidOperationError(`${tier.name} tickets aren't available right now.`);
        if (tier.salesStartAt && Date.parse(tier.salesStartAt) > now.getTime())
          throw new InvalidOperationError(`${tier.name} tickets aren't on sale yet.`);
        if (tier.salesEndAt && Date.parse(tier.salesEndAt) <= now.getTime())
          throw new InvalidOperationError(`${tier.name} ticket sales have ended.`);
        if (
          tier.minPerOrder !== null &&
          tier.minPerOrder !== undefined &&
          l.quantity < tier.minPerOrder
        ) {
          throw new InvalidOperationError(
            `Please choose at least ${tier.minPerOrder} ${tier.name} tickets.`,
          );
        }
        if (
          tier.maxPerUser !== null &&
          tier.maxPerUser !== undefined &&
          l.quantity > tier.maxPerUser
        ) {
          throw new InvalidOperationError(
            `You can buy up to ${tier.maxPerUser} ${tier.name} tickets.`,
          );
        }
        let phase = activeTicketPricingPhase(tier.pricingPhases, now);
        if (phase?.quantity != null) {
          if (!this.deps.inventory)
            throw new InternalCheckError(
              'Quantity-priced availability is unavailable',
              "We couldn't check the ticket price right now. Please try again.",
            );
          const available = await this.deps.inventory.getAvailablePricingPhaseQuantity(
            eventId,
            tier.id,
            phase.id,
            now,
          );
          const units =
            l.quantity * (tier.admissionMode === 'per_person' ? (tier.guestCount ?? 1) : 1);
          if (available < units) phase = null;
        }
        const resolvedTier = phase ? { ...tier, priceInPaise: phase.priceInPaise } : tier;
        const seenAddons = new Set<EntityId>();
        const ticketAddons: TicketAddonSelection[] = (l.ticketAddons ?? []).map((requested) => {
          if (seenAddons.has(requested.addonId)) {
            throw new InvalidOperationError(
              'The same add-on was added twice. Please add it once and change the quantity.',
            );
          }
          seenAddons.add(requested.addonId);
          const addon = addonMap.get(requested.addonId);
          if (!addon || addon.eventId !== eventId || addon.organizationId !== tier.organizationId) {
            throw new InvalidOperationError("This add-on isn't available for this event.");
          }
          if (addon.status !== 'active') {
            throw new InvalidOperationError(`${addon.name} isn't available right now.`);
          }
          if (
            (addon.salesStartAt && Date.parse(addon.salesStartAt) > now.getTime()) ||
            (addon.salesEndAt && Date.parse(addon.salesEndAt) <= now.getTime())
          ) {
            throw new InvalidOperationError(`${addon.name} isn't on sale right now.`);
          }
          if (
            !Number.isSafeInteger(requested.quantityPerEntitlement) ||
            requested.quantityPerEntitlement < 1 ||
            requested.quantityPerEntitlement > addon.maxPerEntitlement
          ) {
            throw new InvalidOperationError(
              `You can add 1 to ${addon.maxPerEntitlement} of ${addon.name} for each ticket.`,
            );
          }
          return {
            addonId: addon.id,
            name: addon.name,
            kind: addon.kind,
            unitPricePaise: addon.priceInPaise,
            quantityPerEntitlement: requested.quantityPerEntitlement,
          };
        });
        return {
          tier: resolvedTier,
          quantity: l.quantity,
          baseAdmissionUnitPricePaise: tier.priceInPaise,
          pricingPhaseName: phase?.name ?? null,
          ticketAddons,
          pricingPhaseId: phase?.id ?? null,
        };
      }),
    );

    let promo: PromoCode | null = null;
    const normalizedPromoCode = promoCode?.trim().toUpperCase();
    if (normalizedPromoCode) {
      promo = await this.deps.eventCatalog.getPromoByCode(normalizedPromoCode, eventId);
      if (!promo)
        throw new InvalidOperationError(
          `Promo code ${normalizedPromoCode} isn't valid. Please check it and try again.`,
        );
      assertPromoUsable(promo, now);
    }

    const pricing = calculatePricing({
      ...(this.deps.bookingFeePolicy ? { feePolicy: await this.deps.bookingFeePolicy() } : {}),
      lines: pricingLines,
      promo: promo ?? undefined,
      currency: 'INR',
    });

    return pricing;
  }
}
