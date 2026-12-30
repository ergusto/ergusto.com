// Quizbuzz's part of the build: the question bank and fonts go in before the shared scripts are inlined,
// and afterwards the page body is wrapped as a full document.
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const KEY = Buffer.from('quizbuzz');
const CATS = ['hist', 'geo', 'tv', 'film', 'music', 'food', 'words', 'sci', 'xmas'];
const FONTS = [['Shrikhand', 400, 'fontsource-shrikhand-5.3.0/package/files/shrikhand-latin-400-normal.woff2'],
  ['Michroma', 400, 'fontsource-michroma-5.3.0/package/files/michroma-latin-400-normal.woff2'],
  ...[400, 500, 600, 700, 800].map(w => ['Jost', w, `fontsource-jost-5.3.0/package/files/jost-latin-${w}-normal.woff2`])];
const readJSON = async p => JSON.parse(await readFile(p, 'utf8'));
const tryJSON = p => readJSON(p).catch(e => {if (e.code === 'ENOENT') return []; throw e;});

// the bank from questions/verified (or QB_BANK), deduplicated, XOR-scrambled with the key so answers aren't readable in the source
export async function bank(dir) {
  const src = join(dir, process.env.QB_BANK || 'questions/verified'), out = [], seen = new Set();
  for (const c of CATS) {
    const items = [...await readJSON(join(src, c + '.json')), ...await tryJSON(join(src, c + '.pending.json')), ...await tryJSON(join(src, c + '.unverified.json'))];
    items.forEach((it, i) => {
      const a = it.a;
      if (a.length !== 4 || new Set(a).size !== 4 || ![0, 1, 2, 3].includes(it.k) || ![1, 2, 3].includes(it.d)) throw new Error(`bad question ${c} ${i}: ${JSON.stringify(it)}`);
      const key = it.q.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({id: c + '-' + createHash('sha1').update(key).digest('hex').slice(0, 6), c, d: it.d, q: it.q.trim(), a: a.map(s => s.trim()), k: it.k});
    });
  }
  // themed sets (questions/themes/*.json, one category each, e.g. Alan Partridge): {code, category, questions:[{subcategory, question, answer, wrong, d?}]}
  // carry their code as c and their subcategory as s; the game offers each as a question set of its own
  const tdir = join(dir, 'questions/themes');
  for (const f of (await readdir(tdir)).filter(f => f.endsWith('.json')).sort()) {
    const t = await readJSON(join(tdir, f));
    t.questions.forEach((it, i) => {
      const a = [it.answer, ...it.wrong].map(s => s.trim()), d = it.d || 2;
      if (a.length !== 4 || new Set(a).size !== 4 || ![1, 2, 3].includes(d)) throw new Error(`bad question ${f} ${i}: ${JSON.stringify(it)}`);
      const key = it.question.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const k = createHash('sha1').update(key).digest()[0] % 4, opts = a.slice(1);
      opts.splice(k, 0, a[0]);
      out.push({id: t.code + '-' + createHash('sha1').update(key).digest('hex').slice(0, 6), c: t.code, s: it.subcategory, d, q: it.question.trim(), a: opts, k});
    });
  }
  const raw = Buffer.from(JSON.stringify(out));
  console.log(`quizbuzz: ${out.length} questions`);
  return Buffer.from(raw.map((b, i) => b ^ KEY[i % KEY.length])).toString('base64');
}

export async function before(html, {dir}) {
  let faces = '';
  for (const [fam, w, p] of FONTS) faces += `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${(await readFile(join(dir, 'fonts', p))).toString('base64')}) format('woff2')}`;
  const enc = await bank(dir);
  return html.replace('__BANK__', () => enc).replace('/*__FONTS__*/', () => faces);
}

const META = `<meta name="description" content="A family quiz show: a 1960s TV studio on the big screen, a buzzer on everyone's phone, joined by QR code over the same Wi-Fi">
<meta name="theme-color" content="#1d1411">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ergusto.com/quiz/">
<meta property="og:title" content="Quizbuzz">
<meta property="og:description" content="A family quiz show: a 1960s TV studio on the big screen and a buzzer on everyone's phone">
<meta property="og:image" content="https://ergusto.com/quiz/og.png">
<meta property="og:image:alt" content="The Quizbuzz studio: a 1960s TV set with five contestants' podiums">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
`;
export function after(body) {
  if (!body.includes('<title>Quizbuzz</title>\n')) throw new Error('no <title> to put the site meta after');
  return '<!doctype html>\n<html lang="en-GB">\n' + body.replace('<title>Quizbuzz</title>\n', '<title>Quizbuzz</title>\n' + META) + '\n</html>\n';
}
