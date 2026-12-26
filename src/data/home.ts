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
  /** Short identity line under the name in the galaxy center. Keep it to one line. */
  identity: 'CUMT · 信息安全',
  /** One-line introduction, shown as the lead of the intro section. */
  tagline: '保持好奇，去尝试，也认真记录。',
  /** Intro paragraphs below the galaxy. */
  intro: [
    '在 CUMT 学习信息安全，始终对许多新鲜事物充满好奇。想尝试不同的方向，也在不断探索和经历中积累自己的感悟。',
    '这里记录学习、技术、生活与思考。希望多年以后再次翻开这些文字，还能看见那个不断尝试、不断成长的自己，留下一段属于大学的印记。',
  ],
  aboutHref: '/about/',
  github: 'https://github.com/Marlobbz',
} as const;
