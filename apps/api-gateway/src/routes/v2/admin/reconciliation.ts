import {
  idempotencyKeySchema,
  financialAdjustmentResultSchema,
  opaqueIdSchema,
  adminListQuerySchema,
  providerChargebackDtoSchema,
  providerChargebackListResponseSchema,
  reconciliationDiscrepancyDtoSchema,
  reconciliationDiscrepancyListResponseSchema,
  reconciliationDiscrepancyStateSchema,
  reconciliationRunDtoSchema,
  reconciliationRunListResponseSchema,
  resolveReconciliationDiscrepancySchema,
} from '@c1rcle/contracts/client';
import {
  FinancialPostingService,
  LIST_SCAN_LIMIT,
  searchItems,
  searchList,
} from '@c1rcle/core/application';
import {
  InvalidOperationError,
  isExecutable,
  NotFoundError,
  InternalCheckError,
} from '@c1rcle/core/domain';
import { z } from 'zod';

import type { ReconciliationDiscrepancy } from '@c1rcle/core/domain';

import { listPageInfo, listSearchQuery } from '../../../lib/admin-list.js';
import { csvEscape } from '../../../lib/csv.js';
import { isIdempotencyConflict, runIdempotent } from '../../../lib/v2-idempotency.js';
import { requestMeta } from '../../../lib/v2-request-meta.js';
import { validateV2Response } from '../../../lib/v2-response-validation.js';
import { createV2Services } from '../../../lib/v2-services.js';
import { requireUserId } from '../onboarding.js';
import { mapDomainError } from '../partner/events.js';

import type { FastifyInstance } from 'fastify';

const services = createV2Services();
const commandHeaders = z.looseObject({ 'idempotency-key': idempotencyKeySchema });
const runParam = z.object({ runId: opaqueIdSchema });
const discrepancyParam = z.object({ discrepancyId: opaqueIdSchema });
const chargebacksQuerySchema = adminListQuerySchema.extend({
  status: providerChargebackDtoSchema.shape.status.optional(),
});
const discrepancyQuery = adminListQuerySchema.extend({
  runId: opaqueIdSchema.optional(),
  state: reconciliationDiscrepancyStateSchema.optional(),
});
const adjustmentPayloadSchema = z.object({
  organizationId: opaqueIdSchema,
  amountPaise: z.number().int().positive(),
  direction: z.enum(['credit', 'debit']),
});

