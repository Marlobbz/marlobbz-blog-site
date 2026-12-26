import { getCollection, type CollectionEntry } from 'astro:content';
import type { SectionConfig } from '../data/home';
import { withBase } from './url';

export interface HomeArticle {
  id: string;
  title: string;
  href: string;
  description?: string;
}

export interface HomeSection {
  id: string;
  title: string;
  href: string;
  description?: string;
  hue: number;
  articles: readonly HomeArticle[];
}

type DocEntry = CollectionEntry<'docs'>;

function isReservedId(id: string): boolean {
  return id === '' || id === '/' || id === 'index' || id === '404' ||
    id.endsWith('/404') || id === 'welcome' || id === 'about';
}

function isArticle(entry: DocEntry, sectionIds: ReadonlySet<string>): boolean {
  return !entry.data.draft && !isReservedId(entry.id) && !sectionIds.has(entry.id) &&
    !/(?:^|[/\\])index\.mdx?$/i.test(entry.filePath ?? '');
}

function toHomeLink({ id, data: { title, description } }: DocEntry): HomeArticle {
  return {
    id,
    title,
    href: withBase(`/${id}/`),
    ...(description !== undefined ? { description } : {}),
  };
}

function compareArticles(a: DocEntry, b: DocEntry): number {
  const aOrder = a.data.sidebar?.order ?? Infinity;
  const bOrder = b.data.sidebar?.order ?? Infinity;
  if (aOrder !== bOrder) return aOrder < bOrder ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Returns published sections in config order, including sections with a parent. */
export function buildHomeSections(
  entries: readonly DocEntry[],
  sections: readonly SectionConfig[],
): readonly HomeSection[] {
  const sectionIds = new Set(sections.map(({ id }) => id));
  const prefixes = [...sectionIds].sort((a, b) => b.length - a.length);
  const buckets = new Map<string, { landing: DocEntry; articles: DocEntry[] }>();

  for (const entry of entries) {
    if (!entry.data.draft && sectionIds.has(entry.id) && !isReservedId(entry.id)) {
      buckets.set(entry.id, { landing: entry, articles: [] });
    }
  }

  for (const entry of entries) {
    if (!isArticle(entry, sectionIds)) continue;
    const sectionId = prefixes.find((id) => entry.id.startsWith(`${id}/`));
    // Do not route articles to a shorter prefix if their own landing is unpublished.
    if (sectionId !== undefined) buckets.get(sectionId)?.articles.push(entry);
  }

  return sections.flatMap(({ id, hue }) => {
    const bucket = buckets.get(id);
    // A missing or draft landing must not produce a broken planet link.
    if (!bucket) return [];
    return {
      ...toHomeLink(bucket.landing),
      hue,
      articles: bucket.articles.sort(compareArticles).map(toHomeLink),
    };
  });
}

/** Loads the published docs and reports eligible articles without a home section. */
export async function loadHomeSections(sections: readonly SectionConfig[]): Promise<readonly HomeSection[]> {
  const entries = await getCollection('docs', ({ data }) => !data.draft);
  const home = buildHomeSections(entries, sections);
  const sectionIds = new Set(sections.map(({ id }) => id));
  const assignedIds = new Set(home.flatMap(({ articles }) => articles.map(({ id }) => id)));
  const unassigned = entries
    .filter((entry) => isArticle(entry, sectionIds) && !assignedIds.has(entry.id))
    .map(({ id }) => id)
    .sort();

  if (unassigned.length > 0) console.warn(`[home-sections] Unassigned docs: ${unassigned.join(', ')}`);
  return home;
}
