/* ===== ऑनलाइन: दो फ़ोन, एक कोड =====
   यहाँ सिर्फ़ जुड़ना, टूटने पर फिर जुड़ना और संदेश भेजना है। खेल में उनका इस्तेमाल game.js करता है। सर्वर server/ में है। */
const Net = (() => {
  const HTTP = window.CARROM_SERVER || 'https://carrom-room.cricketmania.workers.dev', WS = HTTP.replace(/^http/, 'ws'), N = { on: false, up: false, code: '', me: 0, names: [], peer: false, hear: () => { } };
  let ws = null, tries = 0, timer = 0, beat = 0, pong = 0, key = '', name = '';
  const store = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem('carrom-room')); v ? localStorage.setItem('carrom-room', JSON.stringify(v)) : localStorage.removeItem('carrom-room'); } catch (e) { return null; } };
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 30);
  function drop() { clearInterval(beat); clearTimeout(timer); if (ws) { const w = ws; ws = null; w.onopen = w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch (e) { } } N.up = false; }
  function link() { drop(); if (!N.on) return; let w; try { w = ws = new WebSocket(`${WS}/ws?code=${N.code}&key=${key}&name=${encodeURIComponent(name)}`); } catch (e) { return again(); }
    timer = setTimeout(() => { if (ws === w && w.readyState !== 1) again(); }, 9000);
    w.onopen = () => { clearTimeout(timer); tries = 0; N.up = true; pong = Date.now(); beat = setInterval(() => { if (Date.now() - pong > 26e3) return again(); try { w.send('ping'); } catch (e) { } }, 9000); };
    w.onmessage = e => { pong = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hi') { N.me = m.you; N.names = m.names; N.peer = !!m.on[1 - m.you]; store({ code: N.code, key, name, t: Date.now() }); } else if (m.t === 'off') N.peer = false; else if (m.t === 'no' || m.t === 'bye') { N.stop(true); } N.hear(m); };
    w.onclose = () => { if (ws === w) again(); }; }
  function again() { drop(); if (!N.on) return; N.hear({ t: 'down', n: ++tries }); timer = setTimeout(link, Math.min(6000, 500 * tries)); }
  N.join = (code, who, old) => { key = old && old.key || newKey(); name = who; N.code = code; N.on = true; N.peer = false; tries = 0; link(); };
  N.make = async who => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(HTTP + '/new', { signal: c.signal }), j = await r.json(); if (!/^\d{4}$/.test(j.code)) throw 0; N.join(j.code, who); return j.code; } finally { clearTimeout(t); } };
  N.send = m => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; };
  N.stop = quiet => { if (N.on && !quiet) N.send({ t: 'bye' }); N.on = false; store(null); const w = ws; if (w && !quiet) { ws = null; w.onclose = w.onmessage = null; clearInterval(beat); clearTimeout(timer); setTimeout(() => { try { w.close(); } catch (e) { } }, 400); N.up = false; } else drop(); };
  N.old = () => { const o = store(); return o && Date.now() - o.t < 20 * 60e3 && /^\d{4}$/.test(o.code) ? o : null; };
  N.kick = () => { if (N.on && (!ws || ws.readyState > 1)) link(); }; addEventListener('online', N.kick); document.addEventListener('visibilitychange', () => { if (!document.hidden) N.kick(); });
  return N;
})();
