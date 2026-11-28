// settings.js — configurações do overlay: valores padrão, temas prontos,
// esquema do formulário e conversão de/para a URL.
import { DEFAULT_BAD_WORDS } from './filter.js';

export const DEFAULTS = {
  // Canal
  channel: 'daniel_sabrina',

  // Layout
  direction: 'up',        // up = novas entram embaixo e empurram para cima | down = novas entram em cima
  align: 'left',          // left | right
  maxMessages: 6,         // quantas mensagens ficam na tela
  lifetime: 0,            // segundos até sumir (0 = nunca)
  gap: 16,                // espaço entre mensagens (px)
  padding: 16,            // margem interna do overlay (px)
  animation: 'slide',     // slide | fade | pop | none

  // Texto da mensagem
  font: 'Montserrat',
  fontWeight: 700,
  fontSize: 28,
  minFontSize: 16,        // texto grande encolhe até este tamanho
  maxLines: 3,            // linhas antes de começar a encolher
  textColor: '#ffffff',
  textStroke: 0,          // contorno do texto (px)
  textShadow: true,
  maxChars: 0,            // corta mensagens maiores (0 = sem limite)
  maxWords: 0,            // corta por quantidade de palavras (0 = sem limite)

  // Nome
  nameSize: 22,
  nameBg: '#ffc21a',
  nameColor: '#111111',
  nameUseTwitchColor: false,
  nameUppercase: false,
  showBadges: true,

  // Avatar
  showAvatar: true,
  avatarSize: 78,
  avatarBorder: '#ffc21a',
  avatarBorderWidth: 4,
  avatarUseTwitchColor: false,

  // Caixa da mensagem
  bubbleBg: '#111111',
  bubbleOpacity: 92,
  bubbleBorder: '#000000',
  bubbleBorderWidth: 0,
  radius: 14,
  shadow: true,
  accentBar: false,       // barrinha na cor do usuário

  // Emotes e filtros
  emoteScale: 1.5,        // tamanho do emote em relação ao texto
  thirdPartyEmotes: true, // 7TV, BTTV e FFZ
  hideCommands: true,     // esconde mensagens que começam com "!"
  ignoreUsers: 'nightbot,streamelements,streamlabs,moobot,fossabot,wizebot,sery_bot',
  showEvents: true,       // subs, raids, presentes

  // Filtro de palavrões
  filterBadWords: true,   // mensagem com palavrão não aparece
  filterNames: true,      // também bloqueia nomes de usuário com palavrão
  badWords: DEFAULT_BAD_WORDS,
};

