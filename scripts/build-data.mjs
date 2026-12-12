import fs from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('public');
const DATA_DIR = path.join(DIST, 'data');
const BUCKET_DIR = path.join(DATA_DIR, 'buckets');
const GH_HEADERS = { 'User-Agent': 'mahan-kosh-pwa-builder' };

const PAINTI = [
  'ੳ','ਅ','ੲ','ਸ','ਹ',
  'ਕ','ਖ','ਗ','ਘ','ਙ',
  'ਚ','ਛ','ਜ','ਝ','ਞ',
  'ਟ','ਠ','ਡ','ਢ','ਣ',
  'ਤ','ਥ','ਦ','ਧ','ਨ',
  'ਪ','ਫ','ਬ','ਭ','ਮ',
  'ਯ','ਰ','ਲ','ਵ','ੜ'
];

const PAINTI_MAP = {
  'ਉ':'ੳ','ਊ':'ੳ','ਓ':'ੳ','ੳ':'ੳ',
  'ਅ':'ਅ','ਆ':'ਅ','ਐ':'ਅ','ਔ':'ਅ',
  'ਇ':'ੲ','ਈ':'ੲ','ਏ':'ੲ','ੲ':'ੲ',
  'ਸ਼':'ਸ','ਖ਼':'ਖ','ਗ਼':'ਗ','ਜ਼':'ਜ','ਫ਼':'ਫ','ਲ਼':'ਲ'
};
for (const ch of PAINTI) PAINTI_MAP[ch] = ch;
const PAINTI_ORDER = Object.fromEntries(PAINTI.map((ch, i) => [ch, i]));

const IND_VOWELS = { 'ਅ':'a','ਆ':'aa','ਇ':'i','ਈ':'ee','ਉ':'u','ਊ':'oo','ਏ':'e','ਐ':'ai','ਓ':'o','ਔ':'au' };
const CONSONANTS = {
  'ਕ':'k','ਖ':'kh','ਗ':'g','ਘ':'gh','ਙ':'ng','ਚ':'ch','ਛ':'chh','ਜ':'j','ਝ':'jh','ਞ':'nj',
  'ਟ':'t','ਠ':'th','ਡ':'d','ਢ':'dh','ਣ':'n','ਤ':'t','ਥ':'th','ਦ':'d','ਧ':'dh','ਨ':'n',
  'ਪ':'p','ਫ':'ph','ਬ':'b','ਭ':'bh','ਮ':'m','ਯ':'y','ਰ':'r','ਲ':'l','ਵ':'v','ੜ':'r',
  'ਸ':'s','ਹ':'h','ਸ਼':'sh','ਖ਼':'kh','ਗ਼':'gh','ਜ਼':'z','ਫ਼':'f','ਲ਼':'l'
};
const NUKTA_MAP = { 'ਸ':'sh','ਖ':'kh','ਗ':'gh','ਜ':'z','ਫ':'f','ਲ':'l' };
const MATRAS = { 'ਾ':'aa','ਿ':'i','ੀ':'ee','ੁ':'u','ੂ':'oo','ੇ':'e','ੈ':'ai','ੋ':'o','ੌ':'au' };
const LABIALS = new Set(['ਪ','ਫ','ਬ','ਭ','ਮ']);

function transliterateWord(word) {
  const chars = Array.from(word.normalize('NFC'));
  let out = '';
  let doubleNext = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i], next = chars[i + 1];
    if (ch === 'ੳ' || ch === 'ਅ' || ch === 'ੲ') {
      if (next && MATRAS[next]) { out += MATRAS[next]; i++; }
      else out += ch === 'ਅ' ? 'a' : ch === 'ੲ' ? 'i' : 'u';
      continue;
    }
    if (IND_VOWELS[ch]) { out += IND_VOWELS[ch]; continue; }
    if (ch === 'ੱ') { doubleNext = true; continue; }
    if (ch === 'ੰ' || ch === 'ਂ') { out += LABIALS.has(next) ? 'm' : 'n'; continue; }
    if (CONSONANTS[ch]) {
      let sound = CONSONANTS[ch];
      if (next === '਼') { sound = NUKTA_MAP[ch] || sound; i++; }
      out += doubleNext ? (sound[0] + sound) : sound;
      doubleNext = false;
      const after = chars[i + 1];
      if (after === '੍') { i++; continue; }
      if (after && MATRAS[after]) { out += MATRAS[after]; i++; continue; }
      if (i < chars.length - 1 || chars.length === 1) out += 'a';
      continue;
    }
    if (ch === '।') { out += '.'; continue; }
    if (ch === '॥') { out += ' ||'; continue; }
    if (ch >= '੦' && ch <= '੯') { out += String(ch.charCodeAt(0) - 0x0A66); continue; }
    out += MATRAS[ch] || ch;
  }
  return out;
}

