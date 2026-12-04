import { readFileSync } from "node:fs";

let html = "";

try {
  html = readFileSync(new URL("index.html", `file:///${process.cwd().replace(/\\/g, "/")}/`), "utf8");
} catch {
  const checks = [
    "html lang attribute",
    "meta viewport",
    "title",
    "text Jett Agent Link",
    "role ChatGPT Architect",
    "role Codex Developer",
    "role Claude Code Frontend",
    "role Claude Reviewer",
    "token FOUR-AGENT-001",
    "main element",
    "CSS :focus-visible",
    "CSS prefers-reduced-motion",
    "no HTTP(S) references",
    "no fixed min-width over 320px"
  ];

  for (const name of checks) {
    console.log(`FAIL ${name}`);
  }

  console.log("VALIDATION FAIL");
  process.exit(1);
}

const withoutComments = html
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

const css = [
  ...Array.from(
    withoutComments.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi),
    match => match[1]
  ),
  ...Array.from(
    withoutComments.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi),
    match => match[1] ?? match[2] ?? ""
  )
].join("\n");

const visibleText = withoutComments
  .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#(\d+);/g, (_, value) => String.fromCodePoint(Number(value)))
  .replace(/&#x([\da-f]+);/gi, (_, value) =>
    String.fromCodePoint(Number.parseInt(value, 16))
  )
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<")
  .replace(/&gt;/gi, ">")
  .replace(/&quot;/gi, '"')
  .replace(/&apos;/gi, "'")
  .replace(/\s+/g, " ")
  .trim();

const hasMetaViewport = /<meta\b(?=[^>]*\bname\s*=\s*(?:"viewport"|'viewport'|viewport)(?:\s|\/?>))[^>]*>/i.test(
  withoutComments
);

const fixedMinWidths = Array.from(
  css.matchAll(
    /(?:^|[;{])\s*min-width\s*:\s*([+]?(?:\d+(?:\.\d+)?|\.\d+))px\s*(?:!important\s*)?(?=;|}|$)/gi
  ),
  match => Number(match[1])
);

const checks = [
  ["html lang attribute", /<html\b[^>]*\blang\s*=\s*(?:"[^"]+"|'[^']+'|[^\s"'=<>`]+)/i.test(withoutComments)],
  ["meta viewport", hasMetaViewport],
  ["title", /<title\b[^>]*>[\s\S]*?<\/title\s*>/i.test(withoutComments)],
  ["text Jett Agent Link", visibleText.includes("Jett Agent Link")],
  ["role ChatGPT Architect", visibleText.includes("ChatGPT Architect")],
  ["role Codex Developer", visibleText.includes("Codex Developer")],
  ["role Claude Code Frontend", visibleText.includes("Claude Code Frontend")],
  ["role Claude Reviewer", visibleText.includes("Claude Reviewer")],
  ["token FOUR-AGENT-001", withoutComments.includes("FOUR-AGENT-001")],
  ["main element", /<main\b[^>]*>/i.test(withoutComments)],
  ["CSS :focus-visible", /:focus-visible\b/i.test(css)],
  ["CSS prefers-reduced-motion", /\bprefers-reduced-motion\b/i.test(css)],
  ["no HTTP(S) references", !/https?:\/\//i.test(withoutComments)],
  ["no fixed min-width over 320px", !fixedMinWidths.some(value => value > 320)]
];

let passed = true;

for (const [name, result] of checks) {
  console.log(`${result ? "PASS" : "FAIL"} ${name}`);
  if (!result) passed = false;
}

console.log(passed ? "VALIDATION PASS" : "VALIDATION FAIL");
process.exit(passed ? 0 : 1);