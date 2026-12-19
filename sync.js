/* MotoPit — sinkronisasi antarperangkat (opsional, lewat Supabase milik pemilik situs).
 *
 * Cara kerja singkat:
 * - Data lokal tetap sumber utama; aplikasi berjalan penuh tanpa internet dan tanpa login.
 * - Tiap motor/jadwal/servis/catatan odometer menjadi satu baris di tabel records (docs/supabase.sql).
 * - Perubahan dideteksi dengan membandingkan sidik (hash) tiap catatan dengan sidik terakhir yang diketahui.
 * - Bila dua perangkat mengubah catatan yang sama, perubahan terakhir (m) yang dipakai.
 * - Penghapusan disimpan sebagai penanda (x: true) agar catatan tidak muncul lagi dari perangkat lain.
 * - Data contoh dan Pengaturan tidak disinkronkan.
 */
(function () {
  'use strict';
  const I = window.MCI18n;
  const D = window.MCData;
  const KINDS = ['vehicles', 'odometerLogs', 'schedules', 'services'];
  const META_KEY = 'motocare.sync.v1';
  const MAX_LEN = 950000;                 // sama dengan batas kolom d di docs/supabase.sql
  const OVERLAP = 5 * 60 * 1000;          // baca ulang 5 menit terakhir agar tidak ada yang terlewat
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function hash(str) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  /** Nama bawaan selalu dikirim dalam bahasa Indonesia, supaya perangkat berbahasa lain tidak saling menimpa. */
  function localize(kind, rec, lang) {
    const mini = { vehicles: [], schedules: [], services: [] };
    if (mini[kind]) { mini[kind].push(rec); I.localizeState(mini, D.TYPE_NAMES, lang); }
    return rec;
  }
  const canon = (kind, rec) => JSON.stringify(localize(kind, JSON.parse(JSON.stringify(rec)), 'id'));

  /**
   * ctx: { storage, getState, applyRemote(mutator) -> bool, shrink(kind, rec) -> Promise<rec>, onStatus(), onReset() }
   * backend: { listen(uid, sejak, cb(docs, lengkap), err) -> stop, write(uid, items) -> Promise }
   */
  function createEngine(ctx, backend) {
    let meta = readMeta();
    let stop = null, ready = false, busy = false, again = false, timer = null, gen = 0;
    const status = { kode: 'mati', galat: '' };    // mati | menyambung | sinkron | mengirim | offline | galat

    function blank() { return { uid: null, aktif: false, email: '', tautPada: 0, cursor: 0, terakhir: 0, rec: {} }; }
    function readMeta() { try { return Object.assign(blank(), JSON.parse(ctx.storage.getItem(META_KEY)) || {}); } catch (_) { return blank(); } }
    function saveMeta() { try { ctx.storage.setItem(META_KEY, JSON.stringify(meta)); } catch (_) { /* dicoba lagi pada perubahan berikutnya */ } }
    function setStatus(kode, galat) { status.kode = kode; status.galat = galat || ''; ctx.onStatus(status); }

    function eachLocal(fn) {
      const st = ctx.getState();
      KINDS.forEach((k) => st[k].forEach((r) => { if (r && r.id && !r.isDemo) fn(k + '/' + r.id, k, r); }));
    }

    /** Menandai catatan yang berubah atau terhapus sejak terakhir diketahui. awal=true: penautan pertama. */
    function scan(awal) {
      const seen = {};
      const now = Date.now();
      eachLocal((key, kind, r) => {
        seen[key] = 1;
        const h = hash(canon(kind, r));
        const old = own(meta.rec, key) ? meta.rec[key] : null;
        if (old && !old.x && old.h === h) return;
        // Catatan yang belum pernah ditautkan diberi waktu paling tua: versi cloud, bila ada, yang menang.
        meta.rec[key] = { h, m: !old && awal ? 1 : Math.max(now, (old ? old.m : 0) + 1), p: 1 };
      });
      Object.keys(meta.rec).forEach((key) => {
        const old = meta.rec[key];
        if (seen[key] || old.x) return;
        if (awal) delete meta.rec[key];          // menautkan ulang tidak pernah menghapus data di cloud
        else meta.rec[key] = { h: '', m: Math.max(now, old.m + 1), p: 1, x: 1 };
      });
      saveMeta();
    }

    function receive(docs, lengkap) {
      let resetAt = 0, cursor = meta.cursor;
      const todo = [];
      docs.forEach((d) => {
        if (d.s) cursor = Math.max(cursor, d.s);
        if (d.k === 'reset') { resetAt = Math.max(resetAt, d.m); return; }
        if (!KINDS.includes(d.k) || !d.i) return;
        const key = d.k + '/' + d.i;
        const h = d.x ? '' : hash(d.d);
        const r = own(meta.rec, key) ? meta.rec[key] : null;
        if (r && r.m > d.m) return;
        if (r && r.m === d.m && r.h === h && !!r.x === !!d.x) { r.p = 0; return; }
        todo.push({ key, h, d });
      });
      if (resetAt > meta.tautPada) { disable(); ctx.onReset(); return; }
      if (todo.length) {
        const ok = ctx.applyRemote((st) => {
          todo.forEach(({ d }) => {
            const list = st[d.k];
            const at = list.findIndex((x) => x.id === d.i);
            if (d.x) { if (at >= 0) list.splice(at, 1); return; }
            const rec = localize(d.k, JSON.parse(d.d), I.get());
            if (rec.id !== d.i) return;
            if (at >= 0) list[at] = rec; else list.push(rec);
          });
        });
        if (!ok) { setStatus('galat', 'simpan'); return; }
        todo.forEach(({ key, h, d }) => { meta.rec[key] = d.x ? { h: '', m: d.m, p: 0, x: 1 } : { h, m: d.m, p: 0 }; });
      }
      meta.cursor = cursor;
      if (lengkap) { ready = true; meta.terakhir = Date.now(); }
      saveMeta();
      if (lengkap) push();
    }

    async function push() {
      if (!ready || !meta.aktif) return;
      if (busy) { again = true; return; }
      const keys = Object.keys(meta.rec).filter((k) => meta.rec[k].p && !meta.rec[k].besar);
      if (!keys.length) { setStatus('sinkron'); return; }
      busy = true;
      const mine = gen;
      setStatus('mengirim');
      try {
        const local = {};
        eachLocal((key, kind, r) => { local[key] = { kind, r }; });
        let batch = [], size = 0, rescan = false;
        const flush = async () => {
          if (!batch.length) return;
          const sent = batch; batch = []; size = 0;
          await backend.write(meta.uid, sent);
          if (mine !== gen) return;
          sent.forEach((it) => { const r = meta.rec[it.k + '/' + it.i]; if (r && r.m === it.m) r.p = 0; });
          saveMeta();
        };
        for (const key of keys) {
          if (mine !== gen) return;
          const r = meta.rec[key];
          const cut = key.indexOf('/');
          const it = { k: key.slice(0, cut), i: key.slice(cut + 1), m: r.m, x: !!r.x, d: '' };
          if (!r.x) {
            if (!local[key]) { rescan = true; continue; }
            it.d = canon(local[key].kind, local[key].r);
            if (it.d.length > MAX_LEN) { await shrinkLocal(key, local[key]); again = true; continue; }
            if (hash(it.d) !== r.h) { rescan = true; continue; }
          }
          if (batch.length >= 200 || size + it.d.length > 4e6) await flush();
          batch.push(it); size += it.d.length;
        }
        await flush();
        if (mine !== gen) return;
        if (rescan) { scan(); again = true; }
        meta.terakhir = Date.now();
        saveMeta();
        setStatus('sinkron');
      } catch (e) {
        if (mine !== gen) return;
        setStatus(online() ? 'galat' : 'offline', e && e.code || 'kirim');
        clearTimeout(timer);
        if (e && e.code === 'login') { halt(); return; }
        timer = setTimeout(push, 30000);
      } finally {
        busy = false;
        if (again && mine === gen) { again = false; setTimeout(push, 0); }
      }
    }
    async function shrinkLocal(key, item) {
      const small = await ctx.shrink(item.kind, JSON.parse(JSON.stringify(item.r)));
      if (!small || canon(item.kind, small).length > MAX_LEN) { if (meta.rec[key]) meta.rec[key].besar = 1; saveMeta(); return; }
      ctx.applyRemote((st) => { const a = st[item.kind]; const at = a.findIndex((x) => x.id === small.id); if (at >= 0) a[at] = small; });
      scan();
    }
    const online = () => navigator.onLine !== false;

    function connect() {
      halt();
      if (!meta.aktif) return;
      if (!online()) { setStatus('offline'); return; }
      setStatus('menyambung');
      const mine = gen;
      stop = backend.listen(meta.uid, Math.max(0, meta.cursor - OVERLAP),
        (docs, lengkap) => { if (mine === gen) receive(docs, lengkap); },
        (e) => {
          if (mine !== gen) return;
          const code = e && e.code || 'baca';
          if (code === 'login') halt();   // selain itu backend mencoba lagi sendiri
          setStatus(code === 'jaringan' && !online() ? 'offline' : 'galat', code);
        });
    }
    function halt() { gen++; ready = false; again = false; clearTimeout(timer); if (stop) { stop(); stop = null; } }
    function disable() { halt(); meta.aktif = false; saveMeta(); setStatus('mati'); }

    return {
      status,
      get meta() { return meta; },
      reload() { meta = readMeta(); },
      /** Apakah data di perangkat ini terakhir ditautkan ke akun lain? */
      otherAccount: (uid) => !!meta.uid && meta.uid !== uid,
      link(uid, email) {
        if (meta.uid !== uid) meta = blank();
        meta.uid = uid; meta.email = email || ''; meta.aktif = true; meta.cursor = 0; meta.tautPada = Date.now();
        scan(true);
        connect();
      },
      changed() { if (!meta.aktif) return; scan(); if (ready) push(); },
      connect, halt, disable,
      offline() { halt(); if (meta.aktif) setStatus('offline'); },
      pending: () => Object.keys(meta.rec).filter((k) => meta.rec[k].p).length
    };
  }

  // ---------- Supabase (lewat fetch biasa, tanpa pustaka tambahan) ----------
  const AUTH_KEY = 'motocare.auth.v1';
  const POLL = 30000;
  const cfg = () => window.MC_SUPABASE || {};
  const fail = (code, msg) => Object.assign(new Error(msg || code), { code });
  const readAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (_) { return null; } };
  function writeAuth(j) {
    if (!j) { localStorage.removeItem(AUTH_KEY); return null; }
    const a = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email };
    localStorage.setItem(AUTH_KEY, JSON.stringify(a));
    return a;
  }
  async function call(path, opts, token) {
    const key = cfg().key;
    const headers = Object.assign({ apikey: key, 'Content-Type': 'application/json' }, opts.headers);
    if (token) headers.Authorization = 'Bearer ' + token;
    let res;
    try { res = await fetch(cfg().url.replace(/\/+$/, '') + path, Object.assign({}, opts, { headers })); } catch (_) { throw fail('jaringan'); }
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (_) { /* bukan JSON */ }
    if (!res.ok) throw Object.assign(fail((body && (body.error_code || body.code)) || 'http_' + res.status, body && (body.msg || body.message)), { http: res.status });
    return body;
  }
  // Token diperbarui oleh satu tab saja dalam satu waktu; pembaruan ganda bisa membatalkan sesi.
  const locked = (fn) => navigator.locks ? navigator.locks.request('motopit-auth', fn) : fn();
  let refreshing = null;
  async function session(force) {
    const a = readAuth();
    if (!a) throw fail('login');
    if (!force && a.exp - Date.now() > 60000) return a;
    if (!refreshing) {
      refreshing = locked(async () => {
        const now = readAuth();
        if (!now) throw fail('login');
        if (now.access !== a.access && now.exp - Date.now() > 60000) return now;
        try {
          return writeAuth(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: now.refresh }) }));
        } catch (e) {
          if (e.http === 400 || e.http === 401 || e.http === 403) { writeAuth(null); throw fail('login'); }
          throw e;
        }
      });
      refreshing.then(() => { refreshing = null; }, () => { refreshing = null; });
    }
    return refreshing;
  }
  async function rest(path, opts, uid) {
    let a = await session();
    if (uid && a.uid !== uid) throw fail('login');
    try { return await call(path, opts, a.access); } catch (e) {
      if (e.http !== 401) throw e;
      a = await session(true);
      return call(path, opts, a.access);
    }
  }
  const PAGE = 50;
  const supabaseBackend = {
    listen(uid, since, cb, err) {
      let dead = false, timer = null, running = false;
      let from = new Date(since).toISOString();
      const seen = {};                      // catatan yang sudah diunduh, agar fotonya tidak diunduh berulang
      const poll = async () => {
        if (dead || running) return;
        clearTimeout(timer);
        running = true;
        try {
          if (!document.hidden) {
            const docs = [];
            let at = from, op = 'gte.';
            // Daftar ringkas dulu (tanpa isi); isi hanya diambil bila ada yang baru.
            const list = await rest('/rest/v1/records?select=k,i,s&s=gte.' + encodeURIComponent(from) + '&order=s.asc&limit=500', { method: 'GET' }, uid);
            if (dead) return;
            const first = list.find((r) => seen[r.k + '/' + r.i] !== r.s);
            if (first) at = first.s;
            while (first) {
              const rows = await rest('/rest/v1/records?select=k,i,m,x,d,s&s=' + op + encodeURIComponent(at) + '&order=s.asc&limit=' + PAGE, { method: 'GET' }, uid);
              if (dead) return;
              rows.forEach((r) => { seen[r.k + '/' + r.i] = r.s; docs.push({ k: r.k, i: r.i, m: Number(r.m), x: r.x, d: r.d, s: Date.parse(r.s) }); });
              if (rows.length) at = rows[rows.length - 1].s;
              if (rows.length < PAGE) break;
              op = 'gt.';
            }
            // Mundur sedikit supaya tulisan yang selesai bersamaan dari perangkat lain tetap terbaca.
            const safe = new Date(Math.max(since, Date.parse(at) - 10000)).toISOString();   // saat tanpa catatan baru, batas tidak maju
            if (safe > from) from = safe;
            cb(docs, true);
          }
        } catch (e) { if (!dead) err(e); } finally {
          running = false;
          if (!dead) timer = setTimeout(poll, POLL);
        }
      };
      const wake = () => { if (!document.hidden) poll(); };
      document.addEventListener('visibilitychange', wake);
      poll();
      return () => { dead = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
    },
    async write(uid, items) {
      await rest('/rest/v1/records?on_conflict=uid,k,i', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(items.map((it) => ({ uid, k: it.k, i: it.i, m: it.m, x: it.x, d: it.d })))
      }, uid);
    }
  };
  const cloud = {
    configured: () => !!(cfg().url && cfg().key) && !window.MC_SINGLE_FILE && /^https?:$/.test(location.protocol),
    user: () => readAuth(),
    async signIn(email, password, baru) {
      const j = await call(baru ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!j || !j.access_token) throw fail('email_not_confirmed');
      return writeAuth(j);
    },
    async signOut() {
      const a = readAuth();
      writeAuth(null);
      if (a) await call('/auth/v1/logout?scope=local', { method: 'POST' }, a.access);
    },
    /** Menghapus akun; semua catatannya di server ikut terhapus (on delete cascade). */
    async removeAccount(uid) { await rest('/rest/v1/rpc/hapus_akun', { method: 'POST', body: '{}' }, uid); writeAuth(null); }
  };
  window.MCSync = { createEngine, supabaseBackend, cloud, META_KEY };
})();
