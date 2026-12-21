// 圍棋小教室 線上對弈房間（Cloudflare Worker + Durable Object，免費方案）
// 每個 4 位數房號 = 一個 Room。伺服器不懂圍棋，只負責：記座位（0 開房的人、1 加入的人）、
// 依序記事件（下子、虛手、認輸…）並蓋上伺服器時間、轉給兩邊；斷線回來把整份事件給他重建棋盤。
// 房間 24 小時沒動靜自動清掉。不存任何帳號，只有小朋友自己取的暱稱。
const CORS = { 'Access-Control-Allow-Origin': '*' };
const MAXLOG = 3000, MAXMSG = 4096, TTL = 24 * 3600e3;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/ws\/(\d{4})$/.exec(u.pathname);
    if (u.pathname === '/' || u.pathname === '/ping') return new Response('weiqi-room ok', { headers: CORS });
    if (!m) return new Response('not found', { status: 404, headers: CORS });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('need websocket', { status: 426, headers: CORS });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  }
};

const clip = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);

export class Room {
  constructor(ctx) { this.ctx = ctx; this.st = null; }
  async load() {
    if (!this.st) this.st = (await this.ctx.storage.get('st')) || { seats: [null, null], cfg: null, log: [], at: 0 };
    return this.st;
  }
  async keep() { const st = this.st; st.at = Date.now(); await this.ctx.storage.put('st', st); await this.ctx.storage.setAlarm(Date.now() + TTL); }
  async alarm() { await this.ctx.storage.deleteAll(); this.st = null; }
  on() { const o = [false, false]; for (const w of this.ctx.getWebSockets()) { const s = w.deserializeAttachment(); if (s && s.seat >= 0) o[s.seat] = true; } return o; }
  send(w, o) { try { w.send(JSON.stringify(o)); } catch (e) {} }
  all(o) { for (const w of this.ctx.getWebSockets()) this.send(w, o); }
  pres() { const st = this.st; this.all({ t: 'pres', on: this.on(), seats: st.seats.map(s => s && { name: s.name }) }); }

  async fetch(req) {
    const u = new URL(req.url), q = u.searchParams, role = q.get('role'), pid = clip(q.get('pid'), 40), name = clip(q.get('name'), 12) || '朋友';
    const pair = new WebSocketPair(), [cli, srv] = Object.values(pair);
    const st = await this.load(), now = Date.now(), on = this.on();
    let seat = -1, err = '';
    if (!pid) err = 'bad';
    else if (st.seats[0] && st.seats[0].pid === pid) seat = 0;
    else if (st.seats[1] && st.seats[1].pid === pid) seat = 1;
    else if (role === 'host') {
      // 房號被別人用著（2 小時內有動靜或有人在線上）就說 taken，客戶端換一個號碼
      if (st.seats[0] && (on[0] || on[1] || now - st.at < 2 * 3600e3)) err = 'taken';
      else { this.st = { seats: [null, null], cfg: null, log: [], at: now }; seat = 0; }
    } else if (role === 'join') {
      if (!st.seats[0]) err = 'nohost';
      else if (!st.seats[1]) seat = 1;
      else err = 'full';
    } else err = 'bad';
    this.ctx.acceptWebSocket(srv);
    if (err) { this.send(srv, { t: 'err', e: err }); srv.close(4000, err); return new Response(null, { status: 101, webSocket: cli }); }
    // 同一座位舊的連線關掉（換分頁、重連）
    for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a && a.seat === seat && w !== srv) { w.serializeAttachment({ seat: -1 }); try { w.close(4001, 'replaced'); } catch (e) {} } }
    srv.serializeAttachment({ seat });
    const s = this.st;
    s.seats[seat] = { pid, name };
    if (seat === 0 && role === 'host' && !s.cfg) { try { const c = JSON.parse(q.get('cfg') || '{}'); s.cfg = { n: [9, 13, 19].includes(+c.n) ? +c.n : 9, col: ['g', 'b', 'w'].includes(c.col) ? c.col : 'g', m: [0, 10, 20].includes(+c.m) ? +c.m : 10 }; } catch (e) { s.cfg = { n: 9, col: 'g', m: 10 }; } }
    await this.keep();
    this.send(srv, { t: 'hello', seat, cfg: s.cfg, log: s.log, now: Date.now(), seats: s.seats.map(x => x && { name: x.name }) });
    this.pres();
    return new Response(null, { status: 101, webSocket: cli });
  }

  async webSocketMessage(w, raw) {
    const a = w.deserializeAttachment(); if (!a || a.seat < 0) return;
    if (typeof raw !== 'string' || raw.length > MAXMSG) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'ping') return this.send(w, { t: 'pong', now: Date.now() });
    if (m.t !== 'ev' || !m.e || typeof m.e !== 'object') return;
    const st = await this.load();
    if (st.log.length >= MAXLOG) return this.send(w, { t: 'err', e: 'long' });
    const e = Object.assign({}, m.e, { s: a.seat, ts: Date.now(), q: st.log.length });
    st.log.push(e); await this.keep();
    this.all({ t: 'ev', e, now: e.ts });
  }
  async webSocketClose(w) { try { w.serializeAttachment({ seat: -1 }); } catch (e) {} if (this.st || (await this.load())) this.pres(); }
  async webSocketError(w) { return this.webSocketClose(w); }
}
