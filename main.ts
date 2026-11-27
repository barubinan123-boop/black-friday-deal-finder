// Deal Beacon — a make.fun Black Friday deal finder entry (Node 22, standard
// library only). The site is the plain static files in app/ beside this file:
// index.html, one stylesheet and three ES modules, no build step, nothing
// loaded over the network. This program hands it in: it copies app/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there with the vendored make.fun library, so the scorer can
// rebuild the same dossier byte for byte. Leave vendor/makefun-frontend.ts
// untouched: the scorer requires the dossier to match what its own copy of
// that library writes.
//
// Serve the site locally with any static server rooted at app/, for example:
//   node --experimental-strip-types serve-check.mjs   (or: npx serve app)
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's caps, as the kit's dossier library takes them: at most 4
// screenshots of at most 256 KiB each, app/ within 993 files and 16 MiB, and
// the dossier text capped at 160 KiB.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
