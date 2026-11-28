// filter.js — filtro de palavrões.
// Se a mensagem tiver qualquer palavra da lista (no começo, no meio ou no fim),
// ela inteira NÃO aparece no overlay.
//
// Pega também variações comuns para burlar o filtro:
//   acentos ........... "merdá"  -> "merda"
//   maiúsculas ........ "PORRA"  -> "porra"
//   letras repetidas .. "porraaaa", "caaaralho"
//   números/símbolos .. "p0rr4", "m3rd@", "$uck"
//   plural ............ "merdas", "putas"
//   separado .......... "c.a.r.a.l.h.o", "c a r a l h o" (palavras com 5+ letras)
//
// Na lista: use * no fim para "começa com" (ex.: "fud*" bloqueia fuder, fudido...).
// Frases com espaço também funcionam (ex.: "filho da puta").

const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b' };

export function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')    // tira acentos
    .replace(/[0-9@$]/g, c => LEET[c] ?? c)                // leetspeak
    .replace(/([a-z])\1+/g, '$1');                         // "porraaa" -> "pora"
}

function tokens(text) {
  return normalize(text).split(/[^a-z]+/).filter(Boolean);
}

// Compila a lista uma vez (cache pelo texto da lista)
let cacheKey = null;
let compiled = [];

function compile(list) {
  if (list === cacheKey) return compiled;
  cacheKey = list;
  compiled = String(list || '')
    .split(/[,;\n]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(raw => {
      const prefix = raw.endsWith('*');
      const words = tokens(prefix ? raw.slice(0, -1) : raw);
      return { raw, prefix, words, compact: words.join('') };
    })
    .filter(e => e.words.length);
  return compiled;
}

// Retorna a palavra da lista encontrada, ou null
export function findBadWord(text, list) {
  const entries = compile(list);
  if (!entries.length || !text) return null;
  const toks = tokens(text);
  const compactText = toks.join('');
  const joined = ' ' + toks.join(' ') + ' ';

  for (const e of entries) {
    if (e.words.length > 1) {
      // frase: "filho da puta"
      if (joined.includes(' ' + e.words.join(' ') + ' ')) return e.raw;
      if (e.compact.length >= 8 && compactText.includes(e.compact)) return e.raw;
      continue;
    }
    const w = e.words[0];
    for (const t of toks) {
      if (t === w || t === w + 's' || t === w + 'es') return e.raw;
      if (e.prefix && t.startsWith(w)) return e.raw;
    }
    // escrito separado: "c a r a l h o", "c.a.r.a.l.h.o" (só palavras longas, para evitar falso positivo)
    // exige separador entre as letras e que não esteja grudado em outra palavra
    // (assim "notario" não é confundido com "otario")
    if (w.length >= 5 && compactText.includes(w)) {
      const norm = normalize(text);
      const spaced = new RegExp(w.split('').join('[^a-z]*'), 'g');
      let m;
      while ((m = spaced.exec(norm))) {
        const before = norm[m.index - 1] || ' ';
        const after = norm[m.index + m[0].length] || ' ';
        if (/[^a-z]/.test(m[0]) && !/[a-z]/.test(before) && !/[a-z]/.test(after)) return e.raw;
        spaced.lastIndex = m.index + 1;
      }
    }
  }
  return null;
}

export const DEFAULT_BAD_WORDS = [
  'porra', 'caralho', 'karalho', 'buceta', 'boceta', 'puta', 'puto', 'putaria', 'merda', 'bosta',
  'foda', 'fodase', 'foda-se', 'foder', 'fode', 'fodido', 'fodida', 'fuder', 'fude', 'fudeu', 'fudido', 'fudida', 'fdp', 'filho da puta', 'pqp',
  'vsf', 'vtnc', 'tnc', 'vai se foder', 'vai tomar no cu', 'cu', 'cuzao', 'cuzão', 'arrombado',
  'arrombada', 'desgraçado', 'desgraçada', 'otario', 'otária', 'babaca', 'cacete',
  'vagabundo', 'vagabunda', 'corno', 'retardado', 'retardada', 'viado', 'pau no cu',
  'piroca', 'xoxota', 'xereca', 'punheta', 'siririca', 'prostituta',
].join(', ');
