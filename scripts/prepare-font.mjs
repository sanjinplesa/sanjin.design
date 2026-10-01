import { readFile, writeFile } from 'node:fs/promises';

// Convert once to keep the TTF parser out of the page bundle.
const loaderUrl = import.meta.resolve('three/addons/loaders/TTFLoader.js');
const source = (await readFile(new URL(loaderUrl), 'utf8'))
  .replace("from 'three'", `from '${import.meta.resolve('three')}'`)
  .replace("from 'https://cdn.jsdelivr.net/npm/opentype.js@1.3.4/+esm'", `from '${import.meta.resolve('opentype.js')}'`);
const { TTFLoader } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const data = await readFile(new URL('../public/fonts/manrope-wordmark.ttf', import.meta.url));
const font = new TTFLoader().parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
await writeFile(new URL('../public/fonts/manrope-wordmark.json', import.meta.url), JSON.stringify(font));
console.log('Wordmark font prepared.');
