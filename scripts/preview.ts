// Copy only the static build to a *new*, explicitly selected directory.
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
const target = process.argv[2];
if (!target || !target.trim()) throw Error('Specify a new destination directory');
const files = ['sw.js', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'share.jpg'];
for (const name of files) await stat(`dist/${name}`);
await mkdir(resolve(target));
for (const name of files) await copyFile(`dist/${name}`, resolve(target, name));
console.log('Copied', files.length, 'files');
