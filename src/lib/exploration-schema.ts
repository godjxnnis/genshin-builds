import { z } from 'astro/zod';

// Every fact names where it comes from; only facts read in that source may be verified.
const factFields = {
  text: z.string().min(1),
  source: z.url().optional(),
  verified: z.boolean(),
};
const sourced = <T extends { verified: boolean; source?: string }>(f: T) => !f.verified || !!f.source;
const sourceRule = { message: 'verified: true needs a source URL' };

const fact = z.object(factFields).refine(sourced, sourceRule);

const area = z
  .object({
    ...factFields,
    name: z.string().min(1),
    version: z.string().min(1),
    kind: z.enum(['area', 'separate-map']),
    mapUrl: z.url().optional(),
    // Place names inside the area, as labelled on the official HoYoLAB map.
    places: z.array(z.string().min(1)).optional(),
  })
  .refine(sourced, sourceRule);

const mechanic = z
  .object({ ...factFields, name: z.string().min(1), solution: z.string().min(1) })
  .refine(sourced, sourceRule);

const checklistItem = z
  .object({ ...factFields, id: z.string().regex(/^[a-z0-9-]+$/) })
  .refine(sourced, sourceRule);

export const regionSchema = z.object({
  name: z.string().min(1),
  order: z.number().int(),
  version: z.string().min(1),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  mapUrl: z.url().optional(),
  overview: fact,
  unlock: z.array(fact),
  areas: z.array(area),
  mechanics: z.array(mechanic),
  statue: z.array(fact),
  characters: z.array(fact),
  gadgets: z.array(fact),
  checklist: z
    .array(checklistItem)
    .refine((items) => new Set(items.map((i) => i.id)).size === items.length, { message: 'checklist ids must be unique' }),
});

export type Region = z.infer<typeof regionSchema>;