// Temas prontos (só sobrescrevem a aparência)
export const PRESETS = {
  classico: {
    label: 'Clássico amarelo',
    font: 'Montserrat', fontWeight: 700, nameBg: '#ffc21a', nameColor: '#111111',
    avatarBorder: '#ffc21a', bubbleBg: '#111111', bubbleOpacity: 92, bubbleBorderWidth: 0,
    textColor: '#ffffff', radius: 14, nameUseTwitchColor: false, avatarUseTwitchColor: false,
    accentBar: false, textStroke: 0,
  },
  twitch: {
    label: 'Roxo Twitch',
    font: 'Poppins', fontWeight: 700, nameBg: '#9146ff', nameColor: '#ffffff',
    avatarBorder: '#9146ff', bubbleBg: '#18181b', bubbleOpacity: 94, bubbleBorder: '#9146ff',
    bubbleBorderWidth: 2, textColor: '#efeff1', radius: 12, nameUseTwitchColor: false,
    avatarUseTwitchColor: false, accentBar: false, textStroke: 0,
  },
  digimon: {
    label: 'Azul aventura',
    font: 'Nunito', fontWeight: 800, nameBg: '#1e88ff', nameColor: '#ffffff',
    avatarBorder: '#ffffff', bubbleBg: '#0b1c3d', bubbleOpacity: 92, bubbleBorder: '#ffc21a',
    bubbleBorderWidth: 3, textColor: '#ffffff', radius: 18, nameUseTwitchColor: false,
    avatarUseTwitchColor: false, accentBar: false, textStroke: 0,
  },
  neon: {
    label: 'Neon',
    font: 'Poppins', fontWeight: 600, nameBg: '#00e5ff', nameColor: '#001014',
    avatarBorder: '#00e5ff', bubbleBg: '#05070d', bubbleOpacity: 88, bubbleBorder: '#00e5ff',
    bubbleBorderWidth: 2, textColor: '#e8fbff', radius: 10, nameUseTwitchColor: false,
    avatarUseTwitchColor: false, accentBar: false, textStroke: 0,
  },
  rosa: {
    label: 'Rosa',
    font: 'Nunito', fontWeight: 800, nameBg: '#ff4fa3', nameColor: '#ffffff',
    avatarBorder: '#ff4fa3', bubbleBg: '#2a0f1f', bubbleOpacity: 92, bubbleBorderWidth: 0,
    textColor: '#ffffff', radius: 20, nameUseTwitchColor: false, avatarUseTwitchColor: false,
    accentBar: false, textStroke: 0,
  },
  usuario: {
    label: 'Cor de cada usuário',
    font: 'Inter', fontWeight: 700, nameBg: '#ffffff', nameColor: '#111111',
    avatarBorder: '#ffffff', bubbleBg: '#101014', bubbleOpacity: 88, bubbleBorderWidth: 0,
    textColor: '#ffffff', radius: 12, nameUseTwitchColor: true, avatarUseTwitchColor: true,
    accentBar: true, textStroke: 0,
  },
  minimal: {
    label: 'Minimalista (sem caixa)',
    font: 'Inter', fontWeight: 800, nameBg: '#ffffff', nameColor: '#111111',
    avatarBorder: '#ffffff', bubbleBg: '#000000', bubbleOpacity: 0, bubbleBorderWidth: 0,
    textColor: '#ffffff', radius: 0, nameUseTwitchColor: true, avatarUseTwitchColor: true,
    accentBar: false, textStroke: 2,
  },
};

export const FONTS = [
  'Montserrat', 'Poppins', 'Nunito', 'Inter', 'Roboto', 'Open Sans', 'Lato', 'Raleway',
  'Rubik', 'Baloo 2', 'Fredoka', 'Bebas Neue', 'Bangers', 'Luckiest Guy', 'Press Start 2P',
];

