import { z } from "zod";

export const stationSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string()),
  lat: z.number().optional(),
  lon: z.number().optional(),
  routes: z.array(z.string().min(1)),
});

export const stationCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  stations: z.array(stationSchema),
});

export type Station = z.infer<typeof stationSchema>;
export type StationCatalog = z.infer<typeof stationCatalogSchema>;
