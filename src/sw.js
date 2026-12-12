// --- Mahan Kosh Modern PWA Client ---
const ABBREVIATIONS = {
  'ਸੰ.': 'Sanskrit (ਸੰਸਕ੍ਰਿਤ)',
  'ਫ਼ਾ.': 'Persian (ਫ਼ਾਰਸੀ)',
  'ਅ਼.': 'Arabic (ਅਰਬੀ)',
  'ਅ.': 'Arabic (ਅਰਬੀ)',
  'ਸੰਗ੍ਯਾ': 'Noun (ਨਾਂਵ)',
  'ਵਿ.': 'Adjective (ਵਿਸ਼ੇਸ਼ਣ)',
  'ਕ੍ਰਿ. ਵਿ.': 'Adverb (ਕ੍ਰਿਆ ਵਿਸ਼ੇਸ਼ਣ)',
  'ਕ੍ਰਿ.': 'Verb (ਕ੍ਰਿਆ)',
  'ਪ੍ਰਤ੍ਯ.': 'Suffix (ਪਿਛੇਤਰ)',
  'ਉਪ.': 'Prefix (ਅਗੇਤਰ)',
  'ਅੰ.': 'English (ਅੰਗ੍ਰੇਜ਼ੀ)',
  'ਤੁ.': 'Turkish (ਤੁਰਕੀ)',
  'ਹਿ.': 'Hindi (ਹਿੰਦੀ)',
  'ਪੰ.': 'Punjabi (ਪੰਜਾਬੀ)',
  'ਪ੍ਰਾ.': 'Prakrit (ਪ੍ਰਾਕ੍ਰਿਤ)',
  'ਉਦਾ.': 'Example (ਉਦਾਹਰਣ)',
  'ਦੇ.': 'See also (ਦੇਖੋ)'
};

const CLASSIC_WORDS = ['ਸ਼ਬਦ', 'ਅਕਾਲ', 'ਹੁਕਮ', 'ਗੁਰੂ', 'ਸੱਚ', 'ਨਾਨਕ', 'ਸੇਵਾ', 'ਸਿਮਰਨ', 'ਖ਼ਾਲਸਾ', 'ਅੰਮ੍ਰਿਤ'];

const KBD_KEYS = [
  'ੳ','ਅ','ੲ','ਸ','ਹ','ਕ','ਖ','ਗ','ਘ',
  'ਚ','ਛ','ਜ','ਝ','ਟ','ਠ','ਡ','ਢ','ਣ',
  'ਤ','ਥ','ਦ','ਧ','ਨ','ਪ','ਫ','ਬ','ਭ',
  'ਮ','ਯ','ਰ','ਲ','ਵ','ੜ','ਸ਼','ਜ਼','ਫ਼',
  'ਾ','ਿ','ੀ','ੁ','ੂ','ੇ','ੈ','ੋ','ੌ',
  'ੰ','ਂ','ੱ','਼'
];

const state = {
  index: [],
  byId: new Map(),
  byWord: new Map(),
  buckets: new Map(),
  meta: null,
  activeTab: 'search',
  selectedLetter: 'ੳ',
  browseMatches: [],
  browseShown: 0,
  historyStack: [],
  currentEntry: null,
  bookmarks: JSON.parse(localStorage.getItem('mk_bookmarks') || '[]'),
  recent: JSON.parse(localStorage.getItem('mk_recent') || '[]'),
  fontScale: Number(localStorage.getItem('mk_scale') || '1'),
  deferredPrompt: null
};

const $ = (id) => document.getElementById(id);

function bucketForId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return (h >>> 0) % 64;
}

function stripGurmukhi(s) {
  return (s || '')
    .normalize('NFC')
    .replace(/[\u0A3C\u0A3E-\u0A4D\u0A70\u0A71\u0A01-\u0A03\s\-.,।॥]/g, '')
    .replace(/ਸ਼/g, 'ਸ').replace(/ਖ਼/g, 'ਖ').replace(/ਗ਼/g, 'ਗ')
    .replace(/ਜ਼/g, 'ਜ').replace(/ਫ਼/g, 'ਫ').replace(/ਲ਼/g, 'ਲ');
}

function normalizeRoman(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/ph/g, 'f').replace(/sh/g, 's').replace(/w/g, 'v').replace(/q/g, 'k')
    .replace(/(.)\1+/g, '$1');
}

