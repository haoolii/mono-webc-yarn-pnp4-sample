import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const element = mode === 'element';
  return {
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      // Keep the previous entry resolvable while a dist-first consumer is watching.
      emptyOutDir: false,
      outDir: `dist/${element ? 'web-component' : mode}`,
      lib: {
        entry: `src/${element ? 'register' : mode}.ts`,
        formats: ['es'],
        fileName: () => 'index.js',
      },
      rollupOptions: { external: element ? [] : [/^react(?:-dom)?(?:\/|$)/] },
    },
  };
});
