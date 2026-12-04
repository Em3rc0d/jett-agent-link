import { readFile } from 'node:fs/promises';

const target = new URL('./index.html', import.meta.url);
let html;

try {
  html = await readFile(target, 'utf8');
} catch (error) {
  console.error(`FAIL index.html readable: ${error.code ?? error.message}`);
  console.error('VALIDATION FAIL');
  process.exit(1);
}

const checks = [];
const check = (name, passes) => checks.push({ name, passes: Boolean(passes) });
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const visibleText = html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
  .replace(/<!--([\s\S]*?)-->/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/\s+/g, ' ')
  .trim();

check('html lang attribute', /<html\b[^>]*\blang\s*=\s*(["'])en\1[^>]*>/i.test(html));
check(
  'meta viewport',
  /<meta\b(?=[^>]*\bname\s*=\s*(["'])viewport\1)(?=[^>]*\bcontent\s*=\s*(["'])[^"']*width\s*=\s*device-width[^"']*\2)[^>]*>/i.test(html),
);
check('title', /<title\b[^>]*>\s*[^<]*Jett Agent Link[^<]*<\/title\s*>/i.test(html));
check('text Jett Agent Link', /(^|\s)Jett Agent Link(?=\s|$)/.test(visibleText));

const roles = [
  'ChatGPT Architect',
  'Codex Developer',
  'Claude Code Frontend',
  'Claude Reviewer',
];
check(
  'all four role names exactly',
  roles.every((role) => (visibleText.match(new RegExp(escapeRegExp(role), 'g')) ?? []).length === 1),
);
check('token FOUR-AGENT-001', visibleText.includes('FOUR-AGENT-001'));
check('run ID R1-20261204-B', visibleText.includes('R1-20261204-B'));
check('main element', /<main\b[^>]*>[\s\S]*?<\/main\s*>/i.test(html));
check('CSS :focus-visible', /:focus-visible\b/i.test(html));
check('CSS prefers-reduced-motion', /@media\s*\([^)]*prefers-reduced-motion\s*:\s*reduce[^)]*\)/i.test(html));
check('no http:// or https:// references', !/https?:\/\//i.test(html));

const oversizedMinWidth = /min-width\s*:\s*(\d*\.?\d+)px\b/gi;
let match;
let hasMinWidthOver320 = false;
while ((match = oversizedMinWidth.exec(html)) !== null) {
  if (Number(match[1]) > 320) {
    hasMinWidthOver320 = true;
    break;
  }
}
check('no fixed CSS min-width greater than 320px', !hasMinWidthOver320);

for (const { name, passes } of checks) {
  console.log(`${passes ? 'PASS' : 'FAIL'} ${name}`);
}

const valid = checks.every(({ passes }) => passes);
console.log(`VALIDATION ${valid ? 'PASS' : 'FAIL'}`);
process.exit(valid ? 0 : 1);