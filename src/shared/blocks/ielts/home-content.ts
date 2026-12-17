import enCommon from '@/config/locale/messages/en/common.json';
import en from '@/config/locale/messages/en/pages/index.json';
import zhCommon from '@/config/locale/messages/zh/common.json';
import zh from '@/config/locale/messages/zh/pages/index.json';

export const sectionIds = [
  'hero',
  'pain',
  'usage',
  'benefits',
  'report',
  'faq',
  'cta',
] as const;
export type SectionId = (typeof sectionIds)[number];
export const destinations = [
  '/practice?step=goal',
  '/practice?step=report&example=1',
];
export const sectionNames = {
  hero: '首屏介绍',
  pain: '备考难点',
  usage: '练习流程',
  benefits: '产品特色',
  report: '报告示例',
  faq: '常见问题',
  cta: '底部行动按钮',
};
export type HomeContent = {
  fields: Record<string, string>;
  order: SectionId[];
  hidden: SectionId[];
};

function walk(
  value: unknown,
  path: string,
  visit: (path: string, value: string) => string
): unknown {
  if (typeof value === 'string') return visit(path, value);
  if (Array.isArray(value))
    return value.map((item, index) => walk(item, path + '.' + index, visit));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        walk(item, path ? path + '.' + key : key, visit),
      ])
    );
  return value;
}

function defaults(locale: string) {
  const doc = locale === 'zh' ? zh : en;
  const { title, description } = (locale === 'zh' ? zhCommon : enCommon)
    .metadata;
  return { sections: doc.page.sections, seo: { title, description } };
}
export function defaultContent(locale: string): HomeContent {
  const fields: Record<string, string> = {};
  walk(defaults(locale), '', (key, value) => (fields[key] = value));
  return { fields, order: [...sectionIds], hidden: [] };
}
export function renderContent(locale: string, content: HomeContent) {
  return walk(
    defaults(locale),
    '',
    (key, value) => content.fields[key] ?? value
  ) as ReturnType<typeof defaults>;
}
export function validateContent(locale: string, input: HomeContent) {
  const keys = Object.keys(defaultContent(locale).fields);
  if (
    !input ||
    !Array.isArray(input.order) ||
    input.order.length !== sectionIds.length ||
    !sectionIds.every((id) => input.order.includes(id)) ||
    !Array.isArray(input.hidden) ||
    input.hidden.includes('hero') ||
    input.hidden.some((id) => !sectionIds.includes(id)) ||
    !input.fields ||
    Object.keys(input.fields).length !== keys.length ||
    keys.some(
      (k) =>
        typeof input.fields[k] !== 'string' ||
        !input.fields[k].trim() ||
        input.fields[k].length > 3000 ||
        (k.endsWith('.url') && !destinations.includes(input.fields[k]))
    )
  )
    throw new Error('Invalid homepage content');
}