// Esquema usado para montar o formulário da página de configuração
export const SCHEMA = [
  { title: 'Canal', icon: '📺', fields: [
    { key: 'channel', label: 'Canal da Twitch', type: 'text', placeholder: 'daniel_sabrina' },
  ]},
  { title: 'Layout', icon: '🧩', fields: [
    { key: 'direction', label: 'Novas mensagens', type: 'select', options: [
      ['up', 'Entram embaixo e sobem'], ['down', 'Entram em cima e descem']] },
    { key: 'align', label: 'Alinhamento', type: 'select', options: [['left', 'Esquerda'], ['right', 'Direita']] },
    { key: 'maxMessages', label: 'Mensagens na tela', type: 'range', min: 1, max: 20, step: 1 },
    { key: 'lifetime', label: 'Sumir depois de (s) — 0 = nunca', type: 'range', min: 0, max: 300, step: 5 },
    { key: 'gap', label: 'Espaço entre mensagens', type: 'range', min: 0, max: 48, step: 1, unit: 'px' },
    { key: 'padding', label: 'Margem do overlay', type: 'range', min: 0, max: 80, step: 1, unit: 'px' },
    { key: 'animation', label: 'Animação', type: 'select', options: [
      ['slide', 'Deslizar'], ['pop', 'Pop'], ['fade', 'Aparecer'], ['none', 'Nenhuma']] },
  ]},
  { title: 'Texto', icon: '🔤', fields: [
    { key: 'font', label: 'Fonte', type: 'select', options: FONTS.map(f => [f, f]) },
    { key: 'fontWeight', label: 'Espessura', type: 'select', options: [
      [400, 'Normal'], [600, 'Semi-negrito'], [700, 'Negrito'], [800, 'Extra-negrito'], [900, 'Black']] },
    { key: 'fontSize', label: 'Tamanho do texto', type: 'range', min: 12, max: 60, step: 1, unit: 'px' },
    { key: 'minFontSize', label: 'Tamanho mínimo (texto grande encolhe)', type: 'range', min: 10, max: 40, step: 1, unit: 'px' },
    { key: 'maxLines', label: 'Linhas antes de encolher', type: 'range', min: 1, max: 8, step: 1 },
    { key: 'textColor', label: 'Cor do texto', type: 'color' },
    { key: 'textStroke', label: 'Contorno do texto', type: 'range', min: 0, max: 6, step: 0.5, unit: 'px' },
    { key: 'textShadow', label: 'Sombra no texto', type: 'checkbox' },
    { key: 'maxChars', label: 'Máx. de letras (0 = sem limite)', type: 'range', min: 0, max: 500, step: 10 },
    { key: 'maxWords', label: 'Máx. de palavras (0 = sem limite)', type: 'range', min: 0, max: 100, step: 1 },
  ]},
  { title: 'Nome', icon: '🏷️', fields: [
    { key: 'nameSize', label: 'Tamanho do nome', type: 'range', min: 10, max: 48, step: 1, unit: 'px' },
    { key: 'nameBg', label: 'Fundo do nome', type: 'color' },
    { key: 'nameColor', label: 'Cor do nome', type: 'color' },
    { key: 'nameUseTwitchColor', label: 'Usar a cor do usuário na Twitch', type: 'checkbox' },
    { key: 'nameUppercase', label: 'Nome em MAIÚSCULAS', type: 'checkbox' },
    { key: 'showBadges', label: 'Mostrar insígnias (sub, mod, VIP...)', type: 'checkbox' },
  ]},
  { title: 'Avatar', icon: '🙂', fields: [
    { key: 'showAvatar', label: 'Mostrar foto de perfil', type: 'checkbox' },
    { key: 'avatarSize', label: 'Tamanho da foto', type: 'range', min: 32, max: 140, step: 1, unit: 'px' },
    { key: 'avatarBorder', label: 'Cor da moldura', type: 'color' },
    { key: 'avatarBorderWidth', label: 'Espessura da moldura', type: 'range', min: 0, max: 12, step: 1, unit: 'px' },
    { key: 'avatarUseTwitchColor', label: 'Moldura na cor do usuário', type: 'checkbox' },
  ]},
  { title: 'Caixa da mensagem', icon: '💬', fields: [
    { key: 'bubbleBg', label: 'Cor de fundo', type: 'color' },
    { key: 'bubbleOpacity', label: 'Opacidade do fundo', type: 'range', min: 0, max: 100, step: 1, unit: '%' },
    { key: 'bubbleBorder', label: 'Cor da borda', type: 'color' },
    { key: 'bubbleBorderWidth', label: 'Espessura da borda', type: 'range', min: 0, max: 10, step: 1, unit: 'px' },
    { key: 'radius', label: 'Arredondamento', type: 'range', min: 0, max: 40, step: 1, unit: 'px' },
    { key: 'shadow', label: 'Sombra', type: 'checkbox' },
    { key: 'accentBar', label: 'Barra na cor do usuário', type: 'checkbox' },
  ]},
  { title: 'Emotes e filtros', icon: '😎', fields: [
    { key: 'emoteScale', label: 'Tamanho dos emotes', type: 'range', min: 1, max: 3, step: 0.1, unit: 'x' },
    { key: 'thirdPartyEmotes', label: 'Emotes 7TV, BTTV e FFZ', type: 'checkbox' },
    { key: 'hideCommands', label: 'Esconder comandos (!comando)', type: 'checkbox' },
    { key: 'showEvents', label: 'Mostrar subs, raids e presentes', type: 'checkbox' },
    { key: 'ignoreUsers', label: 'Ignorar usuários (separados por vírgula)', type: 'textarea' },
  ]},
  { title: 'Filtro de palavrões', icon: '🚫', fields: [
    { key: 'filterBadWords', label: 'Bloquear mensagens com palavrão', type: 'checkbox' },
    { key: 'filterNames', label: 'Bloquear nomes de usuário com palavrão', type: 'checkbox' },
    { key: 'badWords', label: 'Palavras bloqueadas (separadas por vírgula)', type: 'textarea', rows: 6,
      hint: 'Use * no fim para "começa com" (ex.: merd* bloqueia merda, merdinha). Frases também funcionam: filho da puta. Acentos, MAIÚSCULAS, letras repetidas (porraaa) e números (p0rr4) são detectados.' },
    { key: '_tester', label: 'Testar uma mensagem', type: 'tester' },
  ]},
];

