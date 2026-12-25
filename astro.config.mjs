
// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  integrations: [
    starlight({
      title: "Marlobbz's Blog",

      customCss: ['./src/styles/custom.css'],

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
            { autogenerate: { directory: 'essays' } },
          ],
        },
      ],
    }),
  ],
});
