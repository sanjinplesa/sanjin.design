# sanjin.design

A single-screen landing page with restrained typography, a short introduction and contact.

```sh
npm install
npm run dev
```

Local preview: http://127.0.0.1:4322

`npm run build` writes the static site to `dist/`.

Content lives in `index.html`; layout and the subtle glass treatment in `src/style.css`; the pointer reflection in `src/main.js`.

The contact email is pending confirmation. Add its `mailto:` URL to `.contact` in `index.html` and remove `aria-disabled` to activate it. “Good ideas. Made real.” is draft copy.

The heading is ordinary HTML text. Its faint reflection follows the pointer on desktop and stays static on touch devices or when reduced motion is enabled. The page renders without JavaScript or WebGL.
