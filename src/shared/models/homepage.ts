import { cache } from 'react';
import { and, eq } from 'drizzle-orm';

import { db } from '@/core/db';
import { config } from '@/config/db/schema';
import {
  defaultContent,
  type HomeContent,
} from '@/shared/blocks/ielts/home-content';

export type HomeVersion = {
  revision: string;
  draft: HomeContent;
  live: HomeContent;
  previous: HomeContent | null;
};
export async function readHome(locale: string) {
  const key = 'homepage:' + locale;
  const [row] = await db()
    .select({ value: config.value })
    .from(config)
    .where(eq(config.name, key));
  const raw: string | null = row?.value ?? null;
  const initial = defaultContent(locale);
  const state: HomeVersion = raw
    ? JSON.parse(raw)
    : { revision: 'initial', draft: initial, live: initial, previous: null };
  return { state, raw, key };
}
export const liveHome = cache(async (locale: string) => {
  try {
    return (await readHome(locale)).state.live;
  } catch {
    return defaultContent(locale);
  }
});
export async function writeHome(
  key: string,
  raw: string | null,
  state: HomeVersion
) {
  const value = JSON.stringify(state);
  const rows =
    raw === null
      ? await db()
          .insert(config)
          .values({ name: key, value })
          .onConflictDoNothing()
          .returning({ name: config.name })
      : await db()
          .update(config)
          .set({ value })
          .where(and(eq(config.name, key), eq(config.value, raw)))
          .returning({ name: config.name });
  return rows.length === 1;
}
