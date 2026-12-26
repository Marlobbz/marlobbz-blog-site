/**
 * Homepage configuration: who is at the center, and which sections orbit.
 * Section titles, descriptions and links come from the docs collection;
 * this file only decides order and color.
 */

export interface SectionConfig {
  /** Docs entry id of the section's index page, e.g. 'notes' or 'notes/technology'. */
  id: string;
  /** Planet hue (0-360). */
  hue: number;
  /** Parent section id, when this section lives inside another one. */
  parent?: string;
}

/** Ordered: decides planet order around the center and list order on mobile. */
export const SECTIONS: readonly SectionConfig[] = [
  { id: 'notes', hue: 212 },
  { id: 'notes/technology', hue: 168, parent: 'notes' },
  { id: 'essay', hue: 28 },
];

export const PROFILE = {
  name: 'Marlobbz',
  /** File in public/, path without the base. Set to '' to fall back to `initial`. */
  avatar: '/avatar.jpg',
  /** Shown when there is no avatar image. */
  initial: 'M',
  tagline: '学习、探索、记录。',
  intro: '一名在计算机科学与信息安全方向不断学习的学生。这里是我的知识星系：笔记、技术实验和日常随笔，都围绕着同一个人慢慢生长。',
  aboutHref: '/about/',
  github: 'https://github.com/Marlobbz',
} as const;
