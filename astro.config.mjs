
// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://marlobbz.github.io',
  base: '/marlobbz-blog-site',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  prerenderConflictBehavior: 'error',
  integrations: [
    starlight({
      title: "Marlobbz's Blog",
      head: [{ tag: "meta", attrs: { name: "twitter:card", content: "summary" } }],

      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      customCss: ['./src/styles/custom.css'],
      components: {
        ThemeProvider: './src/components/ThemeProvider.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
      },

      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Marlobbz',
        },
      ],

      sidebar: [
        {
          label: '关于本站',
          items: [
            { label: '关于我', slug: 'about' },
          ],
        },
        {
          label: '学习笔记',
          items: [
            { autogenerate: { directory: 'notes' } },
          ],
        },
        {
          label: '随笔记录',
          items: [
            { autogenerate: { directory: 'essay' } },
          ],
        },
      ],
    }),
  ],
});
