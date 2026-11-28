// overlay.js — o chat que aparece no OBS.
import { fromParams, loadRepoSettings } from './settings.js';
import { TwitchChat } from './twitch-chat.js';
import { findBadWord } from './filter.js';
import { getAvatar, loadBadges, badgeUrl, loadThirdPartyEmotes, renderMessage, escapeHtml } from './assets.js';

const params = new URLSearchParams(location.search);
const isDemo = params.get('demo') === '1';
const isPreview = params.get('preview') === '1';

let S = fromParams(location.search);
const chatEl = document.getElementById('chat');
let chat = null;
let thirdPartyLoadedFor = null;

const PALETTE = ['#ff4a4a', '#4a7dff', '#3ddc84', '#ff7f50', '#9acd32', '#ff6eb4', '#3cd3c8',
                 '#daa520', '#d2691e', '#1e90ff', '#b388ff', '#00ff7f', '#ffb000', '#ff5c8a'];

// ---------------------------------------------------------------------------
// Aparência
// ---------------------------------------------------------------------------
function hexToRgba(hex, alpha) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function applyStyle() {
  const r = document.documentElement.style;
  r.setProperty('--font', `'${S.font}', 'Segoe UI', sans-serif`);
  r.setProperty('--fw', S.fontWeight);
  r.setProperty('--fs', S.fontSize + 'px');
  r.setProperty('--name-fs', S.nameSize + 'px');
  r.setProperty('--text', S.textColor);
  r.setProperty('--name-bg', S.nameBg);
  r.setProperty('--name-color', S.nameColor);
  r.setProperty('--av', S.avatarSize + 'px');
  r.setProperty('--av-border', S.avatarBorder);
  r.setProperty('--av-bw', S.avatarBorderWidth + 'px');
  r.setProperty('--bubble-bg', hexToRgba(S.bubbleBg, S.bubbleOpacity / 100));
  r.setProperty('--bubble-border', S.bubbleBorder);
  r.setProperty('--bubble-bw', S.bubbleBorderWidth + 'px');
  r.setProperty('--radius', S.radius + 'px');
  r.setProperty('--gap', S.gap + 'px');
  r.setProperty('--pad', S.padding + 'px');
  r.setProperty('--emote', S.emoteScale);
  r.setProperty('--stroke', S.textStroke + 'px');

  const b = document.body.dataset;
  b.direction = S.direction;
  b.align = S.align;
  b.anim = S.animation;
  b.avatar = S.showAvatar ? '1' : '0';
  b.shadow = S.shadow ? '1' : '0';
  b.tshadow = S.textShadow ? '1' : '0';
  b.accent = S.accentBar ? '1' : '0';
  b.upper = S.nameUppercase ? '1' : '0';
  document.body.classList.toggle('preview-bg', isPreview);

  const fontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(S.font)}:wght@400;600;700;800;900&display=swap`;
  const link = document.getElementById('font-link');
  if (link.getAttribute('href') !== fontUrl) {
    link.setAttribute('href', fontUrl);
    // reajusta quando a fonte terminar de carregar (muda a largura do texto)
    document.fonts?.ready.then(() => refitAll());
  }

  // mensagens já na tela: aplica cores por usuário e tamanho de novo
  for (const el of chatEl.children) applyUserColors(el, el._color);
  refitAll();
  trimToLimit(false);
}

function userColor(color, login) {
  if (color) return color;
  let h = 0;
  for (const c of login) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

// Texto escuro ou claro conforme o fundo
function contrastText(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111111' : '#ffffff';
}

function applyUserColors(el, color) {
  if (!color) return;
  el.style.setProperty('--user-color', color);
  if (S.nameUseTwitchColor) {
    el.style.setProperty('--user-name-bg', color);
    el.style.setProperty('--user-name-color', contrastText(color));
  } else {
    el.style.removeProperty('--user-name-bg');
    el.style.removeProperty('--user-name-color');
  }
  if (S.avatarUseTwitchColor) el.style.setProperty('--user-av-border', color);
  else el.style.removeProperty('--user-av-border');
}

// ---------------------------------------------------------------------------
// Ajuste do tamanho do texto: mensagem grande encolhe até caber em N linhas
// ---------------------------------------------------------------------------
function fit(el) {
  const bubble = el.querySelector('.bubble');
  if (!bubble) return;
  const base = S.fontSize;
  const min = Math.min(S.minFontSize, base);
  const padY = bubble.offsetHeight - bubble.clientHeight;   // bordas
  const budget = S.maxLines * base * 1.25 + base * 0.95 + padY + 2;
  let size = base;
  bubble.style.fontSize = size + 'px';
  while (bubble.offsetHeight > budget && size > min) {
    size = Math.max(min, size - 1);
    bubble.style.fontSize = size + 'px';
  }
}

function refitAll() {
  for (const el of chatEl.children) if (!el.classList.contains('leaving')) fit(el);
  trimOverflow();
}

// ---------------------------------------------------------------------------
// Animação suave das mensagens que já estão na tela (técnica FLIP)
// ---------------------------------------------------------------------------
function snapshot() {
  const m = new Map();
  for (const el of chatEl.children) m.set(el, el.getBoundingClientRect().top);
  return m;
}

function playFlip(before) {
  if (S.animation === 'none') return;
  for (const [el, top] of before) {
    if (!el.isConnected || el.classList.contains('leaving')) continue;
    const dy = top - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) continue;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }],
               { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}

// ---------------------------------------------------------------------------
// Entrada / saída de mensagens
// ---------------------------------------------------------------------------
function removeMessage(el, animate = true) {
  if (!el || !el.isConnected || el.classList.contains('leaving')) return;
  clearTimeout(el._timer);
  if (!animate || S.animation === 'none') { el.remove(); return; }
  el.style.height = el.offsetHeight + 'px';
  void el.offsetHeight;
  el.classList.add('leaving');
  el.style.height = '0px';
  el.style.marginTop = `calc(var(--gap) * -1)`;
  setTimeout(() => el.remove(), 380);
}

function liveMessages() {
  return [...chatEl.children].filter(el => !el.classList.contains('leaving'));
}

function trimToLimit(animate = true) {
  const live = liveMessages();
  const oldestFirst = S.direction === 'down' ? live.slice().reverse() : live;
  let excess = live.length - S.maxMessages;
  for (const el of oldestFirst) {
    if (excess-- <= 0) break;
    removeMessage(el, animate);
  }
  trimOverflow();
}

// Não deixa mensagem cortada no topo (ou embaixo, no modo "down").
// Chamado também quando emotes/fontes terminam de carregar e mudam as alturas.
function trimOverflow() {
  const live = liveMessages();
  const oldestFirst = S.direction === 'down' ? live.slice().reverse() : live;
  const box = chatEl.getBoundingClientRect();
  let remaining = live.length;
  for (const el of oldestFirst) {
    if (remaining <= 1) break;
    const r = el.getBoundingClientRect();
    const out = S.direction === 'down' ? r.bottom > box.bottom - S.padding + 1 : r.top < box.top + S.padding - 1;
    if (!out) break;
    removeMessage(el);
    remaining--;
  }
}

// Qualquer mudança de tamanho (emote, fonte, insígnia carregando) revisa o corte
let overflowQueued = false;
const sizeWatcher = new ResizeObserver(() => {
  if (overflowQueued) return;
  overflowQueued = true;
  requestAnimationFrame(() => { overflowQueued = false; trimOverflow(); });
});
sizeWatcher.observe(chatEl);

function buildMessage({ id, login, displayName, color, badges, html, emoteOnly, action, event, systemText }) {
  const el = document.createElement('div');
  el.className = 'msg enter' + (event ? ' event' : '');
  el.dataset.id = id || '';
  el.dataset.login = (login || '').toLowerCase();
  el._color = userColor(color, login || displayName || '?');
  applyUserColors(el, el._color);

  const badgeHtml = S.showBadges
    ? (badges || []).map(b => badgeUrl(b.set, b.version)).filter(Boolean)
        .map(u => `<img class="badge" src="${u}" alt="">`).join('')
    : '';
  const initial = escapeHtml(Array.from(displayName || '?')[0] || '?');
  const sys = systemText ? `<span class="system">${escapeHtml(systemText)}</span>` : '';
  const textClass = 'text' + (emoteOnly ? ' emote-only' : '') + (action ? ' action' : '');

  el.innerHTML = `
    <div class="avatar"><span>${initial}</span><img alt=""></div>
    <div class="body">
      <div class="name">${event ? '⭐ ' : ''}${badgeHtml}<span class="label">${escapeHtml(displayName || login)}</span></div>
      <div class="bubble">${sys}${html ? `<span class="${textClass}">${html}</span>` : ''}</div>
    </div>`;

  if (S.showAvatar && login) {
    const img = el.querySelector('.avatar img');
    getAvatar(login).then(url => {
      if (!url) return;
      img.onload = () => { img.classList.add('loaded'); img.parentElement.classList.add('has-img'); };
      img.src = url;
    });
  }
  // emotes carregam depois: reajusta o tamanho quando chegarem
  el.querySelectorAll('img.emote, img.badge').forEach(img =>
    img.addEventListener('load', () => { fit(el); trimOverflow(); }, { once: true }));
  el.addEventListener('animationend', () => el.classList.remove('enter'), { once: true });
  return el;
}

function addMessage(data) {
  const before = snapshot();
  const el = buildMessage(data);
  if (S.direction === 'down') chatEl.prepend(el);
  else chatEl.append(el);
  fit(el);
  sizeWatcher.observe(el);
  trimToLimit();
  playFlip(before);
  if (S.lifetime > 0) el._timer = setTimeout(() => removeMessage(el), S.lifetime * 1000);
}

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------
function isIgnored(login) {
  const list = S.ignoreUsers.toLowerCase().split(/[\s,;]+/).filter(Boolean);
  return list.includes((login || '').toLowerCase());
}

// Palavrão em qualquer lugar da mensagem (ou no nome) = mensagem bloqueada
function isProfane(text, name) {
  if (!S.filterBadWords) return false;
  if (findBadWord(text, S.badWords)) return true;
  return S.filterNames && !!name && !!findBadWord(name, S.badWords);
}

function onChatMessage(m) {
  if (isIgnored(m.login)) return;
  if (S.hideCommands && m.text.trim().startsWith('!')) return;
  if (isProfane(m.text, m.displayName)) return;
  const { html, emoteOnly } = renderMessage(m.text, m.emotes, S.thirdPartyEmotes, S.maxChars, S.maxWords);
  addMessage({ ...m, html, emoteOnly });
}

function onChatEvent(e) {
  if (!S.showEvents) return;
  if (isIgnored(e.login) || isProfane(e.text, e.displayName)) return;
  const { html } = e.text ? renderMessage(e.text, e.emotes, S.thirdPartyEmotes, S.maxChars, S.maxWords) : { html: '' };
  addMessage({ ...e, html, event: true, systemText: e.systemText });
}

// ---------------------------------------------------------------------------
// Conexão
// ---------------------------------------------------------------------------
function connect() {
  if (chat) chat.close();
  chat = new TwitchChat(S.channel);
  chat.addEventListener('status', e => setStatus(e.detail.connected
    ? `✓ Conectado ao chat de #${S.channel} — esperando mensagens. No OBS esta página fica transparente.`
    : `Reconectando ao chat de #${S.channel}...`, e.detail.connected));
  chat.addEventListener('message', e => onChatMessage(e.detail));
  chat.addEventListener('event', e => onChatEvent(e.detail));
  chat.addEventListener('room', e => {
    const id = e.detail.roomId;
    if (thirdPartyLoadedFor !== id) {
      thirdPartyLoadedFor = id;
      loadThirdPartyEmotes(id);
    }
  });
  chat.addEventListener('clear', e => {
    const login = e.detail.login;
    for (const el of liveMessages()) if (!login || el.dataset.login === login) removeMessage(el);
  });
  chat.addEventListener('delete', e => {
    for (const el of liveMessages()) if (el.dataset.id === e.detail.id) removeMessage(el);
  });
  chat.connect();
  loadBadges(S.channel);
}

