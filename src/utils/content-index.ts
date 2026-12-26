import { getCollection, type CollectionEntry } from 'astro:content';
import { withBase } from './url';

export interface IndexArticle {
  id: string;
  title: string;
  href: string;
  description?: string;
  publishedAt?: string;
  dateLabel?: string;
  sectionId: string;
  sectionTitle: string;
}

export interface IndexSection {
  id: string;
  title: string;
  href: string;
  description?: string;
  parentId?: string;
  children: readonly IndexSection[];
  articles: readonly IndexArticle[];
}

interface ContentIndex {
  sectionById: ReadonlyMap<string, IndexSection>;
  articlesUnder(sectionId: string): readonly IndexArticle[];
}

type DocEntry = CollectionEntry<'docs'>;
type MutableSection = Omit<IndexSection, 'children' | 'articles'> & {
  children: MutableSection[];
  articles: IndexArticle[];
};

const directoryIndex = /(?:^|\/)index\.mdx?$/i;
const shanghaiDate = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

function dateLabel(date: string): string {
  const parts = shanghaiDate.formatToParts(new Date(`${date}T00:00:00+08:00`));
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part('year')} 年 ${part('month')} 月 ${part('day')} 日`;
}

function compareId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareOrder(a?: number, b?: number): number {
  const first = a ?? Infinity;
  const second = b ?? Infinity;
  return first < second ? -1 : first > second ? 1 : 0;
}

function compareArticleFields(a: IndexArticle, b: IndexArticle, aOrder?: number, bOrder?: number): number {
  if (a.publishedAt && b.publishedAt) {
    return compareId(b.publishedAt, a.publishedAt) || compareId(a.id, b.id);
  }
  if (a.publishedAt) return -1;
  if (b.publishedAt) return 1;
  return compareOrder(aOrder, bOrder) || compareId(a.id, b.id);
}

export function compareArticles(a: IndexArticle & { order?: number }, b: IndexArticle & { order?: number }): number {
  return compareArticleFields(a, b, a.order, b.order);
}

function isPublished({ id, data }: DocEntry): boolean {
  return !data.draft && id !== '' && id !== '/' && id !== 'index' && id !== '404' &&
    !id.endsWith('/404') && id !== 'welcome' && id !== 'about';
}

function docsPath(filePath?: string): string {
  const normalized = filePath?.replace(/\\/g, '/') ?? '';
  return normalized.match(/(?:^|\/)src\/content\/docs\/(.*)$/)?.[1] ?? normalized.replace(/^\.\//, '');
}

function parentDirectory(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '' : path.slice(0, slash);
}

function toLink({ id, data: { title, description } }: DocEntry) {
  return { id, title, href: withBase(`/${id}/`), ...(description?.trim() ? { description } : {}) };
}

/** Pure builder shared with the homepage projection. Use paths for membership and IDs for URLs. */
export function buildContentIndex(entries: readonly DocEntry[]): ContentIndex & { unassigned: readonly string[] } {
  const published = entries.filter(isPublished).map((entry) => ({ entry, path: docsPath(entry.filePath) }));
  const sectionById = new Map<string, MutableSection>();
  const sectionByDirectory = new Map<string, MutableSection>();
  const sectionOrders = new Map<string, number | undefined>();
  const articleOrders = new Map<string, number | undefined>();
  const unassigned: string[] = [];

  for (const { entry, path } of published) {
    const directory = parentDirectory(path);
    if (!directory || !directoryIndex.test(path)) continue;
    const section: MutableSection = { ...toLink(entry), children: [], articles: [] };
    sectionById.set(entry.id, section);
    sectionByDirectory.set(directory, section);
    sectionOrders.set(entry.id, entry.data.sidebar?.order);
  }

  const nearestSection = (directory: string): MutableSection | undefined => {
    for (let candidate = directory; candidate; candidate = parentDirectory(candidate)) {
      const section = sectionByDirectory.get(candidate);
      if (section) return section;
    }
  };

  for (const [directory, section] of sectionByDirectory) {
    const parent = nearestSection(parentDirectory(directory));
    if (parent) {
      section.parentId = parent.id;
      parent.children.push(section);
    }
  }

  for (const { entry, path } of published) {
    if (directoryIndex.test(path)) continue;
    const section = nearestSection(parentDirectory(path || entry.id));
    if (!section) {
      unassigned.push(entry.id);
      continue;
    }

    const { publishedAt } = entry.data;
    section.articles.push({
      ...toLink(entry),
      ...(publishedAt ? { publishedAt, dateLabel: dateLabel(publishedAt) } : {}),
      sectionId: section.id,
      sectionTitle: section.title,
    });
    articleOrders.set(entry.id, entry.data.sidebar?.order);
  }

  const sortArticles = (a: IndexArticle, b: IndexArticle) =>
    compareArticleFields(a, b, articleOrders.get(a.id), articleOrders.get(b.id));
  for (const section of sectionById.values()) {
    section.children.sort((a, b) => compareOrder(sectionOrders.get(a.id), sectionOrders.get(b.id)) || compareId(a.id, b.id));
    section.articles.sort(sortArticles);
  }

  return {
    sectionById,
    unassigned: unassigned.sort(compareId),
    articlesUnder(sectionId) {
      const section = sectionById.get(sectionId);
      if (!section) return [];
      const pending = [section];
      const articles: IndexArticle[] = [];
      while (pending.length) {
        const current = pending.pop()!;
        for (const article of current.articles) articles.push(article);
        for (const child of current.children) pending.push(child);
      }
      return articles.sort(sortArticles);
    },
  };
}

export async function loadContentIndex(): Promise<ContentIndex> {
  const { sectionById, articlesUnder, unassigned } = buildContentIndex(await getCollection('docs'));
  if (unassigned.length) console.warn(`[content-index] Unassigned docs: ${unassigned.join(', ')}`);
  return { sectionById, articlesUnder };
}