function escapeHtml(s) {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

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

function transliterateGurmukhi(text) {
  return (text || '').replace(/[\u0A00-\u0A7F]+/g, (word) => {
    const chars = Array.from(word.normalize('NFC'));
    let out = '', dbl = false;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], next = chars[i + 1];
      if (ch === 'ੳ' || ch === 'ਅ' || ch === 'ੲ') {
        if (next && MATRAS[next]) { out += MATRAS[next]; i++; }
        else out += ch === 'ਅ' ? 'a' : ch === 'ੲ' ? 'i' : 'u';
        continue;
      }
      if (IND_VOWELS[ch]) { out += IND_VOWELS[ch]; continue; }
      if (ch === 'ੱ') { dbl = true; continue; }
      if (ch === 'ੰ' || ch === 'ਂ') { out += LABIALS.has(next) ? 'm' : 'n'; continue; }
      if (CONSONANTS[ch]) {
        let snd = CONSONANTS[ch];
        if (next === '਼') { snd = NUKTA_MAP[ch] || snd; i++; }
        out += dbl ? (snd[0] + snd) : snd;
        dbl = false;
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
  });
}

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}

function applyFontScale() {
  document.documentElement.style.setProperty('--reading-scale', String(state.fontScale));
  localStorage.setItem('mk_scale', String(state.fontScale));
}

async function initData() {
  try {
    const [metaRes, idxRes] = await Promise.all([
      fetch('/data/meta.json'),
      fetch('/data/index.json')
    ]);
    state.meta = await metaRes.json();
    const raw = await idxRes.json();

    state.index = raw.map(([id, hw, ro, letter]) => {
      const item = { id, hw, ro, letter, stripped: stripGurmukhi(hw), roNorm: normalizeRoman(ro) };
      state.byId.set(id, item);
      if (!state.byWord.has(hw)) state.byWord.set(hw, id);
      return item;
    });

    $('loadingBanner').classList.add('hidden');
    $('dictStats').textContent = `📚 ${state.index.length.toLocaleString()} entries · Gurmukhi & English`;
    $('dictStats').classList.remove('hidden');

    renderWordOfTheDay();
    renderPopularWords();
    renderRecent();
    renderPaintiGrid();
    renderBookmarks();
    renderAbbrGuide();

    const match = location.hash.match(/entry=([^&]+)/);
    if (match && state.byId.has(match[1])) openEntry(match[1], false);
  } catch (err) {
    $('loadingBanner').textContent = 'Could not load dictionary data. Please refresh when online.';
    console.error(err);
  }
}

async function fetchEntryDetail(id) {
  const b = bucketForId(id);
  if (!state.buckets.has(b)) {
    const res = await fetch(`/data/buckets/${b}.json`);
    state.buckets.set(b, await res.json());
  }
  return state.buckets.get(b)[id];
}

function runSearch(query) {
  const q = query.trim();
  $('clearBtn').classList.toggle('hidden', !q);

  if (!q) {
    $('homePanels').classList.remove('hidden');
    $('resultsSection').classList.add('hidden');
    return;
  }

  switchTab('search', false);
  $('homePanels').classList.add('hidden');
  $('resultsSection').classList.remove('hidden');

  const isGur = /[\u0A00-\u0A7F]/.test(q);
  const qNorm = isGur ? stripGurmukhi(q) : normalizeRoman(q);
  const qLow = q.toLowerCase();
  const scored = [];

  for (const item of state.index) {
    let score = 99;
    if (isGur) {
      if (item.hw === q) score = 0;
      else if (item.hw.startsWith(q)) score = 1;
      else if (qNorm && item.stripped === qNorm) score = 2;
      else if (qNorm && item.stripped.startsWith(qNorm)) score = 3;
      else if (item.hw.includes(q)) score = 4;
    } else {
      const roLow = item.ro.toLowerCase();
      if (roLow === qLow) score = 0;
      else if (roLow.startsWith(qLow)) score = 1;
      else if (qNorm && item.roNorm === qNorm) score = 2;
      else if (qNorm && item.roNorm.startsWith(qNorm)) score = 3;
      else if (qNorm && qNorm.length >= 3 && item.roNorm.includes(qNorm)) score = 4;
    }
    if (score < 99) scored.push({ item, score });
  }

  scored.sort((a, b) => a.score - b.score || a.item.hw.length - b.item.hw.length);
  const top = scored.slice(0, 60).map((s) => s.item);

  $('resultsCount').textContent =
    scored.length > 60
      ? `Top 60 of ${scored.length.toLocaleString()} matches`
      : `${scored.length} ${scored.length === 1 ? 'match' : 'matches'}`;

  renderEntryList($('resultsList'), top, 'No matching words found. Try a shorter spelling.');
}

