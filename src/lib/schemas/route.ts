import { z } from "zod";
import { routeSummarySchema, serviceDateRangeSchema, serviceDateSchema } from "./manifest";

export const directionIdSchema = z.union([z.literal(0), z.literal(1)]);

export const serviceCategorySchema = z.union([
  z.literal("weekday"),
  z.literal("saturday"),
  z.literal("sunday-holiday"),
]);

const stopAvailabilityTypeSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const stopTimeSchema = z.object({
  stationKey: z.string().min(1),
  arrival: z.number().int().nonnegative(),
  departure: z.number().int().nonnegative(),
  stopSequence: z.number().int().positive(),
  pickupType: stopAvailabilityTypeSchema.optional(),
  dropOffType: stopAvailabilityTypeSchema.optional(),
});

export const tripSchema = z.object({
  tripId: z.string().min(1),
  serviceCategory: serviceCategorySchema,
  serviceDates: z.array(serviceDateSchema),
  directionId: directionIdSchema,
  directionLabel: z.string().min(1),
  headsign: z.string().min(1),
  stopTimes: z.array(stopTimeSchema).min(2),
});

export const serviceWindowSchema = z.object({
  category: serviceCategorySchema,
  dates: z.array(serviceDateSchema),
});

export const routeCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  routes: z.array(routeSummarySchema),
});

export const compiledRouteDataSchema = routeSummarySchema.extend({
  schemaVersion: z.literal(1),
  serviceDateRange: serviceDateRangeSchema,
  serviceWindows: z.array(serviceWindowSchema),
  trips: z.array(tripSchema),
});

export type CompiledRouteData = z.infer<typeof compiledRouteDataSchema>;
export type RouteCatalog = z.infer<typeof routeCatalogSchema>;
