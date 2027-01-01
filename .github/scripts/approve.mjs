// Runs when the owner puts the label "approved" on a suggestion.
// Reads the plain lines of the issue, checks them, and adds the papers to added.json, which the page loads on top of works.json.
// The text of an issue is written by strangers: it only ever passes through this script as data.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const read = (file, otherwise) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return otherwise; } };
const frame = read('frame.json'), works = read('works.json', []), added = read('added.json', []), number = String(process.env.NUMBER || '0').replace(/\D/g, '');
const KEYS = { t: ['标题', 'title'], a: ['作者', 'authors', 'author'], y: ['年份', 'year'], v: ['会议或期刊', 'venue'], u: ['链接', 'link'], s: ['分类', 'group'], th: ['主题', 'topics', 'topic'], n: ['介绍', 'summary'] };
const bare = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), same = (a, b) => !!(a.d && b.d && a.d.toLowerCase() === b.d.toLowerCase()) || (!!bare(a.t) && bare(a.t) === bare(b.t));   // the same test as in library.js
const key = name => Object.keys(KEYS).find(k => KEYS[k].includes(name.trim().toLowerCase())), plain = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), fold = s => s.toLowerCase().replace(/\s+/g, '');

export function parse(body) {
  const papers = [];
  for (const raw of String(body || '').split(/\r?\n/)) {
    if (/^\s*---+\s*$/.test(raw)) break; const m = /^\s*[-*]\s*([^:：]{1,20})[:：]\s*(.*)$/.exec(raw), k = m && key(m[1]); if (!k) continue;
    if (k === 't') papers.push({}); if (papers.length) papers[papers.length - 1][k] = m[2];
  }
  return papers.slice(0, 40).map(p => {
    const people = plain(p.a, 1500), u = plain(p.u, 600), named = (list, text) => list.find(o => [o.id, o.zh, o.en, o.sz, o.se].filter(Boolean).some(n => fold(n) === fold(text)));
    return { t: plain(p.t, 400), a: people.replace(/,?\s*et al\.?$/i, '').split(/[,，;；、]/).map(x => x.trim()).filter(Boolean).slice(0, 80), more: /et al\.?$/i.test(people), y: Math.round(+plain(p.y, 6)) || 0, v: plain(p.v, 120), u: /^https:\/\/[^\s"']+$/.test(u) ? u : '', d: (u.match(/10\.\d{4,9}\/[^\s"']+/) || [''])[0], s: named(frame.sections, plain(p.s, 60))?.id || '', th: plain(p.th, 200).split(/[,，、]/).map(x => named(frame.threads, x.trim())?.id).filter(Boolean).join(''), zh: plain(p.n, 1200), en: plain(p.n, 1200) };
  });
}

const papers = parse(process.env.BODY), have = [...works, ...added], ok = [], seen = [], wrong = [];
papers.forEach((w, i) => {
  if (!w.t || w.y < 1800 || w.y > 2100) return wrong.push(`${w.t || `#${i + 1}`}：标题或年份不对 (title or year)`); if (!w.s) return wrong.push(`${w.t}：还没有分类 (no group)`);
  if ([...have, ...ok].some(o => same(o, w))) return seen.push(w.t); ok.push({ id: `g${number}${String.fromCharCode(97 + i % 26)}${i > 25 ? i : ''}`, ...w });
});
if (!papers.length) wrong.push('没有读到文献，请保留“- 标题: …”这样的格式 (nothing to read; keep the “- Title: …” lines)');
if (!wrong.length && ok.length) writeFileSync('added.json', JSON.stringify([...added.filter(w => !ok.some(o => o.id === w.id)), ...ok], null, 1) + '\n');

const list = L => L.map(t => `- ${t.replace(/([\\`*_[\]#])/g, '\\$1').replace(/@/g, '@\u200b')}`).join('\n'), groups = frame.sections.map(s => `${s.zh} / ${s.en}`).join('；');
writeFileSync('answer.md', wrong.length ? `还不能加进来，请改好上面的内容，再重新加一次 approved 标签。\nNot added yet. Please correct the text above and set the label approved again.\n\n${list(wrong)}\n\n可选的分类 (groups): ${groups}\n`
  : `${ok.length ? `已经加进 FretRoom，几分钟后就能看到。Added to FretRoom; it shows up within a few minutes.\n\n${list(ok.map(w => w.t))}\n` : ''}${seen.length ? `\n库里已经有了，没有重复添加 (already there):\n\n${list(seen)}\n` : ''}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `added=${wrong.length ? 0 : ok.length}\nproblem=${wrong.length ? 1 : 0}\n`);
console.log(`added ${wrong.length ? 0 : ok.length}, already there ${seen.length}, problems ${wrong.length}`);
