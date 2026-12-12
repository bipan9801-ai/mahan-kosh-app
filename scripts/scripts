import fs from 'node:fs/promises';
import path from 'node:path';

const REPO = 'redroyals/mahan-kosh-multilingual';
const BRANCH = 'main';
const DIST = path.resolve('dist');
const DATA_DIR = path.join(DIST, 'data');
const BUCKET_DIR = path.join(DATA_DIR, 'buckets');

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

// --- Gurmukhi to Phonetic English Transliterator ---
const IND_VOWELS = {
  'ਅ':'a','ਆ':'aa','ਇ':'i','ਈ':'ee','ਉ':'u','ਊ':'oo',
  'ਏ':'e','ਐ':'ai','ਓ':'o','ਔ':'au'
};

const CONSONANTS = {
  'ਕ':'k','ਖ':'kh','ਗ':'g','ਘ':'gh','ਙ':'ng',
  'ਚ':'ch','ਛ':'chh','ਜ':'j','ਝ':'jh','ਞ':'nj',
  'ਟ':'t','ਠ':'th','ਡ':'d','ਢ':'dh','ਣ':'n',
  'ਤ':'t','ਥ':'th','ਦ':'d','ਧ':'dh','ਨ':'n',
  'ਪ':'p','ਫ':'ph','ਬ':'b','ਭ':'bh','ਮ':'m',
  'ਯ':'y','ਰ':'r','ਲ':'l','ਵ':'v','ੜ':'r',
  'ਸ':'s','ਹ':'h',
  'ਸ਼':'sh','ਖ਼':'kh','ਗ਼':'gh','ਜ਼':'z','ਫ਼':'f','ਲ਼':'l'
};

const NUKTA_MAP = {
  'ਸ':'sh','ਖ':'kh','ਗ':'gh','ਜ':'z','ਫ':'f','ਲ':'l'
};

const MATRAS = {
  'ਾ':'aa','ਿ':'i','ੀ':'ee','ੁ':'u','ੂ':'oo',
  'ੇ':'e','ੈ':'ai','ੋ':'o','ੌ':'au'
};

const LABIALS = new Set(['ਪ','ਫ','ਬ','ਭ','ਮ']);

function transliterateWord(word) {
  const chars = Array.from(word.normalize('NFC'));
  let out = '';
  let doubleNext = false;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (ch === 'ੳ' || ch === 'ਅ' || ch === 'ੲ') {
      if (next && MATRAS[next]) {
        out += MATRAS[next];
        i++;
      } else {
        out += ch === 'ਅ' ? 'a' : ch === 'ੲ' ? 'i' : 'u';
      }
      continue;
    }

    if (IND_VOWELS[ch]) {
      out += IND_VOWELS[ch];
      continue;
    }

    if (ch === 'ੱ') {
      doubleNext = true;
      continue;
    }

    if (ch === 'ੰ' || ch === 'ਂ') {
      const look = chars[i + 1];
      out += LABIALS.has(look) ? 'm' : 'n';
      continue;
    }

    if (CONSONANTS[ch]) {
      let sound = CONSONANTS[ch];
      if (next === '਼') {
        sound = NUKTA_MAP[ch] || sound;
        i++;
      }

      if (doubleNext) {
        out += sound[0] + sound;
        doubleNext = false;
      } else {
        out += sound;
      }

      const after = chars[i + 1];
      if (after === '੍') {
        i++;
        continue;
      }
      if (after && MATRAS[after]) {
        out += MATRAS[after];
        i++;
        continue;
      }

      const isLastPhoneme =
        i === chars.length - 1 ||
        (i === chars.length - 2 && (chars[i + 1] === '।'));

      if (!isLastPhoneme || chars.length === 1) {
        out += 'a';
      }
      continue;
    }

    if (ch === '।') { out += '.'; continue; }
    if (ch === '॥') { out += ' ||'; continue; }
    if (ch >= '੦' && ch <= '੯') {
      out += String(ch.charCodeAt(0) - 0x0A66);
      continue;
    }
    if (MATRAS[ch]) { out += MATRAS[ch]; continue; }

    out += ch;
  }

  return out;
}

function transliterate(text) {
  if (!text) return '';
  return text.replace(/[\u0A00-\u0A7F]+/g, (w) => transliterateWord(w));
}

function bucketForId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  }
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
    for (const key of ['definitions', 'body', 'text', 'definition', 'gurmukhi', 'meaning', 'content']) {
      if (val[key]) return extractText(val[key]);
    }
  }
  return '';
}

async function fetchJson(relPath) {
  const rawUrl = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${relPath}`;
  console.log(`Downloading ${relPath}...`);
  let res = await fetch(rawUrl);
  if (!res.ok) throw new Error(`Failed to fetch ${rawUrl}: ${res.status}`);
  let text = await res.text();

  if (text.startsWith('version https://git-lfs.github.com')) {
    const mediaUrl = `https://media.githubusercontent.com/media/${REPO}/${BRANCH}/${relPath}`;
    console.log(`Switching to Git LFS media URL for ${relPath}...`);
    res = await fetch(mediaUrl);
    if (!res.ok) throw new Error(`Failed to fetch ${mediaUrl}: ${res.status}`);
    text = await res.text();
  }
  return JSON.parse(text);
}

async function copyStatic(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const items = await fs.readdir(srcDir, { withFileTypes: true });
  for (const item of items) {
    const srcPath = path.join(srcDir, item.name);
    const destPath = path.join(destDir, item.name);
    if (item.isDirectory()) {
      await copyStatic(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await copyStatic(path.resolve('src'), DIST);
  await fs.mkdir(BUCKET_DIR, { recursive: true });

  const [coreRaw, gurRaw, enRaw] = await Promise.all([
    fetchJson('data/entries/core.json'),
    fetchJson('data/entries/gurmukhi.json'),
    fetchJson('data/entries/en.json')
  ]);

  const coreList = Array.isArray(coreRaw)
    ? coreRaw
    : Object.entries(coreRaw).map(([id, v]) => ({ id, ...v }));

  const buckets = Array.from({ length: 64 }, () => ({}));
  const entries = [];
  const letterCounts = {};

  for (const row of coreList) {
    if (!row || row.excluded) continue;
    const id = String(row.id ?? '');
    const hw = String(row.hw ?? row.headword ?? '').normalize('NFC').trim();
    if (!id || !hw) continue;

    const roman = transliterate(hw).trim();
    const gur = extractText(gurRaw[id]);
    const en = extractText(enRaw[id]);
    const letter = getBaseLetter(hw);
    letterCounts[letter] = (letterCounts[letter] || 0) + 1;

    entries.push({
      id,
      hw,
      roman,
      letter,
      order: PAINTI_ORDER[letter] ?? 99
    });

    const b = bucketForId(id);
    buckets[b][id] = {
      hw,
      ro: roman,
      v: row.vol ?? row.volume ?? null,
      p: row.page ?? null,
      g: gur,
      e: en
    };
  }

  entries.sort((a, b) => a.order - b.order || a.hw.localeCompare(b.hw, 'pa'));

  const indexData = entries.map((e) => [e.id, e.hw, e.roman, e.letter]);

  await fs.writeFile(
    path.join(DATA_DIR, 'index.json'),
    JSON.stringify(indexData)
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
      fs.writeFile(
        path.join(BUCKET_DIR, `${idx}.json`),
        JSON.stringify(bucket)
      )
    )
  );

  console.log(`Build complete! ${entries.length} Mahan Kosh entries indexed into 64 buckets.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
