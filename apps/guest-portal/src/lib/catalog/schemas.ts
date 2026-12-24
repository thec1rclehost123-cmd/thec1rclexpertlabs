import { z } from 'zod';

/**
 * The parts of the `/api/v2/public/*` responses these pages use. Kept in the app
 * because the shared `@c1rcle/contracts` copy is generated and predates these
 * fields; replace with the generated schemas after the next contracts export.
 */
const eventSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  venueId: z.string().nullable(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  description: z.string(),
  imageUrl: z.string().nullable(),
  startAt: z.string(),
  endAt: z.string().nullable(),
  status: z.string(),
  salesStatus: z.string().optional(),
  tags: z.array(z.string()),
  startingPricePaise: z.number().nullable(),
  activeStartingPricePaise: z.number().nullable().optional(),
  publicLocation: z.object({ name: z.string(), city: z.string().nullable() }).nullish(),
  externalLocation: z
    .object({ name: z.string(), address: z.string().nullable(), city: z.string().optional() })
    .nullish(),
  entryRules: z
    .object({ minimumAge: z.number().nullable(), idRequired: z.boolean().nullable() })
    .nullish(),
});

const addressSchema = z.object({ street: z.string().optional(), city: z.string().optional() });

export const eventDetailSchema = eventSchema.extend({
  venue: z.object({ slug: z.string(), name: z.string(), address: addressSchema }).nullable(),
  organizer: z.object({ slug: z.string(), name: z.string() }).nullable(),
});

const pageInfoSchema = z.object({ hasNextPage: z.boolean() });

export const eventListSchema = z.object({ items: z.array(eventSchema), pageInfo: pageInfoSchema });

export const tierListSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
      priceInPaise: z.number(),
      availabilityStatus: z.string(),
      availableQuantity: z.number(),
      maxPerOrder: z.number().nullable(),
    }),
  ),
});

export const venueSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  capacity: z.number().nullable(),
  city: z.string().nullable(),
  photoUrl: z.string().nullable(),
  coverUrl: z.string().nullish(),
  address: addressSchema,
  facilities: z.array(z.string()),
  genres: z.array(z.string()).default([]),
  menu: z
    .array(
      z.object({
        name: z.string(),
        items: z.array(
          z.object({
            name: z.string(),
            description: z.string().optional(),
            pricePaise: z.number().nullable(),
          }),
        ),
      }),
    )
    .default([]),
});

export const venueListSchema = z.object({ items: z.array(venueSchema), pageInfo: pageInfoSchema });

export const hostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  cities: z.array(z.string()).default([]),
  profile: z
    .object({
      bio: z.string(),
      photoUrl: z.string().nullable(),
      coverUrl: z.string().nullable(),
      city: z.string().nullable(),
      genres: z.array(z.string()),
      instagram: z.string().nullable(),
    })
    .nullable(),
});

export const hostListSchema = z.object({ items: z.array(hostSchema), pageInfo: pageInfoSchema });

export type ApiEvent = z.infer<typeof eventSchema>;
export type ApiEventDetail = z.infer<typeof eventDetailSchema>;
export type ApiTier = z.infer<typeof tierListSchema>['items'][number];
export type ApiVenue = z.infer<typeof venueSchema>;
export type ApiHost = z.infer<typeof hostSchema>;
