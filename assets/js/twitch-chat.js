// twitch-chat.js — cliente anônimo (somente leitura) do chat da Twitch via WebSocket.
// Não precisa de login nem token: entra como "justinfanNNNN".

export class TwitchChat extends EventTarget {
  constructor(channel) {
    super();
    this.channel = channel.toLowerCase();
    this.nick = 'justinfan' + Math.floor(10000 + Math.random() * 89999);
    this.backoff = 1000;
    this.ws = null;
    this.stopped = false;
  }

  connect() {
    this.stopped = false;
    const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    this.ws = ws;
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('PASS SCHMOOPIIE');
      ws.send('NICK ' + this.nick);
      ws.send('JOIN #' + this.channel);
    };
    ws.onmessage = (ev) => {
      for (const line of String(ev.data).split('\r\n')) if (line) this.handle(line);
    };
    ws.onclose = () => {
      this.emit('status', { connected: false });
      if (this.stopped) return;
      setTimeout(() => this.connect(), this.backoff);
      this.backoff = Math.min(this.backoff * 2, 30000);
    };
    ws.onerror = () => ws.close();
  }

  close() {
    this.stopped = true;
    if (this.ws) this.ws.close();
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  handle(line) {
    const m = parseIrc(line);
    const nick = m.prefix.split('!')[0];
    switch (m.command) {
      case 'PING':
        this.ws.send('PONG :' + (m.params[0] || 'tmi.twitch.tv'));
        break;
      case 'RECONNECT':
        this.ws.close();
        break;
      case 'JOIN':
        if (nick === this.nick) { this.backoff = 1000; this.emit('status', { connected: true }); }
        break;
      case 'ROOMSTATE':
        if (m.tags['room-id']) this.emit('room', { roomId: m.tags['room-id'] });
        break;
      case 'PRIVMSG': {
        let text = m.params[1] || '';
        let action = false;
        if (text.startsWith('\u0001ACTION ') && text.endsWith('\u0001')) {
          action = true;
          text = text.slice(8, -1);
        }
        this.emit('message', {
          id: m.tags.id,
          login: nick,
          displayName: m.tags['display-name'] || nick,
          color: m.tags.color || '',
          badges: parseBadges(m.tags.badges),
          emotes: m.tags.emotes || '',
          userId: m.tags['user-id'],
          text,
          action,
        });
        break;
      }
      case 'USERNOTICE': {
        const login = m.tags.login || '';
        this.emit('event', {
          id: m.tags.id,
          kind: m.tags['msg-id'],
          login,
          displayName: m.tags['display-name'] || login,
          color: m.tags.color || '',
          badges: parseBadges(m.tags.badges),
          emotes: m.tags.emotes || '',
          systemText: m.tags['system-msg'] || '',
          text: m.params[1] || '',
        });
        break;
      }
      case 'CLEARCHAT':
        this.emit('clear', { login: m.params[1] || null });
        break;
      case 'CLEARMSG':
        this.emit('delete', { id: m.tags['target-msg-id'] });
        break;
    }
  }
}

function parseIrc(line) {
  const m = { tags: {}, prefix: '', command: '', params: [] };
  let i = 0;
  if (line[0] === '@') {
    const end = line.indexOf(' ');
    for (const kv of line.slice(1, end).split(';')) {
      const eq = kv.indexOf('=');
      const k = eq < 0 ? kv : kv.slice(0, eq);
      m.tags[k] = eq < 0 ? '' : unescapeTag(kv.slice(eq + 1));
    }
    i = end + 1;
  }
  if (line[i] === ':') {
    const end = line.indexOf(' ', i);
    m.prefix = line.slice(i + 1, end);
    i = end + 1;
  }
  let end = line.indexOf(' ', i);
  if (end < 0) end = line.length;
  m.command = line.slice(i, end);
  i = end + 1;
  while (i < line.length) {
    if (line[i] === ':') { m.params.push(line.slice(i + 1)); break; }
    let e = line.indexOf(' ', i);
    if (e < 0) e = line.length;
    m.params.push(line.slice(i, e));
    i = e + 1;
  }
  return m;
}

function unescapeTag(v) {
  return v.replace(/\\(.)/g, (_, c) => ({ s: ' ', ':': ';', '\\': '\\', r: '\r', n: '\n' }[c] ?? c));
}

function parseBadges(tag) {
  if (!tag) return [];
  return tag.split(',').map(b => { const [set, version] = b.split('/'); return { set, version }; });
}