// ---------------------------------------------------------------------------
// Demonstração (página de configuração / teste)
// ---------------------------------------------------------------------------
const DEMO = [
  { login: 'timeedukenobi', color: '#DAA520', badges: [{ set: 'vip', version: '1' }], text: 'Tô aqui' },
  { login: 'anabrkd', color: '#00FF7F', badges: [{ set: 'moderator', version: '1' }], text: 'Mano como que aquilo saiu daqui vey kkkkkk', },
  { login: 'sabrina_flawer', color: '#5F9EA0', badges: [{ set: 'subscriber', version: '0' }], text: 'Boa noite gente!! Que episódio bom 😍' },
  { login: 'daniel_sabrina', color: '#FF4A4A', badges: [{ set: 'broadcaster', version: '1' }], text: 'Bem-vindos à live! Hoje tem Digimon Kappa', emotes: '25:36-40' },
  { login: 'anabrkd', color: '#00FF7F', badges: [{ set: 'moderator', version: '1' }], text: 'DinoDance DinoDance', emotes: 'emotesv2_dcd06b30a5c24f6eb871e8f5edbd44f7:0-8,10-18' },
  { login: 'geoms_', color: '#B388FF', badges: [], text: 'Essa mensagem aqui é bem grande para mostrar como o texto encolhe sozinho quando alguém manda um textão no chat, sem cortar nada e sem quebrar o layout do overlay 👀' },
  { login: 'timeedukenobi', color: '#DAA520', badges: [], text: 'LUL LUL', emotes: '425618:0-2,4-6' },
  // bloqueada pelo filtro de palavrões (não aparece quando o filtro está ligado)
  { login: 'teste_filtro', color: '#FF0000', badges: [], text: 'boa noite p0rraaa' },
];
let demoIndex = 0;

