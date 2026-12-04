import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;
let failed = 0;

function report(ok, label, detail = '') {
  const status = ok ? 'PASS' : 'FAIL';
  console.log(`${status} ${label}${detail ? ` — ${detail}` : ''}`);
  if (ok) passed += 1;
  else failed += 1;
}

async function text(relativePath) {
  try {
    return await readFile(path.join(root, relativePath), 'utf8');
  } catch {
    return null;
  }
}

const requiredFiles = [
  'index.html',
  '404.html',
  'robots.txt',
  'README.md',
  'assets/css/tokens.css',
  'assets/css/base.css',
  'assets/css/components.css',
  'assets/css/sections.css',
  'assets/css/responsive.css',
  'assets/js/main.js',
  'assets/images/hero/hero-detailing.webp',
  'assets/images/services/service-polish.webp',
  'assets/images/services/service-ceramic.webp',
  'assets/images/services/service-interior.webp',
  'docs/CREATIVE-DIRECTION.md',
  'docs/DESIGN-SYSTEM.md',
  'docs/CONTENT-STRATEGY.md',
  'docs/IMAGE-MANIFEST.json',
  'docs/IMAGE-PROMPTS.md',
  'docs/VALIDATION-REPORT.md',
];

const fileContents = new Map();
for (const file of requiredFiles) {
  const contents = await text(file);
  fileContents.set(file, contents);
  report(contents !== null, `Required file: ${file}`);
}

const html = fileContents.get('index.html');
const cssFiles = requiredFiles.filter((file) => file.endsWith('.css'));
const css = cssFiles.map((file) => fileContents.get(file) ?? '').join('\n');
const js = fileContents.get('assets/js/main.js');
const frontend = [html ?? '', css, js ?? '', fileContents.get('404.html') ?? ''].join('\n');

report(html !== null && /<html\b[^>]*\blang\s*=\s*["']es(?:-[A-Za-z]{2})?["']/i.test(html), 'HTML language is Spanish');
report(html !== null && /<meta\b[^>]*\bname\s*=\s*["']viewport["'][^>]*\bcontent\s*=\s*["'][^"']+["']/i.test(html), 'Viewport meta is present');
report(html !== null && /<title>\s*[^<]{2,}\s*<\/title>/i.test(html), 'Non-empty page title is present');
report(html !== null && /<meta\b[^>]*\bname\s*=\s*["']description["'][^>]*\bcontent\s*=\s*["'][^"']{20,}["']/i.test(html), 'Meta description is present');

for (const id of ['hero', 'services', 'process', 'benefits', 'faq', 'request']) {
  const pattern = new RegExp(`\\bid\\s*=\\s*["']${id}["']`, 'i');
  report(html !== null && pattern.test(html), `Required section ID: ${id}`);
}

let manifest = null;
const manifestText = fileContents.get('docs/IMAGE-MANIFEST.json');
try {
  manifest = manifestText === null ? null : JSON.parse(manifestText);
} catch {
  manifest = null;
}
const manifestPaths = Array.isArray(manifest?.assets)
  ? manifest.assets.map((asset) => asset?.filename).filter((filename) => typeof filename === 'string')
  : [];
report(manifestPaths.length === 4, 'Image manifest contains exactly four asset paths');
for (const imagePath of manifestPaths) {
  report(html !== null && html.includes(imagePath), `Manifest image referenced: ${imagePath}`);
}

const imageAttributes = html?.match(/<(?:img|source)\b[^>]*(?:src|srcset)\s*=\s*["'][^"']+["'][^>]*>/gi) ?? [];
report(html !== null && !imageAttributes.some((tag) => /(?:src|srcset)\s*=\s*["'](?:https?:)?\/\//i.test(tag)), 'No remote image src/srcset');
report(html !== null && !/data\s*:\s*image|base64/i.test(frontend), 'No data-image or Base64 embedding');
report(html !== null && !/\b(?:react|react-dom|vue|angular|next(?:\.js)?|tailwind|bootstrap)\b/i.test(frontend), 'No prohibited framework or UI library');

report(cssFiles.every((file) => fileContents.get(file) !== null) && /:focus-visible\b/i.test(css), 'CSS includes :focus-visible');
report(cssFiles.every((file) => fileContents.get(file) !== null) && /@media\s*\([^)]*prefers-reduced-motion\s*:\s*reduce[^)]*\)/i.test(css), 'CSS includes prefers-reduced-motion: reduce');

const typographyRules = [...css.matchAll(/(?:^|})\s*(?::root|html|body|html\s*,\s*body|body\s*,\s*html)\s*\{([^}]*)\}/gims)];
const hasBaseTypography = typographyRules.some((match) => {
  const values = [...match[1].matchAll(/font-size\s*:\s*([0-9]*\.?[0-9]+)\s*(px|rem)\b/gi)];
  return values.some((value) => value[2].toLowerCase() === 'px' ? Number(value[1]) >= 16 : Number(value[1]) >= 1);
});
report(cssFiles.every((file) => fileContents.get(file) !== null) && hasBaseTypography, 'Base body/root typography intent is at least 16px');

report(js !== null && /navigator\s*\.\s*clipboard|\bClipboard\b/.test(js), 'main.js uses the Clipboard API');
report(js !== null && !/\bfetch\s*\(|\bXMLHttpRequest\b/.test(js), 'main.js does not use fetch or XMLHttpRequest');

const prohibitedClaims = [
  { label: '4.9/5', pattern: /\b4[.,]9\s*\/\s*5\b/i },
  { label: '500+', pattern: /\b500\s*\+/i },
  { label: '+3 años', pattern: /\+\s*3\s+a(?:ñ|n|Ã±|\?\?)os\b/i },
];
for (const claim of prohibitedClaims) {
  report(html !== null && !claim.pattern.test(frontend), `No prohibited claim: ${claim.label}`);
}

console.log(`SUMMARY ${passed} PASS / ${failed} FAIL / ${passed + failed} TOTAL`);
console.log(failed === 0 ? 'VALIDATION PASS' : 'VALIDATION FAIL');
if (failed !== 0) process.exitCode = 1;