function transliterate(text) {
  if (!text) return '';
  return text.replace(/[\u0A00-\u0A7F]+/g, (w) => transliterateWord(w));
}

function bucketForId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return (h >>> 0) % 64;
}

function getBaseLetter(hw) {
  const clean = (hw || '').normalize('NFC').replace(/[^\u0A00-\u0A7F]/g, '');
  if (!clean) return '#';
  const ch = clean[0];
  if (clean[1] === '਼' && PAINTI_MAP[ch + '਼']) return PAINTI_MAP[ch + '਼'];
  return PAINTI_MAP[ch] || '#';
}

function extractText(val) {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return val.map(extractText).filter(Boolean).join('\n');
  if (typeof val === 'object') {
    for (const key of ['text', 'definitions', 'body', 'definition', 'gurmukhi', 'meaning', 'content', 'description']) {
      if (val[key]) return extractText(val[key]);
    }
  }
  return '';
}

async function fetchRawGitHubJson(repo, branch, relPath) {
  const encoded = relPath.split('/').map(encodeURIComponent).join('/');
  const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/${encoded}`;
  console.log(`Downloading ${repo}/${relPath}...`);
  let res = await fetch(rawUrl, { headers: GH_HEADERS });
  if (!res.ok) return null;
  let text = await res.text();
  if (text.startsWith('version https://git-lfs.github.com')) {
    const mediaUrl = `https://media.githubusercontent.com/media/${repo}/${branch}/${encoded}`;
    res = await fetch(mediaUrl, { headers: GH_HEADERS });
    if (!res.ok) return null;
    text = await res.text();
  }
  return JSON.parse(text);
}

async function listRepoFiles(repo) {
  const infoRes = await fetch(`https://api.github.com/repos/${repo}`, { headers: GH_HEADERS });
  if (!infoRes.ok) {
    console.log(`Repo ${repo} unavailable (HTTP ${infoRes.status})`);
    return { branch: 'main', files: [] };
  }
  const info = await infoRes.json();
  const branch = info.default_branch || 'main';
  const treeRes = await fetch(
    `https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`,
    { headers: GH_HEADERS }
  );
  if (!treeRes.ok) return { branch, files: [] };
  const tree = await treeRes.json();
  return {
    branch,
    files: (tree.tree || []).filter((x) => x.type === 'blob').map((x) => x.path)
  };
}

async function loadFromRedroyals() {
  const repo = 'redroyals/mahan-kosh-multilingual';
  const { branch, files } = await listRepoFiles(repo);
  if (!files.length) return null;

  console.log('Found redroyals files:', files.filter((f) => f.endsWith('.json')).slice(0, 20));
  const corePath = files.find((f) => f.endsWith('/core.json') || f === 'core.json');
  const gurPath = files.find((f) => /\/(gurmukhi|pa|punjabi|panjabi)\.json$/i.test(f));
  const enPath = files.find((f) => /\/en\.json$/i.test(f));

  if (!corePath) return null;

  const [coreRaw, gurRaw, enRaw] = await Promise.all([
    fetchRawGitHubJson(repo, branch, corePath),
    gurPath ? fetchRawGitHubJson(repo, branch, gurPath) : Promise.resolve({}),
    enPath ? fetchRawGitHubJson(repo, branch, enPath) : Promise.resolve({})
  ]);

  const coreList = Array.isArray(coreRaw)
    ? coreRaw
    : Array.isArray(coreRaw?.entries)
      ? coreRaw.entries
      : Object.entries(coreRaw || {}).map(([id, v]) => ({ id, ...v }));

  const gurMap = gurRaw?.entries || gurRaw || {};
  const enMap = enRaw?.entries || enRaw || {};

  return coreList
    .filter((row) => row && !row.excluded)
    .map((row, idx) => {
      const id = String(row.id ?? idx);
      const hw = String(row.hw ?? row.headword ?? row.word ?? '').normalize('NFC').trim();
      return {
        id,
        hw,
        v: row.vol ?? row.volume ?? null,
        p: row.page ?? null,
        g: extractText(gurMap[id]) || extractText(row.gurmukhi || row.definition || row.text),
        e: extractText(enMap[id]) || extractText(row.en || row.english)
      };
    })
    .filter((r) => r.hw);
}