function demoTick() {
  const d = DEMO[demoIndex++ % DEMO.length];
  onChatMessage({ id: 'demo' + demoIndex, displayName: d.login === 'daniel_sabrina' ? 'Daniel_Sabrina' : d.login,
                  action: false, emotes: '', ...d });
  if (demoIndex % 9 === 0) {
    onChatEvent({ id: 'ev' + demoIndex, login: 'geoms_', displayName: 'geoms_', color: '#B388FF', badges: [],
                  emotes: '', systemText: 'geoms_ se inscreveu no Tier 1. Já são 3 meses!', text: 'Bora Digimon!' });
  }
}

// Recebe configurações ao vivo da página de configuração
window.addEventListener('message', (ev) => {
  if (ev.origin !== location.origin || ev.data?.type !== 'overlay-settings') return;
  const oldChannel = S.channel;
  S = { ...S, ...ev.data.settings };
  applyStyle();
  if (!isDemo && S.channel !== oldChannel) { chatEl.innerHTML = ''; connect(); }
});

// ---------------------------------------------------------------------------
// Aviso de status quando o link é aberto num navegador comum (fora do OBS),
// para não parecer que a página "não funciona" — no OBS ela fica transparente.
// ---------------------------------------------------------------------------
const inObs = !!window.obsstudio;
const statusEl = document.getElementById('status');
function setStatus(text, ok) {
  if (inObs || isPreview || isDemo || !statusEl) return;
  statusEl.hidden = false;
  statusEl.className = 'status ' + (ok ? 'ok' : 'wait');
  statusEl.textContent = text;
}

// ---------------------------------------------------------------------------
// Atualização automática: relê config.json e palavroes.txt do repositório.
// Assim o link do OBS nunca muda — basta editar os arquivos no GitHub.
// ---------------------------------------------------------------------------
const RELOAD_MS = 60 * 1000;
let lastRepoJson = '';

async function refreshFromRepo(first = false) {
  const base = await loadRepoSettings();
  const next = fromParams(location.search, base);   // parâmetros do link têm prioridade
  const json = JSON.stringify(next);
  if (json === lastRepoJson) return;
  lastRepoJson = json;
  const oldChannel = S.channel;
  S = next;
  applyStyle();
  if (!first && !isDemo && S.channel !== oldChannel) { chatEl.innerHTML = ''; connect(); }
}

async function start() {
  applyStyle();
  await refreshFromRepo(true);
  if (isDemo) {
    loadBadges(S.channel);
    loadThirdPartyEmotes(null);
    for (let i = 0; i < 4; i++) demoTick();
    setInterval(demoTick, 2600);
  } else {
    setStatus(`Conectando ao chat de #${S.channel}...`, false);
    connect();
  }
  if (!isPreview) setInterval(() => refreshFromRepo(), RELOAD_MS);
}

start();