function renderEntryList(container, items, emptyText) {
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = `<div class="empty-msg">${emptyText}</div>`;
    return;
  }
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const btn = document.createElement('button');
    btn.className = 'entry-row';
    btn.innerHTML = `
      <div>
        <div class="entry-gur">${escapeHtml(item.hw)}</div>
        <div class="entry-ro">${escapeHtml(item.ro)}</div>
      </div>
      <span class="entry-arrow">›</span>
    `;
    btn.addEventListener('click', () => openEntry(item.id));
    frag.appendChild(btn);
  }
  container.appendChild(frag);
}

async function openEntry(id, pushHistory = true) {
  const meta = state.byId.get(id);
  if (!meta) return;

  if (pushHistory && state.currentEntry && state.currentEntry.id !== id) {
    state.historyStack.push(state.currentEntry.id);
  }

  $('gurKeyboard').classList.add('hidden');
  $('kbdToggleBtn').classList.remove('active');

  showOnlyView('detailView');
  $('detailWord').textContent = meta.hw;
  $('detailRoman').textContent = meta.ro;
  $('detailMeta').textContent = 'Loading entry...';
  $('detailGurmukhi').textContent = '';
  $('detailEnglishSection').classList.add('hidden');
  $('detailTranslitSection').classList.add('hidden');
  $('detailRefsSection').classList.add('hidden');
  $('translitToggle').textContent = 'English Transliteration';

  const detail = await fetchEntryDetail(id);
  if (!detail) return;

  state.currentEntry = { id, ...detail };
  saveRecent(id);
  updateBookmarkIcon();
  history.replaceState(null, '', `#entry=${id}`);

  const metaParts = [];
  if (detail.v) metaParts.push(`Vol. ${detail.v}`);
  if (detail.p) metaParts.push(`Page ${detail.p}`);
  $('detailMeta').textContent = metaParts.join(' · ') || 'Mahan Kosh · 1930';

  if (detail.e) {
    $('detailEnglish').textContent = detail.e;
    $('detailEnglishSection').classList.remove('hidden');
  }

  $('detailGurmukhi').innerHTML = formatGurmukhiHtml(detail.g || 'No Gurmukhi body available.');
  $('detailTranslit').textContent = transliterateGurmukhi(detail.g || '');

  const refs = extractCrossRefs(detail.g || '', meta.hw);
  if (refs.length) {
    const refsEl = $('detailRefs');
    refsEl.innerHTML = '';
    for (const ref of refs) {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.textContent = `${ref.hw} (${ref.ro})`;
      chip.addEventListener('click', () => openEntry(ref.id));
      refsEl.appendChild(chip);
    }
    $('detailRefsSection').classList.remove('hidden');
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function formatGurmukhiHtml(text) {
  let html = escapeHtml(text);
  const abbrKeys = Object.keys(ABBREVIATIONS).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${abbrKeys.map((k) => k.replace(/\./g, '\\.')).join('|')})`, 'g');
  return html.replace(pattern, (m) => `<span class="abbr-tag" data-abbr="${m}">${m}</span>`);
}

function extractCrossRefs(text, currentHw) {
  const found = [];
  const seen = new Set([currentHw]);
  const regex = /ਦੇਖੋ[,،:\s]+([\u0A00-\u0A7F]+)/g;
  let m;
  while ((m = regex.exec(text)) !== null) {
    const candidate = m[1].replace(/[।॥,]+$/, '');
    if (seen.has(candidate)) continue;
    const refId = state.byWord.get(candidate);
    if (refId) {
      seen.add(candidate);
      found.push(state.byId.get(refId));
    }
  }
  return found.slice(0, 8);
}

function renderWordOfTheDay() {
  if (!state.index.length) return;
  const dayKey = new Date().toISOString().slice(0, 10);
  let h = 0;
  for (let i = 0; i < dayKey.length; i++) h = (h * 31 + dayKey.charCodeAt(i)) >>> 0;
  const pick = state.index[h % state.index.length];
  const card = $('wotdCard');
  card.innerHTML = `
    <div class="wotd-label">Word of the Day</div>
    <div class="wotd-word">${escapeHtml(pick.hw)}</div>
    <div class="wotd-ro">${escapeHtml(pick.ro)}</div>
    <div class="wotd-cta">Read full entry →</div>
  `;
  card.onclick = () => openEntry(pick.id);
  card.classList.remove('hidden');
}

function renderPopularWords() {
  const list = $('popularList');
  list.innerHTML = '';
  for (const w of CLASSIC_WORDS) {
    let id = state.byWord.get(w);
    if (!id) {
      const st = stripGurmukhi(w);
      const found = state.index.find((e) => e.stripped === st);
      if (found) id = found.id;
    }
    if (!id) continue;
    const item = state.byId.get(id);
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = `${item.hw} · ${item.ro}`;
    btn.addEventListener('click', () => openEntry(item.id));
    list.appendChild(btn);
  }
}

function buildGurmukhiKeyboard() {
  const kbd = $('gurKeyboard');
  kbd.innerHTML = '';
  for (const ch of KBD_KEYS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kbd-key';
    btn.textContent = ch;
    btn.addEventListener('click', () => {
      $('searchInput').value += ch;
      runSearch($('searchInput').value);
    });
    kbd.appendChild(btn);
  }
  const space = document.createElement('button');
  space.type = 'button';
  space.className = 'kbd-key wide';
  space.textContent = 'Space';
  space.addEventListener('click', () => {
    $('searchInput').value += ' ';
    runSearch($('searchInput').value);
  });
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'kbd-key wide';
  del.textContent = '⌫ Del';
  del.addEventListener('click', () => {
    const chars = Array.from($('searchInput').value);
    chars.pop();
    $('searchInput').value = chars.join('');
    runSearch($('searchInput').value);
  });
  kbd.append(space, del);
}

function saveRecent(id) {
  state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 10);
  localStorage.setItem('mk_recent', JSON.stringify(state.recent));
  renderRecent();
}

function renderRecent() {
  const list = $('recentList');
  const valid = state.recent.map((id) => state.byId.get(id)).filter(Boolean);
  $('recentSection').classList.toggle('hidden', !valid.length);
  list.innerHTML = '';
  for (const item of valid) {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = `${item.hw} · ${item.ro}`;
    btn.addEventListener('click', () => openEntry(item.id));
    list.appendChild(btn);
  }
}

function toggleBookmark() {
  if (!state.currentEntry) return;
  const id = state.currentEntry.id;
  if (state.bookmarks.includes(id)) {
    state.bookmarks = state.bookmarks.filter((x) => x !== id);
    showToast('Removed from Saved Words');
  } else {
    state.bookmarks = [id, ...state.bookmarks];
    showToast('Saved to your list ★');
  }
  localStorage.setItem('mk_bookmarks', JSON.stringify(state.bookmarks));
  updateBookmarkIcon();
  renderBookmarks();
}

function updateBookmarkIcon() {
  const saved = state.currentEntry && state.bookmarks.includes(state.currentEntry.id);
  $('bookmarkBtn').textContent = saved ? '★' : '☆';
}

function renderBookmarks() {
  const items = state.bookmarks.map((id) => state.byId.get(id)).filter(Boolean);
  $('bookmarksSub').textContent = items.length
    ? `${items.length} saved ${items.length === 1 ? 'word' : 'words'}`
    : 'Your personal study list';
  renderEntryList($('bookmarksList'), items, 'No saved words yet. Tap ☆ on any entry to bookmark it.');
}

function renderPaintiGrid() {
  const grid = $('paintiGrid');
  grid.innerHTML = '';
  for (const ch of state.meta.painti) {
    const btn = document.createElement('button');
    btn.className = 'letter-btn' + (ch === state.selectedLetter ? ' active' : '');
    btn.textContent = ch;
    btn.addEventListener('click', () => selectLetter(ch));
    grid.appendChild(btn);
  }
  selectLetter(state.selectedLetter);
}

function selectLetter(ch) {
  state.selectedLetter = ch;
  for (const btn of $('paintiGrid').children) btn.classList.toggle('active', btn.textContent === ch);
  state.browseMatches = state.index.filter((e) => e.letter === ch);
  state.browseShown = 0;
  $('browseList').innerHTML = '';
  $('browseHeader').textContent = `${ch} · ${state.browseMatches.length.toLocaleString()} words`;
  loadMoreBrowse();
}

function loadMoreBrowse() {
  const next = state.browseMatches.slice(state.browseShown, state.browseShown + 50);
  state.browseShown += next.length;
  const frag = document.createDocumentFragment();
  for (const item of next) {
    const btn = document.createElement('button');
    btn.className = 'entry-row';
    btn.innerHTML = `
      <div>
        <div class="entry-gur">${escapeHtml(item.hw)}</div>
        <div class="entry-ro">${escapeHtml(item.ro)}</div>
      </div>
      <span class="entry-arrow">›</span>
    `;
    btn.addEventListener('click', () => openEntry(item.id));
    frag.appendChild(btn);
  }
  $('browseList').appendChild(frag);
  $('loadMoreBtn').classList.toggle('hidden', state.browseShown >= state.browseMatches.length);
}

function renderAbbrGuide() {
  $('abbrGuideList').innerHTML = Object.entries(ABBREVIATIONS)
    .map(([k, v]) => `<div class="abbr-item"><strong>${k}</strong> — ${v}</div>`)
    .join('');
}

function showOnlyView(viewId) {
  for (const id of ['searchView', 'browseView', 'bookmarksView', 'aboutView', 'detailView']) {
    $(id).classList.toggle('hidden', id !== viewId);
  }
}

function switchTab(tab, clearHash = true) {
  state.activeTab = tab;
  state.historyStack = [];
  if (clearHash && location.hash) history.replaceState(null, '', '/');
  for (const el of document.querySelectorAll('.nav-item')) {
    el.classList.toggle('active', el.dataset.tab === tab);
  }
  showOnlyView(`${tab}View`);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function initEvents() {
  applyFontScale();
  buildGurmukhiKeyboard();

  let debounce = null;
  $('searchInput').addEventListener('input', (e) => {
    clearTimeout(debounce);
    debounce = setTimeout(() => runSearch(e.target.value), 120);
  });

  $('clearBtn').addEventListener('click', () => {
    $('searchInput').value = '';
    runSearch('');
    $('searchInput').focus();
  });

  $('kbdToggleBtn').addEventListener('click', () => {
    const hidden = $('gurKeyboard').classList.toggle('hidden');
    $('kbdToggleBtn').classList.toggle('active', !hidden);
  });

  $('brandBtn').addEventListener('click', () => {
    $('searchInput').value = '';
    runSearch('');
    switchTab('search');
  });

  for (const navBtn of document.querySelectorAll('.nav-item')) {
    navBtn.addEventListener('click', () => switchTab(navBtn.dataset.tab));
  }

  $('backBtn').addEventListener('click', () => {
    if (state.historyStack.length) openEntry(state.historyStack.pop(), false);
    else switchTab(state.activeTab);
  });

  $('fontDecBtn').addEventListener('click', () => {
    state.fontScale = Math.max(0.85, Number((state.fontScale - 0.1).toFixed(2)));
    applyFontScale();
  });

  $('fontIncBtn').addEventListener('click', () => {
    state.fontScale = Math.min(1.45, Number((state.fontScale + 0.1).toFixed(2)));
    applyFontScale();
  });

  $('bookmarkBtn').addEventListener('click', toggleBookmark);

  $('shareBtn').addEventListener('click', async () => {
    if (!state.currentEntry) return;
    const url = `${location.origin}/#entry=${state.currentEntry.id}`;
    const text = `${state.currentEntry.hw} (${state.currentEntry.ro}) — Mahan Kosh`;
    if (navigator.share) {
      try { await navigator.share({ title: text, url }); return; } catch {}
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    showToast('Entry link copied!');
  });

  $('translitToggle').addEventListener('click', () => {
    const box = $('detailTranslitSection');
    const isHidden = box.classList.toggle('hidden');
    $('translitToggle').textContent = isHidden ? 'English Transliteration' : 'Hide Transliteration';
  });

  $('detailGurmukhi').addEventListener('click', (e) => {
    const tag = e.target.closest('.abbr-tag');
    if (tag) showToast(`${tag.dataset.abbr} = ${ABBREVIATIONS[tag.dataset.abbr]}`);
  });

  $('clearRecentBtn').addEventListener('click', () => {
    state.recent = [];
    localStorage.removeItem('mk_recent');
    renderRecent();
  });

  $('loadMoreBtn').addEventListener('click', loadMoreBrowse);

  const savedTheme = localStorage.getItem('mk_theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = savedTheme;
  $('themeBtn').textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  $('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('mk_theme', next);
    $('themeBtn').textContent = next === 'dark' ? '☀️' : '🌙';
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    $('installBtn').classList.remove('hidden');
  });

  $('installBtn').addEventListener('click', async () => {
    if (state.deferredPrompt) {
      state.deferredPrompt.prompt();
      await state.deferredPrompt.userChoice;
      state.deferredPrompt = null;
      $('installBtn').classList.add('hidden');
    } else {
      showToast('Tap Chrome ⋮ menu → Add to Home screen → Install');
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

initEvents();
initData();