async function loadFromShabadOS() {
  const repo = 'shabados/library';
  const { branch, files } = await listRepoFiles(repo);
  const mkFiles = files.filter((f) => /mahan/i.test(f));
  console.log('Found shabados/library mahan kosh files:', mkFiles.slice(0, 30));
  const jsonFiles = mkFiles.filter((f) => f.endsWith('.json'));
  if (!jsonFiles.length) return null;

  const records = [];
  for (const jf of jsonFiles) {
    const data = await fetchRawGitHubJson(repo, branch, jf);
    if (!data) continue;
    const arr = Array.isArray(data)
      ? data
      : Object.entries(data).map(([word, def]) => ({ word, def }));
    for (const row of arr) {
      const hw = String(row.word ?? row.hw ?? row.headword ?? row.title ?? '').normalize('NFC').trim();
      const g = extractText(row.def ?? row.definition ?? row.definitions ?? row.meaning ?? row.body ?? row.text);
      if (hw && g) {
        records.push({ id: String(records.length + 1), hw, v: null, p: null, g, e: '' });
      }
    }
  }
  return records.length ? records : null;
}

async function copyStatic(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const items = await fs.readdir(srcDir, { withFileTypes: true });
  for (const item of items) {
    const srcPath = path.join(srcDir, item.name);
    const destPath = path.join(destDir, item.name);
    if (item.isDirectory()) await copyStatic(srcPath, destPath);
    else await fs.copyFile(srcPath, destPath);
  }
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await copyStatic(path.resolve('src'), DIST);
  await fs.mkdir(BUCKET_DIR, { recursive: true });

  let records = await loadFromRedroyals();
  if (!records || !records.length) records = await loadFromShabadOS();

  if (!records || !records.length) {
    // Print BaniDB OpenAPI kosh paths for instant fallback diagnostics
    try {
      const apiRes = await fetch('https://api.banidb.com/v2/openapi.json');
      if (apiRes.ok) {
        const spec = await apiRes.json();
        const koshPaths = Object.keys(spec.paths || {}).filter((p) => /kosh|dict|word|gloss/i.test(p));
        console.log('BaniDB API dictionary paths:', koshPaths);
      }
    } catch {}
    throw new Error('No Mahan Kosh JSON files found in public repos — see logs above.');
  }

  const buckets = Array.from({ length: 64 }, () => ({}));
  const entries = [];
  const letterCounts = {};

  for (const r of records) {
    const roman = transliterate(r.hw).trim();
    const letter = getBaseLetter(r.hw);
    letterCounts[letter] = (letterCounts[letter] || 0) + 1;
    entries.push({ id: r.id, hw: r.hw, roman, letter, order: PAINTI_ORDER[letter] ?? 99 });
    buckets[bucketForId(r.id)][r.id] = {
      hw: r.hw,
      ro: roman,
      v: r.v,
      p: r.p,
      g: r.g,
      e: r.e
    };
  }

  entries.sort((a, b) => a.order - b.order || a.hw.localeCompare(b.hw, 'pa'));

  await fs.writeFile(
    path.join(DATA_DIR, 'index.json'),
    JSON.stringify(entries.map((e) => [e.id, e.hw, e.roman, e.letter]))
  );
  await fs.writeFile(
    path.join(DATA_DIR, 'meta.json'),
    JSON.stringify({
      total: entries.length,
      painti: PAINTI,
      counts: letterCounts,
      builtAt: new Date().toISOString()
    })
  );
  await Promise.all(
    buckets.map((bucket, idx) =>
      fs.writeFile(path.join(BUCKET_DIR, `${idx}.json`), JSON.stringify(bucket))
    )
  );

  console.log(`Build complete! ${entries.length} Mahan Kosh entries indexed into 64 buckets.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
