// Builds the deck page. Usage: node build.mjs [deck.json] [--title "Name"] [--out file.html] [--collector URL|local] [--pages]
// --pages also writes docs/index.html and docs/collector.mjs for GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const get = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const deckFile = args.find((a) => a.endsWith('.json'));
const title = get('--title') || 'AI Roast Deck';
const out = get('--out') || path.join(dir, 'dist', 'ai-roast-deck.html');
// where coding agents download the collector; pass --collector local to use the copy next to the page
const REPO_RAW = 'https://raw.githubusercontent.com/joecervino/ai-roast-deck/main/collector.mjs';
const collector = get('--collector') || REPO_RAW;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
let deck = 'null';
if (deckFile) {
  const d = JSON.parse(fs.readFileSync(deckFile, 'utf8'));
  d.cards = d.cards.filter((c) => !c.private); // the published copy never carries private cards
  deck = JSON.stringify(d).replace(/</g, '\\u003c');
}
let html = read('src/index.html')
  .replace('{{TITLE}}', title)
  .replace('{{DECK_PROMPT}}', () => safe(read('prompts/deck-prompt.md')))
  .replace('{{GATHER_CHAT}}', () => safe(read('prompts/gather-chat.md')))
  .replace('{{GATHER_CODING}}', () => safe(read('prompts/gather-coding.md')))
  .replace('{{APP_JS}}', () => safe(read('src/app.js').split('__COLLECTOR_URL__').join(collector === 'local' ? '' : collector)))
  .replace('<script type="application/json" id="deck-data">null</script>', () => `<script type="application/json" id="deck-data">${deck}</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
// a standalone copy with its own document skeleton, for hosting or local preview
const full = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<style>body{margin:0}[hidden]{display:none!important}</style>\n</head>\n<body>\n' + html + '\n</body>\n</html>\n';
const standalone = out.replace(/\.html$/, '.standalone.html');
fs.writeFileSync(standalone, full);
console.log(`Wrote ${out} (${Math.round(html.length / 1024)} KB) and ${standalone}`);
if (args.includes('--pages')) {
  const docs = path.join(dir, 'docs');
  fs.mkdirSync(docs, { recursive: true });
  fs.writeFileSync(path.join(docs, 'index.html'), full);
  fs.copyFileSync(path.join(dir, 'collector.mjs'), path.join(docs, 'collector.mjs'));
  fs.writeFileSync(path.join(docs, '.nojekyll'), '');
  console.log('Wrote docs/index.html and docs/collector.mjs for GitHub Pages');
}
