// assets.js — fotos de perfil, insígnias e emotes (Twitch, 7TV, BTTV e FFZ).
// Usa APIs públicas que não precisam de token (funciona direto no OBS).

const AVATAR_TTL = 24 * 60 * 60 * 1000;   // guarda as fotos por 1 dia
const avatarMem = new Map();

async function fetchJson(url) {
  const r = await fetch(url, { cache: 'force-cache' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

// ---------------------------------------------------------------------------
// Foto de perfil
// ---------------------------------------------------------------------------
export function getAvatar(login) {
  login = login.toLowerCase();
  if (avatarMem.has(login)) return avatarMem.get(login);
  const p = (async () => {
    try {
      const cached = JSON.parse(localStorage.getItem('avatar:' + login) || 'null');
      if (cached && Date.now() - cached.t < AVATAR_TTL) return cached.url;
    } catch { /* localStorage indisponível */ }

    let url = null;
    try {
      const data = await fetchJson('https://api.ivr.fi/v2/twitch/user?login=' + encodeURIComponent(login));
      url = data?.[0]?.logo || null;
    } catch { /* tenta a outra fonte */ }
    if (!url) {
      try {
        const r = await fetch('https://decapi.me/twitch/avatar/' + encodeURIComponent(login));
        const t = (await r.text()).trim();
        if (r.ok && t.startsWith('http')) url = t;
      } catch { /* sem foto */ }
    }
    try { localStorage.setItem('avatar:' + login, JSON.stringify({ url, t: Date.now() })); } catch {}
    return url;
  })();
  avatarMem.set(login, p);
  return p;
}

// ---------------------------------------------------------------------------
// Insígnias (sub, mod, VIP, streamer...)
// ---------------------------------------------------------------------------
const badgeMap = new Map();   // "set/version" -> url

function addBadges(list) {
  for (const set of list || []) {
    for (const v of set.versions || []) {
      badgeMap.set(`${set.set_id}/${v.id}`, v.image_url_4x || v.image_url_2x || v.image_url_1x);
    }
  }
}

export async function loadBadges(channel) {
  const jobs = [
    fetchJson('https://api.ivr.fi/v2/twitch/badges/global').then(addBadges).catch(() => {}),
    fetchJson('https://api.ivr.fi/v2/twitch/badges/channel?login=' + encodeURIComponent(channel))
      .then(addBadges).catch(() => {}),
  ];
  await Promise.all(jobs);
}

export function badgeUrl(set, version) {
  return badgeMap.get(`${set}/${version}`) || null;
}

// ---------------------------------------------------------------------------
// Emotes de terceiros (7TV, BTTV, FFZ) — nome -> url
// ---------------------------------------------------------------------------
const extEmotes = new Map();

function add7tv(list) {
  for (const e of list || []) {
    const host = e.data?.host;
    if (!host) continue;
    const files = host.files || [];
    const file = files.find(f => f.name === '2x.webp') || files.find(f => f.name.endsWith('.webp')) || files[0];
    if (file) extEmotes.set(e.name, 'https:' + host.url + '/' + file.name);
  }
}
function addBttv(list) {
  for (const e of list || []) extEmotes.set(e.code, `https://cdn.betterttv.net/emote/${e.id}/2x`);
}
function addFfz(sets) {
  for (const set of Object.values(sets || {})) {
    for (const e of set.emoticons || []) {
      const u = e.urls?.['2'] || e.urls?.['1'];
      if (u) extEmotes.set(e.name, u.startsWith('http') ? u : 'https:' + u);
    }
  }
}

export async function loadThirdPartyEmotes(roomId) {
  const jobs = [
    fetchJson('https://7tv.io/v3/emote-sets/global').then(d => add7tv(d.emotes)).catch(() => {}),
    fetchJson('https://api.betterttv.net/3/cached/emotes/global').then(addBttv).catch(() => {}),
    fetchJson('https://api.frankerfacez.com/v1/set/global').then(d => addFfz(d.sets)).catch(() => {}),
  ];
  if (roomId) {
    jobs.push(
      fetchJson('https://7tv.io/v3/users/twitch/' + roomId).then(d => add7tv(d.emote_set?.emotes)).catch(() => {}),
      fetchJson('https://api.betterttv.net/3/cached/users/twitch/' + roomId)
        .then(d => { addBttv(d.channelEmotes); addBttv(d.sharedEmotes); }).catch(() => {}),
      fetchJson('https://api.frankerfacez.com/v1/room/id/' + roomId).then(d => addFfz(d.sets)).catch(() => {}),
    );
  }
  await Promise.all(jobs);
}

// ---------------------------------------------------------------------------
// Texto -> HTML com emotes
// ---------------------------------------------------------------------------
export function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const twitchEmoteUrl = id => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/3.0`;

function emoteImg(url, name) {
  return `<img class="emote" src="${url}" alt="${escapeHtml(name)}" draggable="false">`;
}

// Retorna { html, emoteOnly } — "emotes" é a tag do IRC ("25:0-4,6-10/1902:12-16")
// maxChars / maxWords: corta mensagens longas (0 = sem limite) e adiciona "…"
export function renderMessage(text, emotesTag, useThirdParty, maxChars = 0, maxWords = 0) {
  let chars = Array.from(text);     // índices da Twitch são em code points
  let cut = chars.length;
  if (maxChars > 0 && cut > maxChars) cut = maxChars;
  if (maxWords > 0) {
    let count = 0, inWord = false;
    for (let k = 0; k < cut; k++) {
      const space = /\s/.test(chars[k]);
      if (!space && !inWord) { if (++count > maxWords) { cut = k; break; } }
      inWord = !space;
    }
  }
  const truncated = cut < chars.length;
  const ranges = [];
  if (emotesTag) {
    for (const part of emotesTag.split('/')) {
      const [id, pos] = part.split(':');
      if (!pos) continue;
      for (const r of pos.split(',')) {
        const [a, b] = r.split('-').map(Number);
        if (Number.isFinite(a) && Number.isFinite(b) && b >= a && b < chars.length) ranges.push({ a, b, id });
      }
    }
    ranges.sort((x, y) => x.a - y.a);
  }
  // não corta um emote pela metade
  for (const r of ranges) if (r.a < cut && r.b >= cut) cut = r.a;
  chars = chars.slice(0, cut);
  while (chars.length && /\s/.test(chars[chars.length - 1])) chars.pop();
  const kept = ranges.filter(r => r.b < chars.length);
  ranges.length = 0;
  ranges.push(...kept);

  const out = [];
  let words = 0, emotes = 0;
  const pushText = (str) => {
    // emotes de terceiros e texto comum, palavra por palavra
    for (const token of str.split(/(\s+)/)) {
      if (!token) continue;
      if (/^\s+$/.test(token)) { out.push(' '); continue; }
      if (useThirdParty && extEmotes.has(token)) { out.push(emoteImg(extEmotes.get(token), token)); emotes++; }
      else { out.push(escapeHtml(token)); words++; }
    }
  };

  let i = 0;
  for (const r of ranges) {
    if (r.a < i) continue;
    if (r.a > i) pushText(chars.slice(i, r.a).join(''));
    out.push(emoteImg(twitchEmoteUrl(r.id), chars.slice(r.a, r.b + 1).join('')));
    emotes++;
    i = r.b + 1;
  }
  if (i < chars.length) pushText(chars.slice(i).join(''));
  if (truncated) out.push('…');

  return { html: out.join(''), emoteOnly: emotes > 0 && words === 0 };
}
