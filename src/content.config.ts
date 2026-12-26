import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { regionSchema } from './lib/exploration-schema';

export const collections = {
  exploration: defineCollection({
    loader: glob({ pattern: '*.json', base: './src/data/exploration' }),
    schema: regionSchema,
  }),
};
