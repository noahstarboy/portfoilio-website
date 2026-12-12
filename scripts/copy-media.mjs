/* =====================================================================
   copy-media.mjs — after `vite build`, copy the heavy media that already
   lives at the repo root into dist/ so the deployed site can find it.
   (Vite only copies /public automatically; root media is reused in place
   to avoid committing ~50 MB of video twice.)
   ===================================================================== */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const MEDIA = [
  'video1.mp4', 'video2.mp4', 'video3.mp4', 'video4.mp4', 'video5.mp4',
  'your-image.png',
  'video-editing.png', 'graphic-designing.png',
  'social-media.png', 'web-development.png',
];

mkdirSync(DIST, { recursive: true });
let copied = 0;
for (const f of MEDIA) {
  if (existsSync(f)) { copyFileSync(f, join(DIST, f)); copied++; }
}
console.log(`[copy-media] copied ${copied}/${MEDIA.length} media file(s) -> ${DIST}/`);
