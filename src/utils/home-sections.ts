import type { CollectionEntry } from 'astro:content';
import type { SectionConfig } from '../data/home';
import { buildContentIndex, loadContentIndex, type IndexArticle, type IndexSection } from './content-index';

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

function toHomeLink({ id, title, href, description }: IndexArticle | IndexSection): HomeArticle {
  return { id, title, href, ...(description !== undefined ? { description } : {}) };
}

function projectHomeSections(
  { sectionById, articlesUnder }: Awaited<ReturnType<typeof loadContentIndex>>,
  sections: readonly SectionConfig[],
): readonly HomeSection[] {
  const featured = new Set(sections.map(({ id }) => id));
  const featuredById = new Map<string, string>();
  for (const { id } of sectionById.values()) {
    for (let current: string | undefined = id; current !== undefined; current = sectionById.get(current)?.parentId) {
      if (!featured.has(current)) continue;
      featuredById.set(id, current);
      break;
    }
  }

  return sections.flatMap(({ id, hue }) => {
    const section = sectionById.get(id);
    if (!section) return [];
    return {
      ...toHomeLink(section),
      hue,
      // Descendants without a planet use the closest featured ancestor, without duplication.
      articles: articlesUnder(id).filter(({ sectionId }) => featuredById.get(sectionId) === id).map(toHomeLink),
    };
  });
}

/** Returns published sections in config order, including sections with a parent. */
export function buildHomeSections(
  entries: readonly CollectionEntry<'docs'>[],
  sections: readonly SectionConfig[],
): readonly HomeSection[] {
  return projectHomeSections(buildContentIndex(entries), sections);
}

export async function loadHomeSections(sections: readonly SectionConfig[]): Promise<readonly HomeSection[]> {
  return projectHomeSections(await loadContentIndex(), sections);
}
