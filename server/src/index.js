/* ===== Carrom Mania का ऑनलाइन कमरा =====
   दो फ़ोन एक कोड से जुड़ते हैं। यह सिर्फ़ एक की बात दूसरे तक पहुँचाता है और आख़िरी स्थिति याद रखता है,
   ताकि नेट कटने पर खेल वहीं से जुड़े। खेल के नियम यहाँ नहीं, दोनों फ़ोन में चलते हैं।
   GET /new          -> { code }
   WS  /ws?code=1234&key=<फ़ोन की अपनी चाबी>&name=<नाम> */
import { DurableObject } from 'cloudflare:workers';
const HEAD = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' }, json = (o, status = 200) => Response.json(o, { status, headers: HEAD });
const WAIT = 15 * 60e3, IDLE = 20 * 60e3, MAX = 9000, KINDS = new Set(['start', 'shot', 'aim', 'say', 'again', 'bye']);
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);

export default {
  async fetch(req, env) {
    const u = new URL(req.url), code = u.searchParams.get('code') || '';
    if (u.pathname === '/new') { const b = new Uint32Array(12); crypto.getRandomValues(b); for (const n of b) { const c = String(1000 + n % 9000); if (await env.ROOM.getByName(c).claim()) return json({ code: c }); } return json({ error: 'busy' }, 503); }
    if (u.pathname === '/ws') { if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'ws' }, 426); if (!/^\d{4}$/.test(code)) return json({ error: 'code' }, 400); return env.ROOM.getByName(code).fetch(req); }
    return json({ ok: 'Carrom Mania' }, u.pathname === '/' ? 200 : 404);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async claim() { if (await this.ctx.storage.get('room')) return false; await this.ctx.storage.put('room', { keys: [], names: [] }); await this.ctx.storage.setAlarm(Date.now() + WAIT); return true; }
  live(not) { return this.ctx.getWebSockets().filter(w => w !== not && w.readyState === 1); }
  tell(o, not) { const s = typeof o === 'string' ? o : JSON.stringify(o); for (const w of this.live(not)) try { w.send(s); } catch { } }
  async fetch(req) {
    const u = new URL(req.url), key = (u.searchParams.get('key') || '').slice(0, 40), name = clean(u.searchParams.get('name')), room = await this.ctx.storage.get('room'), [a, b] = Object.values(new WebSocketPair());
    const no = why => { b.accept(); b.send(JSON.stringify({ t: 'no', why })); b.close(4000, why); return new Response(null, { status: 101, webSocket: a }); };
    if (!room) return no('gone'); if (key.length < 8) return no('key');
    let me = room.keys.indexOf(key); if (me < 0) { if (room.keys.length > 1) return no('full'); me = room.keys.push(key) - 1; } room.names[me] = name;
    await this.ctx.storage.put('room', room); await this.ctx.storage.deleteAlarm(); if (room.keys.length < 2) await this.ctx.storage.setAlarm(Date.now() + WAIT);
    for (const w of this.ctx.getWebSockets(String(me))) try { w.close(4001, 'again'); } catch { }
    this.ctx.acceptWebSocket(b, [String(me)]); b.serializeAttachment({ me, n: 0, t: 0 });
    const snap = await this.ctx.storage.get('snap') || null, on = [0, 1].map(i => i === me || this.ctx.getWebSockets(String(i)).some(w => w.readyState === 1));
    for (const w of this.live()) { const i = w.deserializeAttachment()?.me; if (i === undefined || w !== b && i === me) continue; w.send(JSON.stringify({ t: 'hi', you: i, names: room.names, on, snap: i === me ? snap : null })); }
    return new Response(null, { status: 101, webSocket: a });
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX) return; const at = ws.deserializeAttachment(), now = Date.now();
    if (now - at.t > 10e3) { at.t = now; at.n = 0; } if (++at.n > 120) return ws.close(4002, 'fast'); ws.serializeAttachment(at);
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || !KINDS.has(m.t)) return;
    if ((m.t === 'start' || m.t === 'shot') && m.g) await this.ctx.storage.put('snap', m.g);
    m.from = at.me; this.tell(m, ws);
    if (m.t === 'bye') { for (const w of this.live()) try { w.close(4003, 'bye'); } catch { } await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  }
  async gone(ws) { const me = ws.deserializeAttachment()?.me; if (this.ctx.getWebSockets(String(me)).some(w => w !== ws && w.readyState === 1)) return; this.tell({ t: 'off', who: me }, ws); if (!this.live(ws).length && await this.ctx.storage.get('room')) await this.ctx.storage.setAlarm(Date.now() + IDLE); }
  async webSocketClose(ws, code) { await this.gone(ws); try { ws.close(code === 1006 || code === 1005 ? 1000 : code); } catch { } }
  async webSocketError(ws) { await this.gone(ws); }
  async alarm() { const room = await this.ctx.storage.get('room'); if (room && room.keys.length > 1 && this.live().length) return; this.tell({ t: 'no', why: 'gone' }); for (const w of this.live()) try { w.close(4000, 'gone'); } catch { } await this.ctx.storage.deleteAll(); }
}
