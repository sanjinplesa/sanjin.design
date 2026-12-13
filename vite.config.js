import { defineConfig } from 'vite';

// The source HTML also opens directly from disk. Vite serves public/ at
// the site root and needs a module entry to bundle the script.
export default defineConfig({
  plugins: [{
    name: 'portfolio-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replaceAll('./public/media/', '/media/')
          .replace('<script defer src="./src/main.js">', '<script type="module" src="./src/main.js">');
      },
    },
  }],
});
