import { z } from "zod";
import type { ServiceDate } from "../domain/types";

export const serviceDateSchema = z.custom<ServiceDate>(
  (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value),
  "Expected a YYYY-MM-DD service date",
);

export const dataSourceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  url: z.string().url(),
  retrievedAt: z.string().datetime(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
});

export const serviceDateRangeSchema = z.object({
  start: serviceDateSchema,
  end: serviceDateSchema,
});

export const routeSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  shortName: z.string().min(1),
  longName: z.string().min(1),
  routeType: z.number().int().nonnegative().optional(),
  color: z.string().regex(/^[0-9A-Fa-f]{6}$/).optional(),
});

export const routeManifestEntrySchema = routeSummarySchema.extend({
  dataPath: z.string().min(1),
});

export const manifestSchema = z.object({
  schemaVersion: z.literal(1),
  datasetId: z.string().min(1),
  generatedAt: z.string().datetime(),
  source: dataSourceSchema,
  serviceDateRange: serviceDateRangeSchema,
  routeCatalogPath: z.string().min(1),
  stationCatalogPath: z.string().min(1),
  routes: z.array(routeManifestEntrySchema),
});

export type Manifest = z.infer<typeof manifestSchema>;
