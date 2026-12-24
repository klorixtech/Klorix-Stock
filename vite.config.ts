import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Relative base ensures built HTML/CSS/JS/media resolve cleanly on both
    // GitHub Pages (custom domain or repo subpath) and Vercel deployments.
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates GitHub Pages static helpers (.nojekyll + 404.html)
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            // Ensure GitHub Pages serves static assets without Jekyll interference
            const nojekyllPath = path.resolve(distDir, '.nojekyll');
            if (!fs.existsSync(nojekyllPath)) {
              fs.writeFileSync(nojekyllPath, '');
            }
            // SPA fallback for direct URL reloads on GitHub Pages
            const indexHtml = path.resolve(distDir, 'index.html');
            const notFoundHtml = path.resolve(distDir, '404.html');
            if (fs.existsSync(indexHtml)) {
              fs.copyFileSync(indexHtml, notFoundHtml);
            }
            // Preserve custom domain CNAME in built output
            const rootCname = path.resolve(__dirname, 'CNAME');
            const distCname = path.resolve(distDir, 'CNAME');
            if (fs.existsSync(rootCname)) {
              fs.copyFileSync(rootCname, distCname);
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
