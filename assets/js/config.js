// config.js — página de configuração: formulário, temas, prévia ao vivo e link.
import { DEFAULTS, PRESETS, SCHEMA, toParams, fromParams, normalizeChannel,
         loadRepoSettings, diffFromDefaults, toWordFile } from './settings.js';
import { findBadWord } from './filter.js';

const SIZE_KEY = 'chat-overlay-preview-size';
const $ = (id) => document.getElementById(id);

let S = { ...DEFAULTS };        // o que está na tela
let repoBase = { ...DEFAULTS }; // o que está salvo no GitHub (config.json + palavroes.txt)
let mode = 'demo';
const inputs = new Map();   // key -> { set(value) }
let testerRefresh = () => {};

// Repositório no GitHub (dono/nome), descoberto pelo endereço do site
function repoInfo() {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
  if (m) {
    const repo = location.pathname.split('/').filter(Boolean)[0] || `${m[1]}.github.io`;
    return { owner: m[1], repo };
  }
  return { owner: 'danielsoudecristo', repo: 'chat-overlay' };
}
const editUrl = (file) => {
  const { owner, repo } = repoInfo();
  return `https://github.com/${owner}/${repo}/edit/main/${file}`;
};

function configJson() {
  return JSON.stringify(diffFromDefaults(S, ['badWords']), null, 2) + '\n';
}

function wordsFile() {
  return '# Lista de palavrões do overlay — uma por linha. Linhas com # são ignoradas.\n' +
         '# Use * no fim para "começa com" (ex.: merd*).\n\n' + toWordFile(S.badWords);
}

const normWords = (s) => String(s).split(/[,;\n]+/).map(w => w.trim().toLowerCase()).filter(Boolean).join(',');

function updateSaveStatus() {
  const cfgDirty = JSON.stringify(diffFromDefaults(S, ['badWords'])) !==
                   JSON.stringify(diffFromDefaults(repoBase, ['badWords']));
  const wordsDirty = normWords(S.badWords) !== normWords(repoBase.badWords);
  const st = $('save-status');
  st.classList.toggle('dirty', cfgDirty || wordsDirty);
  st.textContent = cfgDirty || wordsDirty
    ? `⚠ Mudanças ainda não salvas: ${[cfgDirty && 'aparência', wordsDirty && 'palavrões'].filter(Boolean).join(' e ')}. Clique no botão destacado.`
    : '✓ Tudo salvo. O overlay do OBS está usando estas configurações.';
  $('btn-save-config').classList.toggle('attention', cfgDirty);
  $('btn-save-words').classList.toggle('attention', wordsDirty);
}

function save() {
  updateSaveStatus();
}

function shortUrl() {
  return new URL('overlay.html', location.href).toString();
}

function overlayUrl(extra = '') {
  const u = new URL('overlay.html', location.href);
  const qs = toParams(S);
  u.search = [qs, extra].filter(Boolean).join('&');
  return u.toString();
}

// ---------------------------------------------------------------------------
// Formulário gerado a partir do SCHEMA
// ---------------------------------------------------------------------------
function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) e.append(c);
  return e;
}

