'use server';

import { revalidatePath } from 'next/cache';

import { requirePermission } from '@/core/rbac/permission';
import {
  validateContent,
  type HomeContent,
} from '@/shared/blocks/ielts/home-content';
import { readHome, writeHome } from '@/shared/models/homepage';

export async function editHome(
  locale: string,
  revision: string,
  operation: 'save' | 'publish' | 'restore',
  content: HomeContent
) {
  await requirePermission({ code: 'admin.homepage.write' });
  if (
    !['zh', 'en'].includes(locale) ||
    !['save', 'publish', 'restore'].includes(operation)
  )
    throw new Error('Invalid request');
  validateContent(locale, content);
  const { state, key, raw } = await readHome(locale);
  if (state.revision !== revision) return null;
  if (operation === 'restore' && !state.previous)
    throw new Error('No previous version');
  const next = { ...state, draft: content, revision: crypto.randomUUID() };
  if (operation !== 'save') {
    next.previous = state.live;
    next.live = operation === 'restore' ? state.previous! : content;
    next.draft = next.live;
  }
  if (!(await writeHome(key, raw, next))) return null;
  if (operation !== 'save') revalidatePath(locale === 'zh' ? '/zh' : '/');
  return next;
}