function discrepancyDto(item: ReconciliationDiscrepancy) {
  return {
    id: item.id,
    runId: item.runId,
    kind: item.kind,
    state: item.state,
    organizationId: item.organizationId,
    orderId: item.orderId,
    paymentId: item.paymentId,
    payoutId: item.payoutId,
    amountPaise: item.amountPaise,
    currency: item.currency,
    evidence: item.evidence,
    repair: item.repair,
    resolutionReason: item.resolutionReason,
    resolvedBy: item.resolvedBy,
    resolvedAt: item.resolvedAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export default async function adminReconciliationRoutes(fastify: FastifyInstance) {
  fastify.post(
    '/admin/proposals/:proposalId/post-financial-adjustment',
    {
      preHandler: [
        fastify.rateLimit('SENSITIVE_COMMAND'),
        fastify.validateV2({
          params: z.object({ proposalId: opaqueIdSchema }),
          headers: commandHeaders,
        }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const { proposalId } = request.params as { proposalId: string };
      const idempotencyKey = request.v2Headers?.['idempotency-key'];
      const result = await runIdempotent({
        idempotency: services.idempotency,
        request,
        actorId: userId,
        commandName: 'admin.finance.adjustment',
        idempotencyKey,
        context: { path: { proposalId }, body: {} },
        run: async () => {
          const admin = await services.adminAuthority.authorize(userId, 'FINANCIAL_ADJUSTMENT');
          const proposal = await services.adminAuthority.getProposal(userId, proposalId);
          if (proposal.action !== 'FINANCIAL_ADJUSTMENT' || !isExecutable(proposal)) {
            throw new InvalidOperationError("This adjustment hasn't been approved yet.");
          }
          const transition = await services.repos().journalTransition.get();
          if (transition.readModel !== 'financial_journal_v2') {
            throw new InternalCheckError(
              'Financial adjustments require the journal read model to be active',
              "Adjustments aren't available right now. Please try again later.",
            );
          }
          const payload = adjustmentPayloadSchema.parse(proposal.payload);
          const settings = await services.repos().platformSettings.get();
          const now = services.config().clock.now();
          const [journal] = await new FinancialPostingService(
            services.repos().financialJournals,
          ).postManualAdjustment({
            ...payload,
            adjustmentId: proposal.id,
            reason: proposal.reason,
            actorId: admin.id,
            policy: { ...settings.accountingPolicy, capturedAt: now.toISOString() },
            postedAt: now,
          });
          if (!journal) throw new Error('Financial adjustment journal was not posted');
          await services.adminAuthority.record(admin, {
            action: 'FINANCIAL_ADJUSTMENT',
            targetType: 'financial_journal',
            targetId: journal.id,
            before: null,
            after: payload,
            reason: proposal.reason,
            ...requestMeta(request),
          });
          const body = validateV2Response(reply, request, financialAdjustmentResultSchema, {
            adjustmentId: proposal.id,
            organizationId: payload.organizationId,
            amountPaise: payload.amountPaise,
            direction: payload.direction,
            journalId: journal.id,
            postedAt: journal.postedAt,
          });
          if (!body) throw new Error('v2 response validation failed');
          return { statusCode: 200, body };
        },
      }).catch((error: unknown) =>
        isIdempotencyConflict(error)
          ? mapDomainError(reply, request, proposalId, error, { conflictId: idempotencyKey })
          : mapDomainError(reply, request, proposalId, error),
      );
      if (!result) return reply;
      return reply.status(result.statusCode).send(result.body);
    },
  );

  fastify.get(
    '/admin/chargebacks',
    {
      preHandler: [
        fastify.rateLimit('AUTH_READ'),
        fastify.validateV2({ querystring: chargebacksQuerySchema }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      await services.adminAuthority.requireAdmin(userId);
      const query = request.query as z.infer<typeof chargebacksQuerySchema>;
      const payments = await services
        .repos()
        .providerPayments.listAll({ limit: LIST_SCAN_LIMIT, cursor: null });
      const chargebacks = payments.items
        .flatMap((payment) =>
          Object.entries(payment.disputes).map(([disputeId, dispute]) => ({
            disputeId,
            payment,
            dispute,
          })),
        )
        .sort((a, b) =>
          (b.dispute.providerOccurredAt ?? '').localeCompare(a.dispute.providerOccurredAt ?? ''),
        );
      const page = searchItems(
        chargebacks,
        listSearchQuery(query),
        ({ disputeId, payment, dispute }) => [
          disputeId,
          payment.id,
          payment.orderId,
          dispute.reasonCode,
          dispute.reasonDescription,
        ],
        ({ dispute }) => query.status === undefined || dispute.status === query.status,
      );
      const items = await Promise.all(
        page.items.map(async ({ disputeId, payment, dispute }) => {
          const order = payment.orderId
            ? await services.repos().orders.getById(payment.orderId)
            : null;
          return {
            disputeId,
            paymentId: payment.id,
            orderId: payment.orderId,
            organizationId: order?.organizationId ?? null,
            amountPaise: dispute.amountPaise,
            amountDeductedPaise: dispute.amountDeductedPaise,
            currency: payment.currency,
            status: dispute.status,
            reasonCode: dispute.reasonCode,
            reasonDescription: dispute.reasonDescription,
            respondBy: dispute.respondBy,
            phase: dispute.phase,
            evidenceState: dispute.evidenceState,
            providerOccurredAt: dispute.providerOccurredAt,
          };
        }),
      );
      return validateV2Response(reply, request, providerChargebackListResponseSchema, {
        items,
        pageInfo: listPageInfo(
          {
            ...page,
            ...(payments.nextCursor === null ? {} : { searchLimit: payments.items.length }),
          },
          query,
        ),
      });
    },
  );

  fastify.post(
    '/admin/reconciliation/runs',
    {
      preHandler: [
        fastify.rateLimit('SENSITIVE_COMMAND'),
        fastify.validateV2({ headers: commandHeaders }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const v2Headers = request.v2Headers ?? {};
      const result = await runIdempotent({
        idempotency: services.idempotency,
        request,
        actorId: userId,
        commandName: 'admin.reconciliation.run',
        idempotencyKey: v2Headers['idempotency-key'],
        context: { path: {}, body: {} },
        run: async () => {
          const admin = await services.adminAuthority.authorize(userId, 'RECONCILIATION_RUN');
          const run = await services.reconciliation.run(userId);
          await services.adminAuthority.record(admin, {
            action: 'RECONCILIATION_RUN',
            targetType: 'reconciliation_run',
            targetId: run.id,
            before: null,
            after: { status: run.status, discrepancyCount: run.discrepancyCount },
            reason: 'Manual finance reconciliation run',
            ...requestMeta(request),
          });
          const body = validateV2Response(reply, request, reconciliationRunDtoSchema, run);
          if (!body) throw new Error('v2 response validation failed');
          return { statusCode: 201, body };
        },
      }).catch((error: unknown) =>
        isIdempotencyConflict(error)
          ? mapDomainError(reply, request, userId, error, {
              conflictId: v2Headers['idempotency-key'],
            })
          : mapDomainError(reply, request, userId, error),
      );
      if (!result) return reply;
      return reply.status(result.statusCode).send(result.body);
    },
  );

  fastify.get(
    '/admin/reconciliation/runs',
    {
      preHandler: [
        fastify.rateLimit('AUTH_READ'),
        fastify.validateV2({ querystring: adminListQuerySchema }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const query = request.query as z.infer<typeof adminListQuerySchema>;
      await services.adminAuthority.requireAdmin(userId);
      const page = await searchList(
        listSearchQuery(query),
        (slice) => services.reconciliation.listRuns(slice),
        (run) => [run.id, run.status, run.requestedBy],
      );
      return validateV2Response(reply, request, reconciliationRunListResponseSchema, {
        items: page.items,
        pageInfo: listPageInfo(page, query),
      });
    },
  );

  fastify.get(
    '/admin/reconciliation/runs/:runId',
    { preHandler: [fastify.rateLimit('AUTH_READ'), fastify.validateV2({ params: runParam })] },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const { runId } = request.params as z.infer<typeof runParam>;
      await services.adminAuthority.requireAdmin(userId);
      const run = await services.reconciliation.getRun(runId);
      if (!run) return mapDomainError(reply, request, runId, new NotFoundError('run', runId));
      return validateV2Response(reply, request, reconciliationRunDtoSchema, run);
    },
  );

  fastify.get(
    '/admin/reconciliation/discrepancies',
    {
      preHandler: [
        fastify.rateLimit('AUTH_READ'),
        fastify.validateV2({ querystring: discrepancyQuery }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const query = request.query as z.infer<typeof discrepancyQuery>;
      await services.adminAuthority.requireAdmin(userId);
      const page = await searchList(
        listSearchQuery(query),
        (slice) =>
          services.reconciliation.listDiscrepancies({
            ...slice,
            ...(query.runId ? { runId: query.runId } : {}),
            ...(query.state ? { state: query.state } : {}),
          }),
        (item) => [
          item.kind,
          item.id,
          item.orderId,
          item.paymentId,
          item.payoutId,
          item.organizationId,
          item.resolutionReason,
        ],
      );
      return validateV2Response(reply, request, reconciliationDiscrepancyListResponseSchema, {
        items: page.items.map(discrepancyDto),
        pageInfo: listPageInfo(page, query),
      });
    },
  );

  fastify.get(
    '/admin/reconciliation/discrepancies/:discrepancyId',
    {
      preHandler: [
        fastify.rateLimit('AUTH_READ'),
        fastify.validateV2({ params: discrepancyParam }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const { discrepancyId } = request.params as z.infer<typeof discrepancyParam>;
      await services.adminAuthority.requireAdmin(userId);
      const item = await services.reconciliation.getDiscrepancy(discrepancyId);
      if (!item) {
        return mapDomainError(
          reply,
          request,
          discrepancyId,
          new NotFoundError('discrepancy', discrepancyId),
        );
      }
      return validateV2Response(
        reply,
        request,
        reconciliationDiscrepancyDtoSchema,
        discrepancyDto(item),
      );
    },
  );

  fastify.post(
    '/admin/reconciliation/discrepancies/:discrepancyId/retry',
    {
      preHandler: [
        fastify.rateLimit('SENSITIVE_COMMAND'),
        fastify.validateV2({ params: discrepancyParam, headers: commandHeaders }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const { discrepancyId } = request.params as z.infer<typeof discrepancyParam>;
      const idempotencyKey = request.v2Headers?.['idempotency-key'];
      const result = await runIdempotent({
        idempotency: services.idempotency,
        request,
        actorId: userId,
        commandName: 'admin.reconciliation.recheck',
        idempotencyKey,
        context: { path: { discrepancyId }, body: {} },
        run: async () => {
          const item = await services.reconciliation.getDiscrepancy(discrepancyId);
          if (!item) throw new NotFoundError('discrepancy', discrepancyId);
          if (item.repair !== 'recheck_evidence') {
            return {
              statusCode: 409,
              body: {
                error: { code: 'conflict', message: "This problem can't be fixed automatically." },
              },
            };
          }
          const admin = await services.adminAuthority.authorize(userId, 'RECONCILIATION_RUN');
          const run = await services.reconciliation.run(userId);
          await services.adminAuthority.record(admin, {
            action: 'RECONCILIATION_RUN',
            targetType: 'reconciliation_discrepancy',
            targetId: discrepancyId,
            before: { state: item.state },
            after: { recheckRunId: run.id },
            reason: 'Allow-listed evidence recheck',
            ...requestMeta(request),
          });
          const response = validateV2Response(reply, request, reconciliationRunDtoSchema, run);
          if (!response) throw new Error('v2 response validation failed');
          return { statusCode: 201, body: response };
        },
      }).catch((error: unknown) =>
        mapDomainError(reply, request, discrepancyId, error, {
          conflictId: isIdempotencyConflict(error) ? idempotencyKey : undefined,
        }),
      );
      if (!result) return reply;
      return reply.status(result.statusCode).send(result.body);
    },
  );

  fastify.post(
    '/admin/reconciliation/discrepancies/:discrepancyId/resolve',
    {
      preHandler: [
        fastify.rateLimit('SENSITIVE_COMMAND'),
        fastify.validateV2({
          params: discrepancyParam,
          body: resolveReconciliationDiscrepancySchema,
          headers: commandHeaders,
        }),
      ],
    },
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (userId === undefined) return reply;
      const { discrepancyId } = request.params as z.infer<typeof discrepancyParam>;
      const body = request.body as z.infer<typeof resolveReconciliationDiscrepancySchema>;
      const idempotencyKey = request.v2Headers?.['idempotency-key'];
      const result = await runIdempotent({
        idempotency: services.idempotency,
        request,
        actorId: userId,
        commandName: 'admin.reconciliation.resolve',
        idempotencyKey,
        context: { path: { discrepancyId }, body },
        run: async () => {
          const admin = await services.adminAuthority.authorize(userId, 'RECONCILIATION_RESOLVE');
          const before = await services.reconciliation.getDiscrepancy(discrepancyId);
          const item = await services.reconciliation.resolve(discrepancyId, body.reason, userId);
          await services.adminAuthority.record(admin, {
            action: 'RECONCILIATION_RESOLVE',
            targetType: 'reconciliation_discrepancy',
            targetId: discrepancyId,
            before: { state: before?.state ?? null },
            after: { state: item.state },
            reason: body.reason,
            ...requestMeta(request),
          });
          const response = validateV2Response(
            reply,
            request,
            reconciliationDiscrepancyDtoSchema,
            discrepancyDto(item),
          );
          if (!response) throw new Error('v2 response validation failed');
          return { statusCode: 200, body: response };
        },
      }).catch((error: unknown) =>
        mapDomainError(reply, request, discrepancyId, error, {
          conflictId: isIdempotencyConflict(error) ? idempotencyKey : undefined,
        }),
      );
      if (!result) return reply;
      return reply.status(result.statusCode).send(result.body);
    },
  );

  fastify.get('/admin/reconciliation/export.csv', async (request, reply) => {
    reply.header('cache-control', 'private, no-store');
    const userId = requireUserId(request, reply);
    if (userId === undefined) return reply;
    await services.adminAuthority.requireAdmin(userId);
    const rows = await services.reconciliation.listDiscrepancies({ limit: 10_000 });
    const header = [
      'id',
      'runId',
      'kind',
      'state',
      'organizationId',
      'orderId',
      'paymentId',
      'payoutId',
      'amountPaise',
      'currency',
    ];
    const csv = [
      header.join(','),
      ...rows.items.map((item) =>
        [
          item.id,
          item.runId,
          item.kind,
          item.state,
          item.organizationId,
          item.orderId,
          item.paymentId,
          item.payoutId,
          item.amountPaise,
          item.currency,
        ]
          .map(csvEscape)
          .join(','),
      ),
    ].join('\n');
    return reply.type('text/csv; charset=utf-8').send(csv);
  });
}
