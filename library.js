// Bringing papers in: reads BibTeX, shortens venue names, spots papers that are already here,
// and works out the extra notes a staff needs when it gains papers.

const MARKS = { '"': '\u0308', "'": '\u0301', '`': '\u0300', '^': '\u0302', '~': '\u0303', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', k: '\u0328', r: '\u030a' };
const LETTERS = { ss: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', i: 'i', j: 'j' };

// A BibTeX value as ordinary text: accents composed, commands and braces gone.
export function plain(s) {
  const accent = (m, mark, letter) => (letter + MARKS[mark]).normalize('NFC');
  return String(s || '')
    .replace(/\\(["'`^~=.])\s*\{?\\?([a-zA-Z])\}?/g, accent)
    .replace(/\\([uvHckr])\s*\{\\?([a-zA-Z])\}/g, accent)
    .replace(/\\(ss|ae|AE|oe|OE|aa|AA|o|O|l|L|i|j)(?![a-zA-Z])\s*/g, (m, name) => LETTERS[name])
    .replace(/\\([&%$#_])/g, '$1')
    .replace(/\\[a-zA-Z]+\s*/g, '')
    .replace(/[{}]/g, '').replace(/-{2,3}/g, '–').replace(/~/g, ' ').replace(/``|''/g, '"')
    .replace(/\s+/g, ' ').trim();
}

const VENUES = [
  [/extended abstracts.*human factors|^chi ea\b/i, 'CHI EA'], [/human factors in computing systems|^chi\b/i, 'CHI'],
  [/user interface software/i, 'UIST'], [/designing interactive systems/i, 'DIS'], [/new interfaces for musical expression/i, 'NIME'],
  [/intelligent user interfaces/i, 'IUI'], [/creativity (and|&) cognition/i, 'C&C'], [/tangible.*embedded/i, 'TEI'],
  [/human[-–\s]?computer studies|hum\.?[-–\s]*comput\.? stud/i, 'IJHCS'], [/transactions on computer[-–\s]?human|trans\.? comput\.?[-–\s]*hum/i, 'TOCHI'], [/acm on human[-–\s]?computer interaction|acm hum\.?[-–\s]*comput/i, 'PACM HCI'],
  [/journal of human[-–\s]?computer interaction/i, 'IJHCI'], [/interactive,? mobile,? wearable|interact\.? mob\.? wearable/i, 'IMWUT'], [/computers and accessibility/i, 'ASSETS'],
  [/conference on multimedia(?! retrieval)/i, 'ACM MM'], [/neural information processing/i, 'NeurIPS'], [/learning representations/i, 'ICLR'],
  [/society for music information retrieval/i, 'ISMIR'], [/acoustics,? speech/i, 'ICASSP'], [/audio mostly/i, 'Audio Mostly'],
  [/artificial intelligence in education/i, 'AIED'], [/multimodal interaction/i, 'ICMI'], [/visualization and computer graphics/i, 'IEEE TVCG']
];
export function venue(s) {
  for (const [pattern, name] of VENUES) if (pattern.test(s)) return name;
  return s.replace(/^proceedings of (the )?/i, '').slice(0, 90);
}

// One balanced value, starting at s[p]. Returns [text, position after it].
function value(s, p) {
  if (s[p] === '{') { let depth = 0, q = p; for (; q < s.length; q++) { if (s[q] === '\\') q++; else if (s[q] === '{') depth++; else if (s[q] === '}' && !--depth) break; } return [s.slice(p + 1, q), q + 1]; }
  if (s[p] === '"') { let depth = 0, q = p + 1; for (; q < s.length; q++) { if (s[q] === '\\') q++; else if (s[q] === '{') depth++; else if (s[q] === '}') depth--; else if (s[q] === '"' && !depth) break; } return [s.slice(p + 1, q), q + 1]; }
  const bare = /^[^,}\n]*/.exec(s.slice(p, p + 400))[0]; return [bare.trim(), p + bare.length];
}

// Every entry in a piece of BibTeX as { t, a, more, y, v, d, u, k }, the shape the page keeps papers in.
export function readBib(text) {
  const s = String(text || ''), out = []; let i = 0;
  while ((i = s.indexOf('@', i)) >= 0) {
    const open = /^@(\w+)\s*\{\s*([^,\s{}=]*)\s*,/.exec(s.slice(i, i + 400)); if (!open) { i++; continue; }
    const f = {}; let p = i + open[0].length;
    for (;;) { const name = /^[\s,]*([\w-]+)\s*=\s*/.exec(s.slice(p, p + 300)); if (!name) break; const [v, next] = value(s, p + name[0].length); f[name[1].toLowerCase()] = v; p = next; }
    i = p;
    const title = plain(f.title); if (!title) continue;
    const people = plain(f.author || f.editor || '').split(/\s+and\s+/).filter(Boolean), names = people.filter(n => !/^others$/i.test(n)).map(n => { const [last, ...first] = n.split(/\s*,\s*/); return !first.length ? n : /[\u4e00-\u9fff]/.test(last) ? last + first[0] : `${first.reverse().join(' ')} ${last}`; });
    const where = plain(f.booktitle || f.journal || f.journaltitle || f.publisher || f.howpublished || f.school || f.institution || ''), link = plain(f.url || '').replace(/^http:/, 'https:');
    const d = ((f.doi || link).match(/10\.\d{4,9}\/[^\s{}"]+/) || [''])[0], arxiv = /arxiv/i.test(f.archiveprefix || f.eprinttype || where) && f.eprint;
    out.push({ t: title.replace(/\.$/, ''), a: names, more: names.length < people.length, y: +((f.year || f.date || '').match(/\d{4}/) || [0])[0], v: venue(where || (arxiv ? 'arXiv' : '')), d, u: d ? 'https://doi.org/' + d : /^https:\/\//.test(link) ? link : arxiv ? 'https://arxiv.org/abs/' + plain(f.eprint) : '', ...(open[1].toLowerCase() === 'book' ? { k: 'book' } : {}) });
  }
  return out;
}

// Two records are the same paper when the DOI or the title agrees.
const key = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const same = (a, b) => !!(a.d && b.d && a.d.toLowerCase() === b.d.toLowerCase()) || (!!key(a.t) && key(a.t) === key(b.t));

// A staff holds one note per paper, [pitch, beat, length] in a loop of 16 beats. Each extra paper gets a note in the
// middle of the longest gap, a third away from the note before it and still in D major. Fewer papers, fewer notes.
const D_MAJOR = new Set([1, 2, 4, 6, 7, 9, 11]);
function third(pitch, way) { let n = 0; while (n < 2) { pitch += way; if (D_MAJOR.has(((pitch % 12) + 12) % 12)) n++; } return pitch; }
export function melody(base, count) {
  const m = base.slice(0, count).map(n => [...n]); if (!m.length) return m;
  while (m.length < count) {
    let at = 0, gap = 0; m.forEach((n, i) => { const g = (m[i + 1] ? m[i + 1][1] : 16) - n[1]; if (g >= gap) { gap = g; at = i; } });
    const [pitch, beat, length] = m[at], half = gap >= 1 ? Math.round(gap) / 2 : gap / 2, mean = m.reduce((sum, n) => sum + n[0], 0) / m.length;
    m[at][2] = Math.min(length, half); m.splice(at + 1, 0, [third(pitch, pitch > mean ? -1 : 1), beat + half, Math.min(1.5, gap - half)]);
  }
  return m;
}