function buildField(f) {
  const id = 'f-' + f.key;
  const onValue = (v) => { S[f.key] = v; changed(f.key); };

  if (f.type === 'checkbox') {
    const input = el('input', { type: 'checkbox', id });
    input.addEventListener('change', () => onValue(input.checked));
    inputs.set(f.key, { set: (v) => { input.checked = !!v; } });
    return el('div', { class: 'field check' }, [
      el('label', { class: 'label', for: id, text: f.label }),
      el('label', { class: 'switch' }, [input, el('span')]),
    ]);
  }

  if (f.type === 'tester') {
    // Campo para testar se uma mensagem seria bloqueada pelo filtro
    const input = el('input', { type: 'text', id, placeholder: 'Ex.: boa noite p0rraaa', spellcheck: 'false' });
    const result = el('div', { class: 'tester-result' });
    const run = () => {
      const t = input.value.trim();
      if (!t) { result.textContent = ''; result.className = 'tester-result'; return; }
      const hit = S.filterBadWords ? findBadWord(t, S.badWords) : null;
      result.className = 'tester-result ' + (hit ? 'blocked' : 'ok');
      result.textContent = hit ? `🚫 Bloqueada (palavra: "${hit}")`
        : (S.filterBadWords ? '✅ Aparece no overlay' : '⚠️ Filtro desligado: aparece no overlay');
    };
    input.addEventListener('input', run);
    testerRefresh = run;
    return el('div', { class: 'field' }, [el('label', { class: 'label', for: id, text: f.label }), input, result]);
  }

  const valLabel = el('span', { class: 'val' });
  const label = el('label', { class: 'label', for: id }, [el('span', { text: f.label }), valLabel]);
  let control;

  if (f.type === 'range') {
    control = el('input', { type: 'range', id, min: f.min, max: f.max, step: f.step });
    const show = (v) => { valLabel.textContent = v + (f.unit || ''); };
    control.addEventListener('input', () => { const v = parseFloat(control.value); show(v); onValue(v); });
    inputs.set(f.key, { set: (v) => { control.value = v; show(v); } });
  } else if (f.type === 'select') {
    control = el('select', { id });
    for (const [v, t] of f.options) control.append(el('option', { value: v, text: t }));
    control.addEventListener('change', () => {
      const def = DEFAULTS[f.key];
      onValue(typeof def === 'number' ? Number(control.value) : control.value);
    });
    inputs.set(f.key, { set: (v) => { control.value = String(v); } });
  } else if (f.type === 'color') {
    const picker = el('input', { type: 'color', id });
    const hex = el('input', { type: 'text', maxlength: 7, spellcheck: 'false' });
    picker.addEventListener('input', () => { hex.value = picker.value; onValue(picker.value); });
    hex.addEventListener('change', () => {
      let v = hex.value.trim();
      if (!v.startsWith('#')) v = '#' + v;
      if (/^#[0-9a-f]{6}$/i.test(v)) { picker.value = v; onValue(v.toLowerCase()); } else hex.value = picker.value;
    });
    control = el('div', { class: 'color' }, [picker, hex]);
    inputs.set(f.key, { set: (v) => { picker.value = v; hex.value = v; } });
  } else if (f.type === 'textarea') {
    control = el('textarea', { id, spellcheck: 'false', rows: f.rows || 3 });
    control.addEventListener('input', () => onValue(control.value));
    inputs.set(f.key, { set: (v) => { control.value = v; } });
  } else {
    control = el('input', { type: 'text', id, placeholder: f.placeholder || '', spellcheck: 'false' });
    const commit = () => {
      const v = f.key === 'channel' ? normalizeChannel(control.value) : control.value;
      if (f.key === 'channel' && !v) return;
      control.value = v;
      onValue(v);
    };
    control.addEventListener('change', commit);
    inputs.set(f.key, { set: (v) => { control.value = v; } });
  }
  return el('div', { class: 'field' }, [label, control, f.hint ? el('p', { class: 'hint', text: f.hint }) : null]);
}

function buildForm() {
  const form = $('form');
  SCHEMA.forEach((section, i) => {
    const d = el('details', { class: 'section' });
    if (i < 2) d.open = true;
    d.append(el('summary', { text: `${section.icon}  ${section.title}` }));
    d.append(el('div', { class: 'fields' }, section.fields.map(buildField)));
    form.append(d);
  });
}

function fillForm() {
  for (const [key, ctl] of inputs) ctl.set(S[key]);
}

function buildPresets() {
  const box = $('presets');
  for (const [id, p] of Object.entries(PRESETS)) {
    const b = el('button', { class: 'preset', type: 'button' }, [
      el('span', { class: 'sw' }, [
        Object.assign(el('i'), { style: `background:${p.avatarBorder}` }),
        Object.assign(el('i'), { style: `background:${p.nameBg}` }),
        Object.assign(el('i'), { style: `background:${p.bubbleBg}` }),
      ]),
      el('span', { text: p.label }),
    ]);
    b.addEventListener('click', () => {
      const { label, ...values } = p;
      Object.assign(S, values);
      fillForm();
      changed('preset');
      toast(`Tema "${label}" aplicado`);
    });
    box.append(b);
  }
}

// ---------------------------------------------------------------------------
// Prévia
// ---------------------------------------------------------------------------
function previewSize() {
  try { return JSON.parse(localStorage.getItem(SIZE_KEY)) || { w: 660, h: 700 }; } catch { return { w: 660, h: 700 }; }
}

function loadPreview() {
  const extra = mode === 'demo' ? 'demo=1&preview=1' : 'preview=1';
  $('preview').src = overlayUrl(extra);
}

function layoutPreview() {
  const { w, h } = previewSize();
  const frame = $('preview-frame');
  const iframe = $('preview');
  iframe.width = w;
  iframe.height = h;
  const wrap = $('preview-wrap');
  const avail = wrap.clientWidth - 32;
  const scale = Math.min(1, avail / w, 640 / h);
  frame.style.transform = `scale(${scale})`;
  frame.style.width = w + 'px';
  frame.style.height = h + 'px';
  wrap.style.height = Math.round(h * scale + 32) + 'px';
}

function sendToPreview() {
  $('preview').contentWindow?.postMessage({ type: 'overlay-settings', settings: S }, location.origin);
}

// ---------------------------------------------------------------------------
function changed(key) {
  save();
  testerRefresh();
  $('overlay-url').value = shortUrl();
  $('btn-open').href = shortUrl();
  $('overlay-url-long').value = overlayUrl();
  if (key === 'channel' && mode === 'live') loadPreview();
  else sendToPreview();
}

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = el('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

async function init() {
  // começa com o que está salvo no GitHub (config.json + palavroes.txt)
  repoBase = await loadRepoSettings();
  S = location.search.length > 1 ? fromParams(location.search, repoBase) : { ...repoBase };

  buildPresets();
  buildForm();
  fillForm();

  const { w, h } = previewSize();
  $('pw').value = w;
  $('ph').value = h;
  for (const id of ['pw', 'ph']) {
    $(id).addEventListener('change', () => {
      const size = { w: Math.max(200, +$('pw').value || 660), h: Math.max(200, +$('ph').value || 700) };
      localStorage.setItem(SIZE_KEY, JSON.stringify(size));
      layoutPreview();
    });
  }
  window.addEventListener('resize', layoutPreview);

  for (const b of $('mode').querySelectorAll('button')) {
    b.addEventListener('click', () => {
      mode = b.dataset.mode;
      $('mode').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      loadPreview();
    });
  }

  $('btn-copy').addEventListener('click', async () => {
    await copyText(shortUrl());
    toast('Link copiado! Cole no OBS em Fonte de navegador.');
  });
  $('btn-copy-long').addEventListener('click', async () => {
    await copyText(overlayUrl());
    toast('Link longo copiado.');
  });

  // Salvar no GitHub: copia o conteúdo e abre o arquivo para editar
  $('btn-save-config').addEventListener('click', async () => {
    await copyText(configJson());
    window.open(editUrl('config.json'), '_blank', 'noopener');
    toast('Copiado! No GitHub: Ctrl+A, Ctrl+V e Commit changes.');
    repoBase = { ...repoBase, ...S, badWords: repoBase.badWords };
    updateSaveStatus();
  });
  $('btn-save-words').addEventListener('click', async () => {
    await copyText(wordsFile());
    window.open(editUrl('palavroes.txt'), '_blank', 'noopener');
    toast('Lista copiada! No GitHub: Ctrl+A, Ctrl+V e Commit changes.');
    repoBase = { ...repoBase, badWords: S.badWords };
    updateSaveStatus();
  });

  $('btn-reset').addEventListener('click', () => {
    if (!confirm('Voltar todas as configurações para o padrão?')) return;
    S = { ...DEFAULTS };
    fillForm();
    changed('reset');
    loadPreview();
  });

  $('btn-import').addEventListener('click', () => {
    try {
      const u = new URL($('import-url').value.trim());
      S = fromParams(u.search, repoBase);
      fillForm();
      changed('import');
      loadPreview();
      toast('Configurações carregadas do link');
    } catch {
      toast('Link inválido');
    }
  });

  changed('init');
  layoutPreview();
  loadPreview();
  if (location.search) history.replaceState(null, '', location.pathname);
}

init();