// ---------------------------------------------------------------------------
// URL <-> configurações. Só vão para a URL os valores diferentes do padrão.
// ---------------------------------------------------------------------------
// base: configurações de partida (padrão + config.json do repositório)
export function fromParams(search, base = DEFAULTS) {
  const p = new URLSearchParams(search);
  const s = { ...base };
  for (const [key, def] of Object.entries(DEFAULTS)) {
    if (!p.has(key)) continue;
    const raw = p.get(key);
    if (typeof def === 'boolean') s[key] = raw === '1' || raw === 'true';
    else if (typeof def === 'number') { const n = parseFloat(raw); if (!Number.isNaN(n)) s[key] = n; }
    else if (def.startsWith('#')) { if (/^#?[0-9a-f]{6}$/i.test(raw)) s[key] = '#' + raw.replace('#', ''); }
    else s[key] = raw;
  }
  s.channel = normalizeChannel(s.channel) || DEFAULTS.channel;
  return s;
}

// Aceita do config.json só chaves conhecidas e do tipo certo
export function sanitize(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const [key, def] of Object.entries(DEFAULTS)) {
    const v = obj[key];
    if (v === undefined || typeof v !== typeof def) continue;
    if (typeof def === 'string' && def.startsWith('#') && !/^#[0-9a-f]{6}$/i.test(v)) continue;
    out[key] = v;
  }
  return out;
}

// Só o que é diferente do padrão (para gerar o config.json)
export function diffFromDefaults(s, skip = []) {
  const out = {};
  for (const [key, def] of Object.entries(DEFAULTS)) {
    if (skip.includes(key)) continue;
    if (s[key] !== undefined && s[key] !== def) out[key] = s[key];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Configuração salva no repositório (link curto que nunca muda)
//   config.json   -> aparência e opções
//   palavroes.txt -> lista de palavrões, uma por linha
// ---------------------------------------------------------------------------
const bust = () => 'v=' + Date.now();   // evita pegar versão antiga do cache

export async function fetchRepoConfig() {
  try {
    const r = await fetch(new URL('config.json?' + bust(), document.baseURI), { cache: 'no-store' });
    if (r.ok) return sanitize(await r.json());
  } catch { /* sem config.json: usa o padrão */ }
  return {};
}

export async function fetchRepoBadWords() {
  try {
    const r = await fetch(new URL('palavroes.txt?' + bust(), document.baseURI), { cache: 'no-store' });
    if (!r.ok) return null;
    return parseWordList(await r.text());
  } catch { return null; }
}

// "porra\ncaralho  # comentário\nfilho da puta" -> "porra, caralho, filho da puta"
export function parseWordList(text) {
  return String(text).split(/\r?\n/)
    .map(l => l.replace(/#.*/, '').trim())
    .flatMap(l => l.split(','))
    .map(w => w.trim())
    .filter(Boolean)
    .join(', ');
}

export function toWordFile(list) {
  return String(list).split(/[,;\n]+/).map(w => w.trim()).filter(Boolean).join('\n') + '\n';
}

// padrão < config.json < palavroes.txt < parâmetros do link
export async function loadRepoSettings() {
  const [cfg, words] = await Promise.all([fetchRepoConfig(), fetchRepoBadWords()]);
  const base = { ...DEFAULTS, ...cfg };
  if (words) base.badWords = words;
  return base;
}

export function toParams(s) {
  const p = new URLSearchParams();
  for (const [key, def] of Object.entries(DEFAULTS)) {
    const v = s[key];
    if (v === undefined || v === def) continue;
    if (typeof def === 'boolean') p.set(key, v ? '1' : '0');
    else if (typeof v === 'string' && v.startsWith('#')) p.set(key, v.slice(1));
    else p.set(key, String(v));
  }
  return p.toString();
}

export function normalizeChannel(v) {
  return String(v || '').trim().replace(/^.*twitch\.tv\//i, '').replace(/[/?#].*$/, '')
    .replace(/^#/, '').toLowerCase();
}
