// Builds the web app into dist/, ready for GitHub Pages. Run with:  npm run build:web
// To serve it from another address, set EXPO_PUBLIC_WEB_URL (no slash at the end).

import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://developer344.github.io/gossip-box';
const SERVER_URL = process.env.EXPO_PUBLIC_SERVER_URL ?? 'wss://d1jqx2kvyyv1tw.cloudfront.net';
const base = new URL(WEB_URL).pathname.replace(/\/$/, '');

// --clear, because Metro would otherwise reuse code built for another address.
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'], {
  stdio: 'inherit',
  env: { ...process.env, EXPO_PUBLIC_WEB_URL: WEB_URL, EXPO_PUBLIC_SERVER_URL: SERVER_URL, WEB_BASE_URL: base },
});

// Expo leaves the links written in public/index.html as they are.
const html = readFileSync('dist/index.html', 'utf8').replace(/href="\/(manifest\.json|icon-)/g, `href="${base}/$1`);
writeFileSync('dist/index.html', html);
// GitHub Pages only knows files, so pages inside the app are answered with 404.html: the app, which then finds its way.
// Invite links get a file of their own, because some apps don't open links that answer "404".
writeFileSync('dist/404.html', html);
writeFileSync('dist/join.html', html);

// The QR reader for browsers without one (see src/lib/scanner.web.ts).
const fromCamera = createRequire(createRequire(import.meta.url).resolve('expo-camera/package.json'));
const fromDetector = createRequire(fromCamera.resolve('barcode-detector'));
copyFileSync(fromDetector.resolve('zxing-wasm/reader/zxing_reader.wasm'), 'dist/zxing_reader.wasm');

console.log(`\nThe web app is in dist/, for ${WEB_URL} with the server at ${SERVER_URL}`);
