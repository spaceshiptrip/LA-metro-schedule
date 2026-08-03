import { z } from "zod";

export const manifestSchema = z.object({
  schemaVersion: z.number().int().positive(),
  generatedAt: z.string(),
  routes: z.array(z.string()),
});

export type Manifest = z.infer<typeof manifestSchema>;
