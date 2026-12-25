/* MotoPit — antarmuka: router, halaman, form, dialog, notifikasi. */
(function () {
  'use strict';
  const D = window.MCData;
  const L = window.MCLogic;
  const I = window.MCI18n;
  const tr = I.tr;
  const S = window.MCSuasana;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  let state;
  let loadError = null;
  let installPrompt = null;
  let swReg = null;
  const ui = {
    route: '',
    riwayatView: 'daftar',
    filters: { motor: 'all', jenis: 'all', dari: '', sampai: '', bengkel: 'all', q: '' },
    sf: null,   // form servis
    vf: null,   // form kendaraan
    restoredDraft: false,
    scroll: {}  // posisi gulir terakhir per halaman
  };
  const WIDE = window.matchMedia ? matchMedia('(min-width: 1100px)') : { matches: false };

  // ---------- Ikon (garis sederhana, 24×24) ----------
  const ICONS = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    moto: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 10h5l4.5 6.5"/><path d="M14 10l-2-4h3"/><path d="M9 10 7.5 7H5"/>',
    settings: '<path d="M4 6h9M19 6h1M4 12h3M13 12h7M4 18h11M20 18h0"/><circle cx="16" cy="6" r="2.5"/><circle cx="10" cy="12" r="2.5"/><circle cx="18" cy="18" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    gauge: '<path d="M12 14l4-4"/><path d="M3.3 19a9 9 0 1 1 17.4 0"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    bellOff: '<path d="M8.7 3A6 6 0 0 1 18 8c0 2.6.4 4.5 1 6"/><path d="M17 17H3s3-2 3-9c0-.7.1-1.4.3-2"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/><path d="M2 2l20 20"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 21h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    timeline: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8M11 6h9M11 18h9"/>',
    camera: '<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    // Bagian motor, dipakai di jadwal dan halaman perkenalan
    p_oli_mesin: '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/><path d="M9.3 14.5a2.7 2.7 0 0 0 2.7 2.7"/>',
    p_oli_gardan: '<circle cx="12" cy="12" r="5.5"/><path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M5.6 18.4l2.5-2.5M15.9 8.1l2.5-2.5"/><path d="M12 9.5s1.7 1.7 1.7 2.9a1.7 1.7 0 0 1-3.4 0c0-1.2 1.7-2.9 1.7-2.9z"/>',
    p_filter_udara: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M12 5v14M16.5 5v14"/>',
    p_busi: '<path d="M10 2.5h4v4h-4zM8 6.5h8v4H8zM10 10.5v6h4v-6M12 16.5v2.5M10 21.5h4v-2.5"/>',
    p_rem: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 6h.01M17.2 9h.01M17.2 15h.01M12 18h.01M6.8 15h.01M6.8 9h.01"/>',
    p_ban: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 7.5V12l3.2 3.2M12 12l-4.3 1.4"/>',
    p_aki: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8V5M17 8V5M6.5 14h4M15.5 12v4M13.5 14h4"/>',
    p_pendingin: '<rect x="4" y="4" width="16" height="13" rx="1.5"/><path d="M4 8.3h16M4 12.7h16M9.3 4v13M14.7 4v13M8 17v3.5M16 17v3.5"/>',
    p_throttle: '<circle cx="12" cy="12" r="9"/><path d="M6 17.5 18 6.5"/><circle cx="12" cy="12" r="1.5"/>',
    p_cvt: '<circle cx="6.5" cy="12" r="3.5"/><circle cx="16.5" cy="12" r="5"/><path d="M6.2 8.5 16 7M6.2 15.5 16 17"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
  const LOGO_SRC = 'icon-192.png';
  const LOGO_FULL = 'logo.png';
  const LOGO = '<img class="logo-mark" src="' + LOGO_SRC + '" alt="" width="34" height="34">';

  // ---------- Utilitas tampilan ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const unit = () => state.settings.satuan;
  const unitLabel = () => unit() === 'mi' ? tr('mil') : 'km';
  const dist = (km) => L.fmtNum(L.toDisplay(km, unit())) + ' ' + unitLabel();
  const toKm = (val) => Math.round(L.fromDisplay(Number(val), unit()));
  const demoChip = (x) => x && x.isDemo ? ' <span class="chip-demo">' + tr('Contoh') + '</span>' : '';
  const vehicleById = (id) => state.vehicles.find((v) => v.id === id);
  const activeVehicle = () => vehicleById(state.settings.motorAktif) || state.vehicles[0] || null;
  const vehicleDesc = (v) => [v.merek, v.model, v.tahun].filter(Boolean).join(' ') || D.JENIS_LABEL[v.jenis] || tr('Motor');
  const hasDemo = () => state.vehicles.some((v) => v.isDemo);
  const info = (key) => '<button type="button" class="term-i" data-action="term" data-term="' + key + '" aria-label="' + tr('Apa itu ') + esc(D.GLOSSARY[key].judul) + '?">' + icon('help') + '</button>';
  const term = (key, text) => '<button type="button" class="term" data-action="term" data-term="' + key + '">' + esc(text) + '</button>';
  const statusChip = (st) => { const s = L.STATUS[st]; return '<span class="status ' + s.kelas + '">' + icon(s.ikon) + s.label + '</span>'; };
  const typeOf = (sch) => D.TYPES.find((t) => t.id === sch.typeId) || null;

  function dueText(r) {
    const st = r.statusAsli || r.status;
    if (st === 'perlu') return r.alasan + tr('. Ketuk untuk mengatur.');
    const parts = [];
    if (st === 'lewat') {
      // Hanya sebutkan batas yang memang sudah terlewati.
      if (r.sisaKm != null && r.sisaKm <= 0) parts.push((r.sisaKm === 0 ? tr('Tepat di batas ') : tr('Lewat ') + dist(-r.sisaKm) + tr(' dari batas ')) + dist(r.dueKm));
      if (r.sisaHari != null && r.sisaHari <= 0) parts.push(r.sisaHari === 0 ? tr('Jatuh tempo hari ini') : tr('Lewat sejak ') + L.fmtDate(r.dueDate) + ' (' + L.relDays(r.dueDate) + ')');
      return parts.join(tr(', dan '));
    }
    if (r.sisaKm != null) parts.push(dist(r.sisaKm) + tr(' lagi (di ') + dist(r.dueKm) + ')');
    if (r.sisaHari != null) parts.push(L.fmtDate(r.dueDate) + ' (' + L.relDays(r.dueDate) + ')');
    return parts.join(tr(' atau '));
  }

  function schedulesWithStatus(vehicleId) {
    return state.schedules.filter((s) => D.tampil(s) && (!vehicleId || s.vehicleId === vehicleId)).map((s) => ({ s, r: L.scheduleStatus(state, s) }));
  }
  const PRIORITY = { lewat: 0, segera: 1, perlu: 2, aman: 3, tunda: 4, mati: 5 };
  const byUrgency = (a, b) => (PRIORITY[a.r.status] - PRIORITY[b.r.status]) || (a.r.urut - b.r.urut);
  const attentionCount = () => schedulesWithStatus().filter((x) => x.r.status === 'lewat' || x.r.status === 'segera').length;

  // ---------- Penyimpanan dengan undo ----------
  /** Menjalankan perubahan; mengembalikan snapshot sebelum perubahan (untuk Urungkan), atau null bila gagal. */
  function commit(mutator) {
    const before = JSON.stringify(state);
    try {
      mutator(state);
      L.save(state);
      if (sync) sync.changed();
    } catch (e) {
      state = JSON.parse(before);
      I.set(state.settings.bahasa);
      toast(e.message || tr('Perubahan tidak tersimpan. Coba lagi.'), { type: 'err' });
      return null;
    }
    return before;
  }
  function restore(snapshot, msg) {
    state = JSON.parse(snapshot);
    try { L.save(state); } catch (e) { toast(e.message, { type: 'err' }); return; }
    if (sync) sync.changed();
    render();
    toast(msg || tr('Perubahan dibatalkan.'));
  }

  // ---------- Sinkronisasi antarperangkat (lihat sync.js) ----------
  const cloud = window.MCSync.cloud;
  let sync = null;
  const syncOn = () => !!(sync && sync.meta.aktif);

  function startSync() {
    if (sync || loadError || ui.memoryOnly || !cloud.configured()) return;
    sync = window.MCSync.createEngine({
      storage: localStorage,
      getState: () => state,
      applyRemote,
      shrink: shrinkPhotos,
      onStatus: refreshSyncBox,
      onReset: () => { cloud.signOut().catch(() => {}); toast(tr('Data cloud dihapus dari perangkat lain, jadi sinkronisasi dimatikan. Data di perangkat ini tetap ada.')); }
    }, window.MCSync.supabaseBackend);
    window.addEventListener('online', resumeSync);
    window.addEventListener('offline', () => sync.offline());
    resumeSync();
  }
  function resumeSync() {
    if (!syncOn()) return;
    if (navigator.onLine === false) { sync.offline(); return; }
    const user = cloud.user();
    if (!user || user.uid !== sync.meta.uid) { sync.halt(); sync.status.kode = 'galat'; sync.status.galat = 'login'; refreshSyncBox(); return; }
    sync.connect();
  }
  /** Menerapkan perubahan dari perangkat lain. Formulir yang sedang diisi tidak diganggu. */
  function applyRemote(mutator) {
    const before = JSON.stringify(state);
    try {
      mutator(state);
      if (!vehicleById(state.settings.motorAktif)) state.settings.motorAktif = state.vehicles[0] ? state.vehicles[0].id : null;
      L.save(state);
    } catch (e) { state = JSON.parse(before); return false; }
    // "Urungkan" lama memakai salinan sebelum data baru masuk; tutup agar tidak menghapus data baru.
    $$('#toast-root [data-undo]').forEach((x) => x.remove());
    softRender();
    return true;
  }
  function softRender() {
    const a = document.activeElement;
    const typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'radio' && a.type !== 'checkbox';
    if ($('#view form[data-form]') || $('#sheet-root').innerHTML || typing) renderTopbar(); else render();
  }
  /** Tab lain di browser yang sama mengubah data: muat ulang agar tidak saling menimpa. */
  function reloadFromDisk() {
    if (loadError || ui.memoryOnly) return;
    const r = L.load();
    if (r.error || JSON.stringify(r.state) === JSON.stringify(state)) return;
    state = r.state;
    if (sync) sync.reload();
    softRender();
  }
  async function shrinkPhotos(kind, rec) {
    const small = (src) => new Promise((res) => {
      const img = new Image();
      img.onload = () => { const k = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.55)); };
      img.onerror = () => res(src);
      img.src = src;
    });
    if (Array.isArray(rec.foto)) rec.foto = await Promise.all(rec.foto.map(small));
    else if (rec.foto) rec.foto = await small(rec.foto);
    else return null;
    return rec;
  }

  function openSyncSheet() {
    openSheet(tr('Aktifkan sinkronisasi'), '<h3>' + tr('Yang perlu Anda ketahui') + '</h3><ul style="margin:8px 0 16px;padding-left:20px">' +
      ['Data motor, jadwal, odometer, dan servis (termasuk foto dan nomor polisi bila diisi) akan disimpan di Supabase, layanan database online yang dikelola pembuat MotoPit.',
        'Email Anda dicatat untuk login. Pengguna lain tidak bisa membuka data Anda.',
        'Pengelola MotoPit secara teknis dapat mengakses data di server.',
        'Data di perangkat ini digabung dengan data di akun Anda. Anda bisa keluar atau menghapus data cloud kapan saja.'].map((x) => '<li style="margin:6px 0">' + tr(x) + '</li>').join('') +
      '</ul><form class="form" data-form="sync-auth" novalidate>' +
      '<div class="field"><label for="sy-email">' + tr('Email') + '</label><input type="email" id="sy-email" name="email" autocomplete="username" inputmode="email" value="' + esc(sync.meta.email || '') + '" maxlength="200"></div>' +
      '<div class="field"><label for="sy-pass">' + tr('Kata sandi') + '</label><input type="password" id="sy-pass" name="pass" autocomplete="current-password" maxlength="72"><p class="hint">' + tr('Minimal 8 karakter. Simpan baik-baik: MotoPit belum bisa mengirim email untuk mengganti kata sandi yang lupa.') + '</p></div>' +
      '<div class="btn-row"><button type="submit" class="btn primary" value="masuk">' + tr('Masuk') + '</button><button type="submit" class="btn" value="baru">' + tr('Buat akun baru') + '</button></div></form>');
  }
  async function syncLogin(form, baru) {
    const email = form.email.value.trim(), pass = form.pass.value;
    if (!/^\S+@\S+\.\S+$/.test(email)) { fieldError(form, 'email', tr('Masukkan alamat email yang benar.')); return focusFirstError(form); }
    if (pass.length < 8) { fieldError(form, 'pass', tr('Kata sandi minimal 8 karakter.')); return focusFirstError(form); }
    const btns = $$('button[type="submit"]', form);
    btns.forEach((b) => { b.disabled = true; });
    let user;
    try { user = await cloud.signIn(email, pass, baru); } catch (e) {
      btns.forEach((b) => { b.disabled = false; });
      const msg = {
        invalid_credentials: tr('Email atau kata sandi salah. Belum punya akun? Pilih "Buat akun baru".'),
        user_already_exists: tr('Email ini sudah punya akun. Pilih "Masuk".'),
        email_exists: tr('Email ini sudah punya akun. Pilih "Masuk".'),
        weak_password: tr('Kata sandi terlalu mudah ditebak. Pakai yang lebih panjang atau campur huruf dan angka.'),
        email_address_invalid: tr('Masukkan alamat email yang benar.'),
        email_not_confirmed: tr('Akun ini belum dikonfirmasi lewat email. Hubungi pengelola MotoPit.'),
        over_request_rate_limit: tr('Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.')
      }[e && e.code] || tr('Login gagal. Periksa internet, lalu coba lagi.');
      fieldError(form, /exists|address/.test(e && e.code || '') ? 'email' : 'pass', msg);
      return;
    }
    closeSheet();
    if (sync.otherAccount(user.uid) && state.vehicles.some((v) => !v.isDemo)) {
      const ok = await confirmDialog({ title: tr('Gabungkan ke akun ini?'), body: tr('Data di perangkat ini sebelumnya ditautkan ke akun lain. Jika dilanjutkan, data tersebut juga disalin ke ') + esc(user.email) + '.', confirm: tr('Gabungkan') });
      if (!ok) { sync.disable(); cloud.signOut().catch(() => {}); return; }
    }
    sync.link(user.uid, user.email);
    render();
    toast(tr('Sinkronisasi aktif.'));
  }
  async function syncLogout() {
    sync.disable();
    try { await cloud.signOut(); } catch (_) { /* sesi lokal sudah dimatikan */ }
    refreshSyncBox();
    toast(tr('Anda keluar. Data tetap ada di perangkat ini dan di akun Anda.'));
  }
  async function syncWipe() {
    const ok = await confirmDialog({ title: tr('Hapus data cloud?'), body: tr('Salinan data Anda di server dan akun login MotoPit akan dihapus permanen, dan sinkronisasi berhenti di semua perangkat. Data yang sudah ada di tiap perangkat tidak ikut terhapus.'), confirm: tr('Hapus data cloud'), danger: true });
    if (!ok) return;
    const uid = sync.meta.uid;
    sync.halt();
    try { await cloud.removeAccount(uid); } catch (e) { console.error(e); toast(tr('Data cloud belum terhapus. Periksa internet, lalu coba lagi.'), { type: 'err' }); resumeSync(); return; }
    sync.disable();
    refreshSyncBox();
    toast(tr('Data cloud dihapus. Data di perangkat ini tetap ada.'));
  }

  /** Pasangan motor bernama sama (bukan contoh), biasanya dimasukkan terpisah di dua perangkat. */
  function duplicatePair() {
    const seen = {};
    for (const v of state.vehicles) {
      if (v.isDemo) continue;
      const k = v.nama.trim().toLowerCase();
      if (seen[k]) return String(seen[k].createdAt || '') <= String(v.createdAt || '') ? [seen[k], v] : [v, seen[k]];
      seen[k] = v;
    }
    return null;
  }
  async function mergeDuplicate() {
    if (!duplicatePair()) return;
    const ok = await confirmDialog({ title: tr('Gabungkan motor?'), body: tr('Riwayat servis dan odometer keduanya disatukan. Bila ada jadwal yang sama, pengaturan dari motor yang lebih dulu ditambahkan yang dipakai.'), confirm: tr('Gabungkan motor') });
    const pair = ok && duplicatePair();
    if (!pair) return;
    const [keep, drop] = pair.map((v) => v.id);
    const snap = commit((st) => {
      const a = st.vehicles.find((v) => v.id === keep), b = st.vehicles.find((v) => v.id === drop);
      ['merek', 'model', 'tahun', 'plat', 'tglBeli', 'foto', 'fotoSumber'].forEach((k) => { if (!a[k] && b[k]) a[k] = b[k]; });
      if ((b.odometerAt || '') > (a.odometerAt || '') || (b.odometerAt === a.odometerAt && b.odometer > a.odometer)) { a.odometer = b.odometer; a.odometerAt = b.odometerAt; }
      const map = {};
      st.schedules = st.schedules.filter((s) => {
        if (s.vehicleId !== drop) return true;
        const same = st.schedules.find((x) => x.vehicleId === keep && (s.typeId !== 'custom' ? x.typeId === s.typeId : x.nama === s.nama));
        if (!same) { s.vehicleId = keep; return true; }
        map[s.id] = same.id;
        if ((s.lastDate || '') > (same.lastDate || '')) { same.lastDate = s.lastDate; same.lastKm = s.lastKm; }
        return false;
      });
      st.services.forEach((s) => { if (s.vehicleId !== drop) return; s.vehicleId = keep; s.items.forEach((i) => { if (map[i.scheduleId]) i.scheduleId = map[i.scheduleId]; }); });
      st.odometerLogs.forEach((l) => { if (l.vehicleId === drop) l.vehicleId = keep; });
      st.vehicles = st.vehicles.filter((v) => v.id !== drop);
      if (st.settings.motorAktif === drop) st.settings.motorAktif = keep;
    });
    if (snap) { render(); toast(tr('Motor digabungkan.'), { undo: () => restore(snap) }); }
  }

  // ---------- Panduan sinkronisasi (#/sinkron) ----------
  const LINK_SINKRON = 'https://motopit.github.io/#/sinkron';
  /** Kode QR statis berisi LINK_SINKRON saja; tidak memuat akun atau data. */
  const QR = '8tq16n 4ifu4h 6gsp5p 6h44m5 6h3dct 4itc8x 8tz2pr dm2o 6wzk7s 3rn7w6 6gobkw 82jqqw o828x 2nr1ir 8gdnmk 69g2d1 5skm5o 567d2v 8qen2h 6096ao 58runr otug 8u440s 4j09hv 6gj7cr 6gk2rx 6gtz3y 4jc0jh 8ubb38';
  const qrSvg = () => '<svg class="qr" viewBox="-4 -4 37 37" role="img" aria-label="' + tr('Kode QR untuk membuka motopit.github.io') + '" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h37v37h-37z"/><path fill="#000" d="' +
    QR.split(' ').map((r, y) => parseInt(r, 36).toString(2).padStart(29, '0').split('').map((b, x) => b === '1' ? 'M' + x + ' ' + y + 'h1v1h-1z' : '').join('')).join('') + '"/></svg>';
  async function copyLink() {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'MotoPit', url: LINK_SINKRON }); } catch (_) { /* dibatalkan */ } return; }
    try { await navigator.clipboard.writeText(LINK_SINKRON); toast(tr('Tautan disalin. Kirim ke perangkat kedua Anda.')); }
    catch (_) { toast(tr('Tautan tidak bisa disalin. Buka motopit.github.io di perangkat kedua.'), { type: 'err' }); }
  }
  function pageSync() {
    const head = '<div class="page-head"><div><h1>' + tr('Sinkron antarperangkat') + '</h1><p class="muted">' + tr('Satu akun di semua perangkat. Yang Anda catat di HP ikut muncul di laptop, dan sebaliknya.') + '</p></div></div>';
    if (!sync) return head + '<div class="note">' + icon('info') + '<div>' + tr('Sinkronisasi tidak tersedia di sini. Anda tetap bisa memindahkan data: unduh cadangan di Pengaturan, lalu impor di perangkat lain.') + ' <a href="#/pengaturan">' + tr('Buka Pengaturan') + '</a></div></div>';
    const on = syncOn();
    const li = (judul, isi, beres) => '<li' + (beres ? ' class="beres"' : '') + '><div><h2>' + judul + '</h2>' + isi + '</div></li>';
    const faq = (q, a) => '<details><summary>' + q + icon('down') + '</summary><p>' + a + '</p></details>';
    return head + '<div class="sync-page"><ol class="langkah">' +
      li(tr('Aktifkan di perangkat pertama'), on ? '<p>' + tr('Sudah aktif di perangkat ini dengan akun ') + '<strong>' + esc(sync.meta.email) + '</strong>.</p>'
        : '<p>' + tr('Mulai dari perangkat yang sudah berisi data motor. Isi email dan kata sandi, lalu pilih "Buat akun baru".') + '</p><button type="button" class="btn primary" data-action="sync-start">' + icon('phone') + tr('Aktifkan sinkronisasi') + '</button>', on) +
      li(tr('Buka MotoPit di perangkat kedua'), '<div class="qr-baris">' + qrSvg() + '<div><p>' + tr('Pindai kode ini dengan kamera HP, atau ketik alamat ini di browser:') + '</p><p class="alamat">motopit.github.io</p><button type="button" class="btn small" data-action="copy-link">' + icon('share') + tr('Kirim tautan') + '</button></div></div>') +
      li(tr('Masuk dengan akun yang sama'), '<p>' + tr('Di perangkat kedua, ketuk "Aktifkan sinkronisasi", isi email dan kata sandi yang sama, lalu pilih "Masuk". Jangan membuat akun baru lagi.') + '</p>') +
      li(tr('Selesai, tinggal dipakai'), '<p>' + tr('Motor, warna, jadwal, odometer, dan riwayat servis muncul di kedua perangkat. Perubahan berikutnya menyusul dalam sekitar 30 detik selama MotoPit terbuka dan ada internet.') + '</p>') +
      '</ol><div class="sync-samping">' + (on ? syncBox() : '') + '<section class="section"><h2>' + tr('Kalau ada kendala') + '</h2><div class="lp-faq">' +
      faq(tr('Data belum muncul di perangkat lain'), tr('Pastikan emailnya sama persis di kedua perangkat, lalu ketuk "Sinkronkan sekarang" di keduanya. Data contoh dan isi Pengaturan memang tidak ikut disinkronkan.')) +
      faq(tr('Motor yang sama muncul dua kali'), tr('Ini terjadi bila motornya sempat dimasukkan di kedua perangkat. Samakan namanya, lalu ketuk "Gabungkan motor" di halaman ini.')) +
      faq(tr('Lupa kata sandi'), tr('MotoPit belum bisa mengirim email pengganti. Di perangkat yang masih masuk, ketuk "Hapus data cloud", lalu buat akun lagi dengan email yang sama. Data di perangkat itu tidak ikut terhapus.')) +
      faq(tr('Tidak ingin memakai akun'), tr('Unduh cadangan di Pengaturan, kirim berkasnya ke perangkat lain, lalu impor di sana. Cara ini menyalin sekali, tidak otomatis.')) +
      '</div></section></div></div>';
  }
  /** Ringkasan sinkronisasi di Beranda. */
  function syncStrip() {
    if (!sync) return '';
    const s = sync.status;
    const teks = !syncOn() ? [tr('Buka data yang sama di HP dan laptop'), tr('Masuk dengan satu akun di tiap perangkat. Lihat caranya.')]
      : [s.kode === 'galat' ? tr('Sinkronisasi perlu diperiksa') : s.kode === 'offline' ? tr('Offline, dikirim saat internet kembali') : tr('Tersinkron antarperangkat'), tr('Akun: ') + esc(sync.meta.email)];
    return '<a class="sync-strip" id="sinkron-ringkas" href="#/sinkron"><svg viewBox="0 0 64 40" aria-hidden="true"><rect x="6" y="3" width="38" height="26" rx="3"/><path d="M1 34h44"/><rect x="42" y="12" width="17" height="26" rx="3.5"/></svg><span><strong>' + teks[0] + '</strong><span class="muted small">' + teks[1] + '</span></span>' + icon('chev') + '</a>';
  }

  function syncBox() {
    if (!sync) return '';
    const panduan = parseRoute().parts[0] === 'sinkron' ? '' : '<a class="btn ghost" href="#/sinkron">' + icon('book') + tr('Lihat cara sinkron') + '</a>';
    let h = '<section class="section" id="sinkron"><h2>' + tr('Sinkronisasi antarperangkat') + '</h2><div class="form">';
    if (!syncOn()) {
      return h + '<p class="muted">' + tr('Masuk dengan email yang sama di tiap perangkat, lalu motor, jadwal, dan riwayat servis ikut tersinkron otomatis.') + '</p>' +
        '<button type="button" class="btn primary" data-action="sync-start">' + icon('phone') + tr('Aktifkan sinkronisasi') + '</button>' + panduan + '</div></section>';
    }
    const s = sync.status, at = sync.meta.terakhir;
    const perluLogin = s.galat === 'login';
    const msg = s.kode === 'sinkron' ? tr('Semua perubahan tersinkron') : s.kode === 'mengirim' ? tr('Mengirim perubahan…') : s.kode === 'offline' ? tr('Offline. Perubahan disimpan di perangkat ini dan dikirim saat internet kembali.')
      : s.kode === 'galat' ? (perluLogin ? tr('Sesi login berakhir. Masuk lagi untuk melanjutkan sinkronisasi.') : s.galat === 'simpan' ? tr('Penyimpanan perangkat ini tidak cukup untuk menerima data dari akun Anda.') : tr('Sinkronisasi tertunda. Data tetap aman di perangkat ini dan akan dicoba lagi.')) : tr('Menyambungkan…');
    h += '<div class="note' + (s.kode === 'galat' ? ' warn' : '') + '" role="status">' + icon(s.kode === 'sinkron' ? 'check' : s.kode === 'galat' ? 'alert' : 'clock') + '<div><strong>' + msg + '</strong><br><span class="small">' + tr('Akun: ') + esc(sync.meta.email) +
      (at ? '. ' + tr('Terakhir tersinkron ') + new Date(at).toLocaleString(I.locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '') + '</span></div></div>';
    const dup = duplicatePair();
    if (dup) h += '<div class="note warn">' + icon('moto') + '<div>' + tr('Ada dua motor bernama sama: ') + '<strong>' + esc(dup[0].nama) + '</strong>' + tr('. Bila itu motor yang sama dari dua perangkat, gabungkan riwayatnya.') + '<div class="btn-row"><button type="button" class="btn small" data-action="merge-dup">' + tr('Gabungkan motor') + '</button></div></div></div>';
    return h + '<div class="btn-row">' + (perluLogin ? '<button type="button" class="btn primary" data-action="sync-start">' + tr('Masuk') + '</button>' : '<button type="button" class="btn" data-action="sync-now">' + icon('undo') + tr('Sinkronkan sekarang') + '</button>') +
      '<button type="button" class="btn" data-action="sync-logout">' + tr('Keluar di perangkat ini') + '</button></div>' +
      panduan + (perluLogin ? '' : '<button type="button" class="btn danger" data-action="sync-wipe">' + icon('trash') + tr('Hapus data cloud') + '</button>') + '</div></section>';
  }
  function refreshSyncBox() {
    const strip = $('#sinkron-ringkas');
    if (strip) strip.outerHTML = syncStrip();
    const el = $('#sinkron');
    const h = syncBox();
    if (el && el.dataset.isi !== h) { el.outerHTML = h; const now = $('#sinkron'); if (now) now.dataset.isi = h; }
  }

  // ---------- Toast ----------
  function toast(msg, opts) {
    opts = opts || {};
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    if (opts.undo) el.dataset.undo = '1';
    el.setAttribute('role', opts.type === 'err' ? 'alert' : 'status');
    el.innerHTML = icon(opts.type === 'err' ? 'alert' : 'check') + '<span class="msg">' + esc(msg) + '</span>' +
      (opts.undo ? '<button type="button" data-t="undo">' + tr('Urungkan') + '</button>' : '') +
      '<button type="button" data-t="close" aria-label="' + tr('Tutup pesan') + '">' + icon('x') + '</button>';
    const close = () => { el.remove(); clearTimeout(timer); };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.t === 'undo') opts.undo();
      close();
    });
    while (root.children.length > 1) root.firstChild.remove();
    root.appendChild(el);
    const timer = setTimeout(close, opts.undo ? 8000 : opts.type === 'err' ? 9000 : 4500);
  }

  // ---------- Sheet & konfirmasi ----------
  let sheetReturnFocus = null;
  function openSheet(title, bodyHtml, onMount) {
    closeSheet();
    sheetReturnFocus = document.activeElement;
    const root = $('#sheet-root');
    root.innerHTML = '<div class="scrim" data-sheet-scrim><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">' +
      '<div class="grab"></div><div class="sheet-head"><h2 id="sheet-title">' + esc(title) + '</h2>' +
      '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="' + tr('Tutup') + '">' + icon('x') + '</button></div>' +
      '<div class="sheet-body">' + bodyHtml + '</div></div></div>';
    const sheet = $('.sheet', root);
    const first = $('input, select, textarea, button:not([data-action="close-sheet"])', sheet) || $('button', sheet);
    if (first) first.focus();
    if (onMount) onMount(sheet);
    return sheet;
  }
  function closeSheet() {
    const root = $('#sheet-root');
    if (!root.innerHTML) return;
    root.innerHTML = '';
    if (sheetReturnFocus && document.body.contains(sheetReturnFocus)) sheetReturnFocus.focus();
    sheetReturnFocus = null;
  }
  function confirmDialog(o) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (done) return; done = true; closeSheet(); resolve(v); };
      const sheet = openSheet(o.title,
        '<p>' + o.body + '</p><div class="btn-row" style="margin-top:20px">' +
        '<button type="button" class="btn" data-c="no">' + esc(o.cancel || tr('Batal')) + '</button>' +
        '<button type="button" class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-c="yes">' + esc(o.confirm) + '</button></div>');
      sheet.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) finish(b.dataset.c === 'yes'); });
      const obs = new MutationObserver(() => { if (!document.body.contains(sheet)) { obs.disconnect(); finish(false); } });
      obs.observe($('#sheet-root'), { childList: true });
    });
  }

  // ---------- Error per kolom ----------
  function clearErrors(form) {
    $$('.err-msg', form).forEach((e) => e.remove());
    $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
  }
  function fieldError(form, name, msg) {
    const input = form.querySelector('[name="' + name + '"]');
    const field = input ? input.closest('.field') : form.querySelector('[data-field="' + name + '"]');
    if (input) input.setAttribute('aria-invalid', 'true');
    if (field) {
      const p = document.createElement('p');
      p.className = 'err-msg';
      p.id = 'err-' + name;
      p.innerHTML = icon('alert') + '<span>' + msg + '</span>';
      field.appendChild(p);
      if (input) input.setAttribute('aria-describedby', p.id);
    }
  }
  function focusFirstError(form) {
    const el = form.querySelector('[aria-invalid="true"]') || form.querySelector('.err-msg');
    if (el) { el.focus && el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  // ---------- Router ----------
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '').split('#')[0];
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    const query = {};
    (qs || '').split('&').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); query[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    return { parts, query, key: h };
  }
  const go = (hash) => { if (location.hash === hash) render(); else { ui.maju = true; location.hash = hash; } };

  const MENU_UTAMA = ['jadwal', 'riwayat', 'kendaraan', 'pengaturan'];
  function navSection(parts) {
    const p = parts[0] || '';
    if (p === 'jadwal' || p === 'edukasi') return 'jadwal';
    if (p === 'riwayat' || p === 'servis') return 'riwayat';
    if (p === 'kendaraan') return 'kendaraan';
    if (p === 'pengaturan' || p === 'sinkron') return 'pengaturan';
    return 'beranda';
  }
  /** Halaman perkenalan tampil untuk pengunjung baru, dan di #/tentang untuk siapa pun. */
  const isLanding = (parts) => !loadError && (parts[0] === 'tentang' || (!parts[0] && !state.vehicles.length));
  const landingCtx = () => ({ icon, logo: LOGO, logoFull: LOGO_FULL, sync: !!sync, hasVehicles: state.vehicles.length > 0, fullBtn: quickBtns() + fullBtn(), show3D, gas: (m) => { if (d3.mesin) d3.mesin.gas(m); }, petunjuk: petunjukPutar, warnaStatus: WARNA_STATUS, sorot: (p) => { if (d3.mesin) d3.mesin.sorot(p); }, rayakan: () => { if (motionOK()) celebrate(); } });
  /** Tombol layar penuh; tidak tampil di browser yang tidak mendukungnya. */
  function fullBtn() {
    if (!document.fullscreenEnabled) return '';
    const on = !!document.fullscreenElement, t = on ? tr('Keluar dari layar penuh') : tr('Layar penuh');
    return '<button type="button" class="icon-btn full-btn" data-action="fullscreen" aria-label="' + t + '" title="' + t + '">' + icon(on ? 'shrink' : 'expand') + '</button>';
  }

  function render() {
    applyLang();
    applyTheme();
    const route = parseRoute();
    const changed = route.key !== ui.route;
    ui.route = route.key;
    ui.landing = isLanding(route.parts);
    document.documentElement.dataset.mode = ui.landing ? 'perkenalan' : 'aplikasi';
    renderNav(navSection(route.parts));
    renderTopbar();
    const view = $('#view');
    if (loadError) { view.innerHTML = pageLoadError(); return; }
    const [a, b, c] = route.parts;
    view.classList.toggle('lebar', !a && !ui.landing);
    view.classList.toggle('buka', changed && !!(ui.landing || !a));   // pemandangan terbit hanya saat halaman baru dibuka
    // Form yang ditinggalkan tidak dipertahankan di memori (draf servis/motor baru tetap tersimpan sebagai draf).
    if (a !== 'servis' || !(b === 'baru' || c === 'edit')) ui.sf = null;
    if (a !== 'kendaraan' || !(b === 'baru' || c === 'edit')) ui.vf = null;
    let html;
    try {
      if (ui.landing) html = window.MCLanding.page(landingCtx());
      else if (!a) html = pageHome();
      else if (a === 'jadwal' && b) html = pageScheduleDetail(b);
      else if (a === 'jadwal') html = pageSchedules();
      else if (a === 'edukasi') html = pageEducation(b);
      else if (a === 'riwayat') html = pageHistory();
      else if (a === 'servis' && b === 'baru') html = pageServiceForm(null, route.query);
      else if (a === 'servis' && c === 'edit') html = pageServiceForm(b, route.query);
      else if (a === 'servis' && b) html = pageServiceDetail(b);
      else if (a === 'kendaraan' && b === 'baru') html = pageVehicleNew();
      else if (a === 'kendaraan' && c === 'edit') html = pageVehicleEdit(b);
      else if (a === 'kendaraan') html = pageVehicles();
      else if (a === 'pengaturan') html = pageSettings();
      else if (a === 'sinkron') html = pageSync();
      else html = pageNotFound();
    } catch (e) {
      console.error(e);
      html = '<div class="state-block">' + icon('alert').replace('<svg', '<svg class="big-ico"') +
        '<h2>' + tr('Halaman gagal ditampilkan') + '</h2><p>' + tr('Terjadi kesalahan saat menyiapkan halaman ini. Kembali ke Beranda, lalu coba lagi. Jika terus terjadi, ekspor cadangan di Pengaturan.') + '</p>' +
        '<a class="btn primary" href="#/">' + tr('Ke Beranda') + '</a></div>';
    }
    if (ui.memoryOnly) html = '<div class="note warn no-print" style="margin:8px 0 12px">' + icon('alert') + '<span>' + tr('Penyimpanan browser tidak tersedia di sini, jadi data hanya bertahan sampai halaman ditutup. Buka MotoPit di browser biasa agar data tersimpan.') + '</span></div>' + html;
    view.innerHTML = html;
    // Judul halaman utama membawa ikon menunya.
    if (a && !b && !ui.landing && MENU_UTAMA.includes(a)) { const h = $('.page-head h1', view); if (h) h.insertAdjacentHTML('afterbegin', '<i class="nav-ik hal-ik" aria-hidden="true">' + window.MCMenu.ikon(a) + '</i>'); }
    afterRender(route);
    if (ui.landing) window.MCLanding.mount(landingCtx());
    if (changed) { window.scrollTo(0, ui.backTo || 0); view.focus({ preventScroll: true }); }
    ui.backTo = 0;
    motionAfterRender(route, changed);
  }

  function renderNav(active) {
    const v = state && activeVehicle(), n = { lewat: 0, segera: 0, aman: 0 };
    if (v) schedulesWithStatus(v.id).forEach((x) => { if (x.r.status in n) n[x.r.status]++; });
    window.MCMenu.gambar($('#nav'), {
      bahasa: I.get(), aktif: active, logo: LOGO, icon, sinkron: cloud.configured(), esc, motor: v, warna: catMotor(v),
      lewat: n.lewat, segera: n.segera, aman: n.aman, jumlah: { riwayat: state ? state.services.length : 0, kendaraan: state ? state.vehicles.length : 0 }
    });
  }

  function renderTopbar() {
    const v = state && activeVehicle();
    const n = state ? attentionCount() : 0;
    if (ui.landing) { $('#topbar').innerHTML = window.MCLanding.topbar(landingCtx()); return; }
    $('#topbar').innerHTML = '<div class="brand">' + LOGO + '<span class="brand-txt">Moto<span class="pit">Pit</span></span></div>' +
      (v ? '<span class="top-odo num" aria-hidden="true">' + dist(v.odometer) + '</span>' : '') + '<div class="spacer"></div>' +
      (v ? '<button type="button" class="btn small ghost" data-action="pick-vehicle" aria-label="' + tr('Ganti motor. Motor dipilih: ') + esc(v.nama) + '">' + icon('moto') + '<span>' + esc(v.nama) + '</span>' + icon('down') + '</button>' : '') +
      (v ? '<a class="btn small ghost" href="#/" aria-label="' + (n ? n + tr(' servis perlu perhatian') : tr('Tidak ada servis yang perlu perhatian')) + '">' + icon('bell') + '<span class="num">' + n + '</span></a>' : '') +
      quickBtns() + fullBtn();
  }
  /** Tombol cepat tema dan bahasa di bilah atas. Ikon menunjukkan tema yang akan dipakai bila ditekan. */
  const isDark = () => {
    const t = state ? state.settings.tema : 'sistem';
    return t === 'gelap' || (t === 'sistem' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  };
  const themeLabel = () => isDark() ? tr('Ganti ke mode terang') : tr('Ganti ke mode gelap');
  function quickBtns() {
    const lang = [['id', 'Bahasa Indonesia'], ['en', 'English']].map(([k, t]) => '<label class="lp-lang" title="' + t + '"><input type="radio" name="bahasa-cepat" data-lang-pick aria-label="' + t + '" value="' + k + '"' + (I.get() === k ? ' checked' : '') + '><span lang="' + k + '" aria-hidden="true">' + k.toUpperCase() + '</span></label>').join('');
    return '<button type="button" class="btn small ghost tema-btn" data-action="ganti-tema" aria-label="' + themeLabel() + '" title="' + themeLabel() + '">' + icon(isDark() ? 'sun' : 'moon') + '</button>' +
      '<div class="lp-langs" role="radiogroup" aria-label="' + tr('Bahasa') + '">' + lang + '</div>';
  }
  function toggleTheme() {
    const val = isDark() ? 'terang' : 'gelap';
    if (!commit((st) => { st.settings.tema = val; })) return;
    const r = $('input[data-setting="tema"][value="' + val + '"]');   // halaman Pengaturan yang sedang terbuka ikut berubah
    if (r) r.checked = true;
    crossfade(applyTheme);
  }

  // ---------- Bahasa ----------
  function applyLang() {
    I.set(state ? state.settings.bahasa : 'id');
    document.documentElement.lang = I.get();
    document.title = tr('MotoPit — Catatan Perawatan Motor');
    const skip = $('.skip');
    if (skip) skip.textContent = tr('Lewati ke konten');
    $('#nav').setAttribute('aria-label', tr('Navigasi utama'));
    const up = $('#to-top');
    if (up) up.setAttribute('aria-label', tr('Kembali ke atas'));
  }
  /** Isian formulir yang belum disimpan dibawa melewati penggambaran ulang. */
  function keepInputs() {
    const isi = $$('#view form').flatMap((f) => $$('input[name], textarea[name], select[name]', f)
      .filter((x) => x.type !== 'file' && !x.dataset.bind && (x.type === 'radio' || x.type === 'checkbox' ? x.checked !== x.defaultChecked : x.tagName === 'SELECT' || x.value !== x.defaultValue))
      .map((x) => [f.dataset.form, x.name, x.type, x.value, x.checked]));
    return () => {
      isi.forEach(([form, name, type, value, checked]) => {
        const x = $$('#view form[data-form="' + form + '"] [name="' + name + '"]').find((y) => type !== 'radio' || y.value === value);
        if (!x) return;
        if (type === 'radio' || type === 'checkbox') { if (type === 'checkbox' || checked) x.checked = checked; } else x.value = value;
      });
      if ($('#view input[name="dasar"]')) syncDasar();
    };
  }
  function setLanguage(val) {
    const cepat = !!(document.activeElement && document.activeElement.closest('#topbar')), pulihkan = keepInputs();
    if (commit((st) => { st.settings.bahasa = val; I.set(val); I.localizeState(st, D.TYPE_NAMES); })) {
      ui.filters.jenis = 'all'; ui.filters.bengkel = 'all';
      render();
      pulihkan();
      if (cepat) { const el = $('#topbar [data-lang-pick]:checked'); if (el) el.focus({ preventScroll: true }); }
      toast(tr('Bahasa diubah.'));
    } else applyLang();
  }
  const langChoice = () => '<div class="choices" role="radiogroup" aria-label="' + tr('Bahasa') + '">' + [['id', 'Bahasa Indonesia'], ['en', 'English']].map((o) =>
    '<label class="choice"><input type="radio" name="bahasa" data-lang-pick value="' + o[0] + '"' + (I.get() === o[0] ? ' checked' : '') + '><span lang="' + o[0] + '">' + icon('check') + o[1] + '</span></label>').join('') + '</div>';

  // ---------- Tema ----------
  function applyTheme() {
    const dark = isDark();
    document.documentElement.dataset.theme = dark ? 'gelap' : 'terang';
    document.documentElement.dataset.teks = (state && state.settings.ukuranTeks) || 'normal';
    document.documentElement.dataset.gerak = motionOK() ? 'ya' : 'tidak';
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#141A33' : '#FFF7E8';
    if (d3.mesin) d3.mesin.tema(!dark);
    const btn = $('.tema-btn');
    if (btn) { btn.innerHTML = icon(dark ? 'sun' : 'moon'); btn.title = themeLabel(); btn.setAttribute('aria-label', themeLabel()); }
  }

  // =====================================================================
  // HALAMAN
  // =====================================================================

  function pageLoadError() {
    return '<div class="state-block">' + icon('alert').replace('<svg', '<svg class="big-ico"') +
      '<h1>' + tr('Data tidak bisa dibaca') + '</h1><p>' + tr('Data MotoPit di perangkat ini rusak atau penyimpanan browser diblokir (') + esc(loadError.pesan) + ').</p>' +
      '<div class="btn-row" style="max-width:480px;width:100%">' +
      (loadError.raw ? '<button class="btn" data-action="download-raw">' + icon('download') + tr('Unduh data mentah') + '</button>' : '') +
      '<button class="btn danger" data-action="reset-broken">' + icon('trash') + tr('Mulai dari awal') + '</button></div>' +
      '<p class="small">' + tr('Unduh data mentah dulu bila ingin menyelamatkan catatan Anda. "Mulai dari awal" menghapus data yang rusak.') + '</p></div>';
  }

  function pageNotFound() {
    return '<div class="state-block">' + icon('help').replace('<svg', '<svg class="big-ico"') + '<h1>' + tr('Halaman tidak ditemukan') + '</h1><p>' + tr('Alamat ini tidak ada di MotoPit. Gunakan menu untuk berpindah halaman.') + '</p><a class="btn primary" href="#/">' + tr('Ke Beranda') + '</a></div>';
  }

  // ---------- Beranda ----------
  function odoDigits(km) {
    const n = Math.max(0, Math.round(L.toDisplay(km, unit())));
    const s = String(n).padStart(6, '0');
    const lead = s.length - String(n).length;
    return '<div class="odo" aria-label="Odometer ' + L.fmtNum(n) + ' ' + unitLabel() + '" role="img" data-odo="' + s + '">' +
      s.split('').map((d, i) => '<span class="d' + (i < lead ? ' lead' : '') + '" aria-hidden="true"><span class="win"><span class="reel" style="--n:' + d + '">' + REEL + '</span></span></span>').join('') +
      '<span class="unit" aria-hidden="true">' + unitLabel() + '</span></div>';
  }
  const REEL = '0123456789'.split('').map((x) => '<b>' + x + '</b>').join('');

  // ---------- Panggung motor 3D (lihat motor3d.js) ----------
  const warnaMotor = () => [['#B3163F', tr('Merah anggur')], ['#E0242F', tr('Merah')], ['#F0681C', tr('Oranye')], ['#F2B01E', tr('Kuning')], ['#17915A', tr('Hijau')],
    ['#1F6FE0', tr('Biru')], ['#1E2F78', tr('Biru tua')], ['#F1F2F5', tr('Putih')], ['#98A1B1', tr('Abu-abu')], ['#1B1E26', tr('Hitam')]];
  const catMotor = (v) => /^#[0-9a-f]{6}$/i.test(v && v.warna || '') ? v.warna : '#B3163F';
  /** Bentuk 3D: pilihan pengguna dulu; tanpa pilihan, ditebak dari merek dan model. */
  const SKUTIK_STANDAR = /beat|scoopy|genio|mio|fino|fazzio|filano|vespa|primavera|sprint|spacy/i;
  function bentuk3D(v) {
    if (v.jenis === 'bebek' || v.jenis === 'sport') return v.jenis;
    if (v.bentuk === 'aerox' || v.bentuk === 'matic') return v.bentuk;
    return SKUTIK_STANDAR.test((v.merek || '') + ' ' + (v.model || '')) ? 'matic' : 'aerox';
  }
  const WARNA_STATUS = { lewat: '#FF6B6B', segera: '#FFC93C', aman: '#3DDC97', tunda: '#9FB0F5', perlu: '#9FB0F5' };
  const d3 = { mesin: null, gagal: false, kunci: null };
  /** Memasang motor 3D ke .stage di halaman yang baru digambar. kunci berubah = motor melaju masuk. */
  function show3D(data, kunci) {
    const host = $('.stage');
    if (!host) { if (d3.mesin) d3.mesin.detach(); return; }
    if (!d3.mesin && !d3.gagal) {
      d3.mesin = window.MC3D && window.MC3D.create({ gerak: motionOK, diputar: sudahDiputar, jalan: S.jalan, tata: S.tata, orang: S.adaOrang, mesinBaru: window.MCKnalpot.pilih, labelTetap: () => ui.landing });
      d3.gagal = !d3.mesin;
      if (d3.mesin) d3.mesin.tema(!isDark());
    }
    host.classList.toggle('datar', d3.gagal);
    if (d3.gagal) return;
    const baru = d3.kunci !== kunci;
    const masuk = !baru ? false : d3.kunci && host.dataset.jenis === d3.host ? 'ganti' : true;
    d3.kunci = kunci; d3.host = host.dataset.jenis;
    d3.mesin.attach(host, $('.stage-bike', host), $$('.spot', host).map((el) => ({ el, part: el.dataset.part, big: el.dataset.big === '1' })));
    d3.mesin.set(Object.assign({ sisi: 1, seg: [] }, data), masuk);
  }
  function sudahDiputar() {
    const el = $('.stage-hint');
    if (!el || el.classList.contains('hilang')) return;
    el.classList.add('hilang');
    try { localStorage.setItem('motocare.putar', '1'); } catch (_) { /* petunjuk tampil lagi lain kali */ }
  }
  const petunjukPutar = () => { let sudah = false; try { sudah = !!localStorage.getItem('motocare.putar'); } catch (_) { /* tampilkan saja */ } return sudah ? '' : '<p class="stage-hint" aria-hidden="true">' + tr('Geser motornya untuk memutar') + '</p>'; };
  const KIRI_3D = { aerox: ['cvt', 'oli_gardan', 'filter_udara', 'aki', 'throttle'], matic: ['cvt', 'oli_gardan', 'filter_udara', 'aki', 'throttle'], bebek: ['aki', 'oli_gardan', 'cvt'], sport: ['aki', 'filter_udara', 'oli_gardan'] };
  function homeStageData(v, all) {
    const aktif = all.filter((x) => x.r.status !== 'mati');
    const jenis = bentuk3D(v);
    const penting = aktif.find((x) => x.r.status === 'lewat' || x.r.status === 'segera');
    return {
      jenis, warna: catMotor(v), plat: v.plat || '', laju: window.MCLaju.profil({ jenis: v.jenis, bentuk: jenis, merek: v.merek, model: v.model }),
      seg: aktif.slice(0, 16).map((x) => ({ c: WARNA_STATUS[x.r.status] || '#9FB0F5', p: x.r.status === 'perlu' ? 0 : Math.max(0.04, Math.min(1, x.r.progres || 0)) })),
      sisi: penting && KIRI_3D[jenis].includes(penting.s.typeId) ? -1 : 1
    };
  }
  /** Keterangan singkat untuk label di motor. */
  function shortDue(r) {
    if (r.status === 'perlu') return tr('Belum dijadwalkan');
    if (r.status === 'tunda') return tr('Ditunda');
    const km = r.sisaKm != null && (r.sisaHari == null || r.statusAsli !== 'lewat' || r.sisaKm <= 0) ? r.sisaKm : null;
    const lewat = (n) => tr('Lewat {n}').replace('{n}', n);
    if (km != null) return km < 0 ? lewat(dist(-km)) : km === 0 ? tr('Tepat di batas') : dist(km) + tr(' lagi');
    if (r.sisaHari == null) return '';
    return r.sisaHari < 0 ? lewat(-r.sisaHari + tr(' hari')) : r.sisaHari === 0 ? tr('Hari ini') : r.sisaHari + tr(' hari lagi');
  }
  function spots(all) {
    const aktif = all.filter((x) => x.r.status !== 'mati' && x.s.typeId !== 'custom');
    const mendesak = aktif.filter((x) => x.r.status === 'lewat' || x.r.status === 'segera').length;
    return '<div class="spots">' + aktif.map((x, i) => '<a class="spot ' + L.STATUS[x.r.status].kelas + '" href="#/jadwal/' + x.s.id + '" data-part="' + esc(x.s.typeId) + '" data-big="' + (i < Math.max(2, Math.min(4, mendesak)) ? 1 : 0) + '">' +
      '<i aria-hidden="true"></i><span><b>' + esc(x.s.nama) + '</b><small>' + esc(shortDue(x.r)) + '</small></span></a>').join('') + '</div>';
  }
  /** Pilihan warna: tombol di Beranda, radio di formulir motor. */
  function swatches(now, form) {
    return warnaMotor().map(([hex, nama]) => form
      ? '<label class="cat"><input type="radio" name="warna" data-bind="vf:warna" value="' + hex + '"' + (hex === now ? ' checked' : '') + ' aria-label="' + nama + '"><span style="--c:' + hex + '" title="' + nama + '"></span></label>'
      : '<button type="button" class="cat" data-action="set-warna" data-w="' + hex + '" aria-pressed="' + (hex === now) + '" aria-label="' + nama + '"><span style="--c:' + hex + '" title="' + nama + '"></span></button>').join('');
  }
  function setWarna(hex) {
    const v = activeVehicle();
    if (!v || !warnaMotor().some((w) => w[0] === hex)) return;
    if (!commit((st) => { st.vehicles.find((x) => x.id === v.id).warna = hex; })) return;
    $$('.stage-warna .cat').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === hex)));
    show3D(homeStageData(activeVehicle(), schedulesWithStatus(v.id).sort(byUrgency)), v.id);
  }
  /** Pratinjau 3D di formulir motor mengikuti jenis, warna, dan nomor polisi yang sedang diisi. */
  const show3DForm = () => {
    const f = ui.vf; if (!f || !$('.stage')) return;
    const bentuk = bentuk3D(f), box = $('#bentuk-field');
    if (box) { box.hidden = f.jenis !== 'matic'; const r = box.querySelector('input[value="' + bentuk + '"]'); if (r) r.checked = true; }
    show3D({ jenis: bentuk, warna: catMotor(f), plat: String(f.plat || '').trim().toUpperCase() }, 'isian:' + f.key + bentuk);
  };

  /** Meter setengah lingkaran: berapa jadwal aktif yang masih aman. Bukan penilaian kondisi mesin. */
  function scheduleMeter(all) {
    const aktif = all.filter((x) => x.r.status !== 'perlu' && x.r.status !== 'mati');
    if (!aktif.length) return '';
    const aman = aktif.filter((x) => x.r.statusAsli === 'aman').length;
    const p = aman / aktif.length;
    const text = tr('{a} dari {b} jadwal aman').replace('{a}', aman).replace('{b}', aktif.length);
    return '<a class="meter" href="#/jadwal"><svg viewBox="0 0 120 68" aria-hidden="true">' +
      '<path class="m-late" d="M12 60A48 48 0 0 1 36 18.4"/><path class="m-soon" d="M41 15.9A48 48 0 0 1 79 15.9"/><path class="m-ok" d="M84 18.4A48 48 0 0 1 108 60"/>' +
      '<g class="needle" style="--a:' + Math.round(-84 + 168 * p) + 'deg"><path d="M60 60 60 24"/></g><circle cx="60" cy="60" r="6"/></svg>' +
      '<span><strong>' + text + '</strong><span class="dash-sub">' + tr('Menurut jadwal yang Anda atur, bukan kondisi mesin.') + '</span></span></a>';
  }

  function scheduleRow(x, v) {
    const ada = x.r.status !== 'perlu' && x.r.status !== 'mati', k = L.STATUS[x.r.status].kelas;
    return '<a class="row jadwal" href="#/jadwal/' + x.s.id + '"><span class="cincin ' + k + '" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/>' +
      (ada ? '<circle class="isi" cx="26" cy="26" r="22" pathLength="100" style="--p:' + Math.round(Math.max(4, Math.min(100, (x.r.progres || 0) * 100))) + '"/>' : '') + '</svg>' + icon(ICONS['p_' + x.s.typeId] ? 'p_' + x.s.typeId : 'wrench') + '</span><div class="main">' +
      '<div class="title">' + esc(x.s.nama) + demoChip(x.s) + '</div>' +
      '<div class="meta">' + (v ? esc(v.nama) + ': ' : '') + esc(dueText(x.r)) + '</div>' +
      '</div><div class="end">' + (ada && x.r.status !== 'tunda' ? '<b class="sisa ' + k + '" aria-hidden="true">' + esc(shortDue(x.r)) + '</b>' : '') + statusChip(x.r.status) + '</div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>';
  }

  function pageHome() {
    const v = activeVehicle();
    const all = schedulesWithStatus(v.id).sort(byUrgency);
    const perhatian = all.filter((x) => x.r.status === 'lewat' || x.r.status === 'segera');
    const terdekat = all.filter((x) => x.r.status === 'aman').slice(0, 3);
    const perlu = all.filter((x) => x.r.status === 'perlu');
    const otherAttention = schedulesWithStatus().filter((x) => x.s.vehicleId !== v.id && (x.r.status === 'lewat' || x.r.status === 'segera'));
    const staleDays = v.odometerAt ? L.daysBetween(v.odometerAt, L.todayISO()) : null;
    const stale = staleDays != null && staleDays >= state.settings.odoBasiHari;

    const hitung = (k) => all.filter((x) => x.r.statusAsli === k && x.r.status !== 'mati').length;
    const skala = [['lewat', tr('lewat')], ['segera', tr('segera')], ['aman', tr('aman')]].map(([k, t]) => [L.STATUS[k].kelas, hitung(k), t]).filter((x) => x[1]);

    let h = '<h1 class="sr">' + tr('Beranda') + '</h1><section class="stage" data-jenis="beranda" aria-labelledby="dash-name"><div class="stage-in">';
    h += '<div class="stage-say">' + (v.foto ? '<img class="stage-photo" src="' + esc(v.foto) + '" alt="' + tr('Foto ') + esc(v.nama) + '">' : '') + '<div><h2 class="stage-name" id="dash-name">' + esc(v.nama) + '</h2>' +
      '<p class="dash-sub">' + esc(vehicleDesc(v)) + demoChip(v) + '</p></div></div>' +
      '<div class="stage-bike" role="img" aria-label="' + tr('Ilustrasi 3D ') + esc(v.nama) + '">' + icon('moto').replace('<svg', '<svg class="stage-datar"') + '</div>' +
      '<div class="stage-data">' + odoDigits(v.odometer) +
      '<p class="dash-sub">' + tr('Odometer diperbarui ') + (v.odometerAt ? L.relDays(v.odometerAt) : tr('belum pernah')) + (stale ? tr('. Perbarui agar jadwal berbasis kilometer tetap tepat.') : '') + '</p>' +
      (skala.length ? '<a class="stage-skala" href="#/jadwal" title="' + tr('Menurut jadwal yang Anda atur, bukan kondisi mesin.') + '"><span class="sr">' + tr('Jadwal: ') + '</span>' + skala.map((x) => '<span class="' + x[0] + '"><b>' + x[1] + '</b> ' + x[2] + '</span>').join('') + '</a>' : '') +
      '<div class="btn-row"><a class="btn primary" href="#/servis/baru">' + icon('wrench') + tr('Catat servis') + '</a>' +
      '<button type="button" class="btn" data-action="odometer" data-id="' + v.id + '">' + icon('gauge') + tr('Perbarui odometer') + '</button></div></div>' +
      '<div class="stage-tools"><div class="stage-tabs" role="group" aria-label="' + tr('Pilih motor') + '">' + (state.vehicles.length > 1 ? state.vehicles.map((x) => {
        const n = schedulesWithStatus(x.id).filter((y) => y.r.status === 'lewat' || y.r.status === 'segera').length;
        return '<button type="button" data-action="select-vehicle" data-id="' + x.id + '" aria-pressed="' + (x.id === v.id) + '"><i style="--c:' + catMotor(x) + '" aria-hidden="true"></i>' + esc(x.nama) + (n ? '<b class="num" title="' + n + tr(' perlu perhatian') + '">' + n + '</b>' : '') + '</button>';
      }).join('') : '') + '<a href="#/kendaraan/baru">' + icon('plus') + tr('Tambah motor') + '</a></div>' +
      '<div class="stage-atur"><button type="button" class="stage-btn" data-action="buka-warna" aria-expanded="false" aria-controls="stage-warna"><i style="--c:' + catMotor(v) + '" aria-hidden="true"></i>' + tr('Warna motor') + '</button>' +
      '<button type="button" class="stage-btn ikon" data-action="putar" data-d="-0.8" aria-label="' + tr('Putar ke kiri') + '">' + icon('back') + '</button><button type="button" class="stage-btn ikon" data-action="putar" data-d="0.8" aria-label="' + tr('Putar ke kanan') + '">' + icon('chev') + '</button>' +
      '<div class="stage-warna" id="stage-warna" role="group" aria-label="' + tr('Warna motor') + '" hidden>' + swatches(catMotor(v)) + '</div></div></div>' +
      '</div>' + S.alam() + spots(all) + S.tombol(petunjukPutar()) + '</section><div class="home-isi">';
    if (hasDemo()) {
      h += '<div class="note strip no-print">' + icon('info') + '<span>' + tr('Anda sedang melihat ') + '<strong>' + tr('data contoh') + '</strong>' + tr(' (simulasi), ditandai label ') + '<span class="chip-demo">' + tr('Contoh') + '</span>.</span>' +
        '<button type="button" class="btn small" data-action="clear-demo">' + icon('trash') + tr('Hapus data contoh') + '</button></div>';
    }
    h += '<div class="home-kolom">';

    h += '<section class="section" id="perhatian"><div class="section-head"><h2>' + tr('Perlu perhatian') + '</h2><a class="small" href="#/jadwal">' + tr('Semua jadwal') + '</a></div>';
    if (perhatian.length) h += '<div class="list">' + perhatian.map((x) => scheduleRow(x)).join('') + '</div>';
    else if (all.length) h += '<div class="note">' + icon('check') + '<span>' + tr('Tidak ada servis yang sudah lewat atau segera jatuh tempo untuk ') + esc(v.nama) + '.</span></div>';
    else h += '<div class="note">' + icon('info') + '<div>' + tr('Belum ada jadwal perawatan untuk motor ini.') + '<div class="btn-row"><a class="btn small" href="#/jadwal">' + icon('plus') + tr('Atur jadwal') + '</a></div></div></div>';
    if (otherAttention.length) {
      h += '<p class="small muted" style="margin-top:8px">' + tr('Motor lain: ') + otherAttention.length + tr(' servis perlu perhatian. Pilih namanya di atas untuk berpindah.') + '</p>';
    }
    h += '</section>';

    if (terdekat.length) h += '<section class="section"><h2>' + tr('Jadwal terdekat') + '</h2><div class="list">' + terdekat.map((x) => scheduleRow(x)).join('') + '</div></section>';
    if (perlu.length) h += '<section class="section"><h2>' + tr('Perlu dijadwalkan') + '</h2><p class="muted small" style="margin:-4px 0 10px">' + tr('Isi kapan terakhir diservis agar MotoPit bisa menghitung jadwal berikutnya.') + '</p><div class="list">' + perlu.map((x) => scheduleRow(x)).join('') + '</div></section>';

    h += '</div>' + S.peta(v.odometer, catMotor(v), L.fmtNum) + '<div class="home-kaki">' + syncStrip() + notifSummary() + '</div></div>';
    return h;
  }

  function notifSummary() {
    const s = notifSupport();
    let t;
    if (s === 'unsupported') t = tr('Browser ini tidak mendukung notifikasi perangkat. Pengingat tetap tampil di Beranda setiap kali Anda membuka MotoPit.');
    else if (s === 'denied') t = tr('Notifikasi perangkat diblokir di browser. Pengingat tetap tampil di Beranda.');
    else if (s === 'granted' && state.settings.notifAktif) t = tr('Notifikasi perangkat aktif. Muncul setelah pukul ') + esc(state.settings.notifJam) + tr(' saat MotoPit dibuka.');
    else t = tr('Notifikasi perangkat belum aktif. Pengingat hanya tampil di Beranda.');
    return '<div class="note">' + icon(s === 'granted' && state.settings.notifAktif ? 'bell' : 'bellOff') + '<div>' + t + ' <a href="#/pengaturan#pengingat">' + tr('Atur pengingat') + '</a></div></div>';
  }

  // ---------- Jadwal ----------
  function vehicleSwitcher(currentId) {
    if (state.vehicles.length < 2) return '';
    return '<div class="choices" role="radiogroup" aria-label="' + tr('Motor') + '" style="margin-bottom:14px">' + state.vehicles.map((v) =>
      '<label class="choice"><input type="radio" name="sw-vehicle" data-action-change="select-vehicle" value="' + v.id + '"' + (v.id === currentId ? ' checked' : '') + '><span>' + icon('check') + esc(v.nama) + '</span></label>').join('') + '</div>';
  }

  function pageSchedules() {
    const v = activeVehicle();
    if (!v) return emptyNoVehicle(tr('Jadwal perawatan'));
    const all = schedulesWithStatus(v.id).sort(byUrgency);
    let h = '<div class="page-head"><div><h1>' + tr('Jadwal perawatan') + '</h1><p>' + esc(v.nama) + ': odometer ' + dist(v.odometer) + '</p></div>' +
      '<button type="button" class="btn primary" data-action="add-schedule">' + icon('plus') + tr('Tambah perawatan') + '</button></div>';
    h += vehicleSwitcher(v.id);
    h += '<div class="split"><aside class="side">' + (all.length ? '<div class="dash mini">' + scheduleMeter(all) + '</div>' : '') + '<div class="note">' + icon('book') + '<span>' + tr('Interval di sini adalah pengaturan Anda, bukan aturan untuk semua motor. Sesuaikan dengan buku manual motor atau saran bengkel. ') +
      tr('Istilah: ') + term('interval', 'interval') + ', ' + term('ambang', tr('ambang pengingat')) + '. <a href="#/edukasi">' + tr('Panduan perawatan') + '</a></span></div></aside><div class="split-main">';
    if (!all.length) {
      return h + '<div class="state-block">' + icon('calendar').replace('<svg', '<svg class="big-ico"') + '<h2>' + tr('Belum ada jadwal') + '</h2><p>' + tr('Pilih perawatan yang ingin Anda lacak, misalnya ganti oli mesin atau pemeriksaan rem.') + '</p>' +
        '<button type="button" class="btn primary" data-action="add-schedule">' + icon('plus') + tr('Tambah perawatan') + '</button></div></div></div>';
    }
    const groups = [[tr('Perlu perhatian'), ['lewat', 'segera']], [tr('Perlu dijadwalkan'), ['perlu']], [tr('Aman'), ['aman']], [tr('Ditunda atau dimatikan'), ['tunda', 'mati']]];
    groups.forEach((g) => {
      const items = all.filter((x) => g[1].includes(x.r.status));
      if (items.length) h += '<h2 class="group-label">' + g[0] + ' (' + items.length + ')</h2><div class="list cols">' + items.map((x) => scheduleRow(x)).join('') + '</div>';
    });
    return h + '</div></div>';
  }

  function emptyNoVehicle(title) {
    return '<div class="page-head"><h1>' + title + '</h1></div><div class="state-block">' + icon('moto').replace('<svg', '<svg class="big-ico"') +
      '<h2>' + tr('Belum ada motor') + '</h2><p>' + tr('Tambahkan motor dulu, atau coba MotoPit dengan data contoh.') + '</p><div class="btn-row" style="width:100%;max-width:440px">' +
      '<a class="btn primary" href="#/kendaraan/baru">' + icon('plus') + tr('Tambah motor') + '</a><button class="btn" type="button" data-action="load-demo">' + tr('Mulai dengan contoh') + '</button></div></div>';
  }

  function openAddSchedule() {
    const v = activeVehicle();
    const existing = state.schedules.filter((s) => s.vehicleId === v.id).map((s) => s.typeId);
    const avail = D.TYPES.filter((t) => !existing.includes(t.id));
    const body = '<p class="muted" style="margin-bottom:12px">' + tr('Untuk ') + esc(v.nama) + tr('. Angka interval yang terisi hanya contoh awal; ubah sesuai buku manual.') + '</p>' +
      (avail.length ? '<div class="list">' + avail.map((t) =>
        '<button type="button" class="row" data-action="create-schedule" data-type="' + t.id + '"><div class="main"><div class="title">' + esc(t.nama) + '</div>' +
        '<div class="meta">' + (t.cocok(v) ? tr('Contoh awal: ') + exampleInterval(t) : tr('Biasanya tidak diperlukan untuk motor jenis ini')) + '</div></div>' + icon('plus').replace('<svg', '<svg class="chev"') + '</button>').join('') + '</div>'
        : '<p class="muted">' + tr('Semua jenis bawaan sudah ditambahkan.') + '</p>') +
      '<form data-form="custom-schedule" class="form" style="margin-top:18px" novalidate><div class="field"><label for="cs-nama">' + tr('Atau buat jenis sendiri') + '</label>' +
      '<input type="text" id="cs-nama" name="nama" placeholder="' + tr('Misal: Ganti lampu depan') + '" maxlength="60"></div>' +
      '<button class="btn" type="submit">' + icon('plus') + tr('Tambah jenis ini') + '</button></form>';
    openSheet(tr('Tambah perawatan'), body);
  }
  function exampleInterval(t) {
    const p = [];
    if (t.contohKm) p.push(tr('tiap ') + dist(t.contohKm));
    if (t.contohBulan) p.push(tr('tiap ') + L.nBulan(t.contohBulan));
    return p.join(tr(' atau ')) || tr('atur sendiri');
  }
  function newSchedule(v, typeId, nama, startNow) {
    const t = D.TYPES.find((x) => x.id === typeId);
    return {
      id: L.uid(), vehicleId: v.id, typeId: t ? t.id : 'custom', nama: nama || (t ? t.nama : tr('Perawatan')),
      intervalKm: t ? t.contohKm : null, intervalBulan: t ? t.contohBulan : 6,
      lastKm: startNow ? v.odometer : null, lastDate: startNow ? L.todayISO() : null,
      ingatKm: 300, ingatHari: 7, aktif: true, tundaSampai: null, catatan: '', isDemo: !!v.isDemo
    };
  }

  function pageScheduleDetail(id) {
    const s = state.schedules.find((x) => x.id === id && D.tampil(x));
    if (!s) return '<div class="state-block"><h1>' + tr('Jadwal tidak ditemukan') + '</h1><p>' + tr('Jadwal ini mungkin sudah dihapus.') + '</p><a class="btn primary" href="#/jadwal">' + tr('Ke daftar jadwal') + '</a></div>';
    const v = vehicleById(s.vehicleId);
    const r = L.scheduleStatus(state, s);
    const t = typeOf(s);
    const dasar = s.intervalKm && s.intervalBulan ? 'keduanya' : s.intervalKm ? 'km' : 'waktu';
    const fromService = r.last && r.last.sumber === 'servis' ? state.services.find((x) => x.id === r.last.serviceId) : null;
    const dispNum = (km) => km == null ? '' : Math.round(L.toDisplay(km, unit()));

    let h = '<div class="page-head"><div><a class="btn small ghost" href="#/jadwal" style="margin-left:-10px">' + icon('back') + tr('Jadwal') + '</a>' +
      '<h1 style="margin-top:6px">' + esc(s.nama) + demoChip(s) + '</h1><p>' + esc(v ? v.nama : '') + '</p></div>' + statusChip(r.status) + '</div>';
    h += '<div class="split detail"><div class="side"><div class="note' + (r.status === 'lewat' ? ' err' : r.status === 'segera' ? ' warn' : '') + '">' + icon(L.STATUS[r.status].ikon) + '<span>' +
      (r.status === 'mati' ? tr('Pengingat untuk perawatan ini dimatikan. ') : r.status === 'tunda' ? tr('Pengingat ditunda sampai ') + L.fmtDate(s.tundaSampai) + '. ' : '') +
      esc(dueText(Object.assign({}, r, { status: r.statusAsli }))) + '</span></div>';
    h += '<div class="btn-row no-print"><a class="btn primary" href="#/servis/baru?item=' + s.id + '">' + icon('check') + tr('Tandai selesai') + '</a>' +
      '<button type="button" class="btn" data-action="snooze" data-id="' + s.id + '">' + icon('pause') + (s.tundaSampai && s.tundaSampai > L.todayISO() ? tr('Ubah penundaan') : tr('Tunda')) + '</button></div></div>';

    h += '<form class="form split-main panel" data-form="schedule" data-id="' + s.id + '" novalidate>';
    h += '<div class="field"><label for="f-nama">' + tr('Nama perawatan') + '</label><input type="text" id="f-nama" name="nama" value="' + esc(s.nama) + '" maxlength="60" required></div>';
    h += '<div class="field" data-field="dasar"><div class="lbl">' + tr('Ingatkan berdasarkan ') + info('interval') + '</div><div class="choices" role="radiogroup" aria-label="' + tr('Dasar pengingat') + '">' +
      [['km', tr('Jarak tempuh')], ['waktu', tr('Waktu')], ['keduanya', tr('Keduanya (mana yang lebih dulu)')]].map((o) =>
        '<label class="choice"><input type="radio" name="dasar" value="' + o[0] + '"' + (dasar === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div></div>';
    h += '<div class="grid-2"><div class="field" id="wrap-km"><label for="f-ikm">' + tr('Setiap') + '</label><div class="input-unit"><input type="number" inputmode="numeric" min="1" id="f-ikm" name="intervalKm" value="' + dispNum(s.intervalKm) + '"><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field" id="wrap-bln"><label for="f-ibln">' + tr('Setiap') + '</label><div class="input-unit"><input type="number" inputmode="numeric" min="1" max="120" id="f-ibln" name="intervalBulan" value="' + (s.intervalBulan || '') + '"><span>' + tr('bulan') + '</span></div></div></div>';
    if (t) h += '<p class="small muted" style="margin-top:-6px">' + tr('Contoh awal di MotoPit: ') + exampleInterval(t) + tr('. Ini bukan anjuran pabrikan; ikuti buku manual atau saran bengkel untuk motor Anda.') + '</p>';

    h += '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="lbl" style="font-weight:650;margin-bottom:6px">' + tr('Servis terakhir (isi manual)') + '</legend>' +
      '<div class="grid-2"><div class="field"><label for="f-lkm" class="small">' + tr('Odometer saat itu') + '</label><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="f-lkm" name="lastKm" value="' + dispNum(s.lastKm) + '"><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field"><label for="f-ldate" class="small">' + tr('Tanggal') + '</label><input type="date" id="f-ldate" name="lastDate" max="' + L.todayISO() + '" value="' + (s.lastDate || '') + '"></div></div>' +
      '<p class="hint small muted">' + (fromService ? tr('Catatan servis terbaru dipakai otomatis: ') + L.fmtDate(fromService.date) + tr(' di ') + dist(fromService.odometer) + '. <a href="#/servis/' + fromService.id + '">' + tr('Lihat catatan') + '</a>' : tr('Jika Anda tidak ingat, kosongkan. MotoPit juga memakai catatan servis yang Anda simpan.')) + '</p></fieldset>';

    h += '<div class="field"><div class="lbl">' + tr('Ingatkan lebih awal ') + info('ambang') + '</div><div class="grid-2">' +
      '<div class="input-unit"><input type="number" inputmode="numeric" min="0" name="ingatKm" aria-label="' + tr('Ingatkan sebelum, dalam ') + unitLabel() + '" value="' + dispNum(s.ingatKm) + '"><span>' + unitLabel() + '</span></div>' +
      '<div class="input-unit"><input type="number" inputmode="numeric" min="0" max="90" name="ingatHari" aria-label="' + tr('Ingatkan sebelum, dalam hari') + '" value="' + (s.ingatHari == null ? '' : s.ingatHari) + '"><span>' + tr('hari') + '</span></div></div>' +
      '<p class="hint">' + tr('Status berubah menjadi "Segera" saat sisa jarak atau waktu mencapai angka ini.') + '</p></div>';
    h += '<label class="switch"><span><strong>' + tr('Pengingat aktif') + '</strong><br><span class="small muted">' + tr('Matikan jika Anda tidak ingin diingatkan untuk perawatan ini.') + '</span></span><input type="checkbox" name="aktif"' + (s.aktif ? ' checked' : '') + '></label>';
    h += '<div class="field"><label for="f-cat">' + tr('Catatan dan rekomendasi ') + '<span class="opt">' + tr('(opsional)') + '</span></label><textarea id="f-cat" name="catatan" maxlength="600" placeholder="' + tr('Misal: saran bengkel pakai oli SAE 10W-30') + '">' + esc(s.catatan) + '</textarea></div>';
    h += '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + tr('Simpan perubahan') + '</button></div></form>';

    h += '<div class="side side-2">';
    if (t) h += '<section><details class="disclosure edu"' + (WIDE.matches ? ' open' : '') + '><summary>' + icon('book').replace('<svg', '<svg width="20" height="20" style="margin-right:8px"') + tr('Tentang ') + esc(t.nama.toLowerCase()) + '</summary>' + eduBody(t) + '</details></section>';
    h += '<section><button type="button" class="btn danger block" data-action="delete-schedule" data-id="' + s.id + '">' + icon('trash') + tr('Hapus jadwal ini') + '</button>' +
      '<p class="small muted" style="margin-top:6px">' + tr('Catatan servis yang sudah ada tidak ikut terhapus.') + '</p></section></div></div>';
    return h;
  }

  function eduBody(t) {
    const li = (arr) => '<ul>' + arr.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    return '<div style="padding-bottom:12px"><p>' + esc(t.ringkas) + '</p><h3>' + tr('Yang biasanya diperiksa') + '</h3>' + li(t.diperiksa) +
      '<h3>' + tr('Tanda umum yang perlu diperhatikan') + '</h3>' + li(t.tanda) + '<h3>' + tr('Kapan ke bengkel') + '</h3><p>' + esc(t.bengkel) + '</p>' +
      '<p class="note" style="margin-top:14px">' + icon('info') + '<span>' + tr('Informasi umum, bukan rekomendasi pabrikan dan bukan diagnosis kerusakan. Untuk kepastian, periksakan motor ke mekanik.') + '</span></p></div>';
  }

  function pageEducation(typeId) {
    const t = typeId && D.TYPES.find((x) => x.id === typeId);
    if (t) return '<div class="page-head"><div><a class="btn small ghost" href="#/edukasi" style="margin-left:-10px">' + icon('back') + tr('Panduan') + '</a><h1 style="margin-top:6px">' + esc(t.nama) + '</h1></div></div><div class="edu panel read">' + eduBody(t) + '</div>';
    return '<div class="page-head"><div><a class="btn small ghost" href="#/jadwal" style="margin-left:-10px">' + icon('back') + tr('Jadwal') + '</a><h1 style="margin-top:6px">' + tr('Panduan perawatan') + '</h1>' +
      '<p>' + tr('Penjelasan singkat dan umum. Rekomendasi khusus untuk motor Anda ada di buku manual atau dari bengkel.') + '</p></div></div>' +
      '<div class="list cols">' + D.TYPES.map((x) => '<a class="row" href="#/edukasi/' + x.id + '"><div class="main"><div class="title">' + esc(x.nama) + '</div><div class="meta">' + esc(x.ringkas) + '</div></div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>').join('') + '</div>' +
      '<section class="section"><h2>' + tr('Istilah') + '</h2><div class="list cols">' + Object.keys(D.GLOSSARY).map((k) => '<div class="row" style="cursor:default"><div class="main"><div class="title">' + esc(D.GLOSSARY[k].judul) + '</div><div class="meta">' + esc(D.GLOSSARY[k].isi) + '</div></div></div>').join('') + '</div></section>';
  }

  // ---------- Riwayat ----------
  function filteredServices() {
    const f = ui.filters;
    const q = f.q.trim().toLowerCase();
    return state.services.filter((s) => {
      if (f.motor !== 'all' && s.vehicleId !== f.motor) return false;
      if (f.jenis !== 'all' && !s.items.some((i) => i.nama === f.jenis)) return false;
      if (f.bengkel !== 'all' && (s.bengkel || '') !== f.bengkel) return false;
      if (f.dari && s.date < f.dari) return false;
      if (f.sampai && s.date > f.sampai) return false;
      if (q) {
        const v = vehicleById(s.vehicleId);
        const hay = [s.bengkel, s.suku, s.catatan, v && v.nama, s.items.map((i) => i.nama).join(' ')].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.date.localeCompare(a.date)) || (b.odometer - a.odometer));
  }

  function pageHistory() {
    if (!state.vehicles.length) return emptyNoVehicle(tr('Riwayat servis'));
    const f = ui.filters;
    const jenis = Array.from(new Set(state.services.flatMap((s) => s.items.map((i) => i.nama)))).sort();
    const bengkel = Array.from(new Set(state.services.map((s) => s.bengkel).filter(Boolean))).sort();
    const opt = (val, label, cur) => '<option value="' + esc(val) + '"' + (val === cur ? ' selected' : '') + '>' + esc(label) + '</option>';

    let h = '<div class="print-only"><h1>' + tr('Laporan servis MotoPit') + '</h1><p>' + tr('Dibuat ') + L.fmtDate(L.todayISO()) + tr('. Total hanya mencakup catatan yang tersimpan di MotoPit.') + '</p></div>';
    h += '<div class="page-head no-print"><div><h1>' + tr('Riwayat servis') + '</h1><p>' + state.services.length + tr(' catatan tersimpan') + '</p></div>' +
      '<a class="btn primary" href="#/servis/baru">' + icon('plus') + tr('Catat servis') + '</a></div>';
    if (!state.services.length) {
      return h + '<div class="state-block">' + icon('history').replace('<svg', '<svg class="big-ico"') + '<h2>' + tr('Belum ada catatan servis') + '</h2><p>' + tr('Setiap servis yang Anda catat akan muncul di sini, lengkap dengan biaya dan bengkelnya.') + '</p>' +
        '<a class="btn primary" href="#/servis/baru">' + icon('wrench') + tr('Catat servis') + '</a></div>';
    }
    h += '<div class="split hist"><div class="side no-print"><div class="hist-q"><div class="field"><label class="sr" for="q">' + tr('Cari catatan') + '</label><div class="input-unit"><input type="search" id="q" data-filter="q" placeholder="' + tr('Cari bengkel, suku cadang, atau catatan') + '" value="' + esc(f.q) + '"><span>' + icon('search').replace('<svg', '<svg width="20" height="20"') + '</span></div></div></div>' +
      '<details class="disclosure"' + (filterActive() || ui.filterOpen || WIDE.matches ? ' open' : '') + '><summary>Filter' + (filterActive() ? tr(' (aktif)') : '') + '</summary><div class="filters" style="padding-bottom:14px">' +
      '<div class="field"><label for="f-motor">' + tr('Motor') + '</label><select id="f-motor" data-filter="motor">' + opt('all', tr('Semua motor'), f.motor) + state.vehicles.map((v) => opt(v.id, v.nama + (v.isDemo ? tr(' (contoh)') : ''), f.motor)).join('') + '</select></div>' +
      '<div class="field"><label for="f-jenis">' + tr('Jenis servis') + '</label><select id="f-jenis" data-filter="jenis">' + opt('all', tr('Semua jenis'), f.jenis) + jenis.map((j) => opt(j, j, f.jenis)).join('') + '</select></div>' +
      '<div class="field"><label for="f-dari">' + tr('Dari tanggal') + '</label><input type="date" id="f-dari" data-filter="dari" value="' + f.dari + '"></div>' +
      '<div class="field"><label for="f-sampai">' + tr('Sampai tanggal') + '</label><input type="date" id="f-sampai" data-filter="sampai" value="' + f.sampai + '"></div>' +
      '<div class="field wide"><label for="f-bengkel">' + tr('Bengkel') + '</label><select id="f-bengkel" data-filter="bengkel">' + opt('all', tr('Semua bengkel'), f.bengkel) + bengkel.map((b) => opt(b, b, f.bengkel)).join('') + '</select></div>' +
      '<div class="wide btn-row"><button type="button" class="btn small" data-action="period" data-p="30">' + tr('30 hari terakhir') + '</button><button type="button" class="btn small" data-action="period" data-p="year">' + tr('Tahun ini') + '</button><button type="button" class="btn small" data-action="reset-filter">' + tr('Reset filter') + '</button></div>' +
      '</div></details></div>' +
      '<div class="split-main"><div class="section-head no-print"><div class="seg" role="group" aria-label="' + tr('Tampilan') + '">' +
      '<button type="button" data-action="hview" data-v="daftar" aria-pressed="' + (ui.riwayatView === 'daftar') + '">' + icon('list') + tr('Daftar') + '</button>' +
      '<button type="button" data-action="hview" data-v="linimasa" aria-pressed="' + (ui.riwayatView === 'linimasa') + '">' + icon('timeline') + tr('Linimasa') + '</button></div>' +
      '<div class="btn-row" style="flex:0 1 auto"><button type="button" class="icon-btn" data-action="export-csv" aria-label="' + tr('Ekspor CSV') + '" title="' + tr('Ekspor CSV') + '">' + icon('download') + '</button>' +
      '<button type="button" class="icon-btn" data-action="print" aria-label="' + tr('Cetak atau simpan PDF') + '" title="' + tr('Cetak / simpan PDF') + '">' + icon('printer') + '</button>' +
      '<button type="button" class="icon-btn" data-action="share" aria-label="' + tr('Bagikan ringkasan') + '" title="' + tr('Bagikan ringkasan') + '">' + icon('share') + '</button></div></div>';
    h += '<div id="history-results">' + historyResults() + '</div></div></div>';
    return h;
  }
  const filterActive = () => { const f = ui.filters; return f.motor !== 'all' || f.jenis !== 'all' || f.bengkel !== 'all' || f.dari || f.sampai; };

  function historyResults() {
    const list = filteredServices();
    if (!list.length) {
      return '<div class="state-block">' + icon('search').replace('<svg', '<svg class="big-ico"') + '<h2>' + tr('Tidak ada catatan yang cocok') + '</h2><p>' + tr('Ubah kata pencarian atau filter untuk melihat catatan lain.') + '</p>' +
        '<button type="button" class="btn" data-action="reset-filter">' + tr('Reset filter dan pencarian') + '</button></div>';
    }
    const total = list.reduce((a, s) => a + (Number(s.biaya) || 0), 0);
    const tanpaBiaya = list.filter((s) => !s.biaya).length;
    let h = '<div class="totals" style="margin-top:14px"><div class="total-box"><div class="k">' + tr('Total biaya tercatat') + '</div><div class="v">' + L.fmtRp(total) + '</div></div>' +
      '<div class="total-box"><div class="k">' + tr('Jumlah servis') + '</div><div class="v">' + list.length + '</div></div>' +
      '<div class="total-box"><div class="k">' + tr('Rata-rata per servis') + '</div><div class="v">' + L.fmtRp(total / list.length) + '</div></div></div>';
    h += '<p class="small muted" style="margin-top:8px">' + tr('Total hanya mencakup catatan yang tersimpan di MotoPit') + (tanpaBiaya ? '; ' + tanpaBiaya + tr(' catatan tanpa biaya dihitung Rp0') : '') + '.' + (list.some((s) => s.isDemo) ? tr(' Termasuk data contoh.') : '') + '</p>';

    if (ui.riwayatView === 'daftar') {
      h += '<div class="list section">' + list.map((s) => {
        const v = vehicleById(s.vehicleId);
        return '<a class="row" href="#/servis/' + s.id + '"><div class="main"><div class="title">' + esc(s.items.map((i) => i.nama).join(', ')) + demoChip(s) + '</div>' +
          '<div class="meta">' + L.fmtDate(s.date) + tr(' di ') + dist(s.odometer) + (v ? ', ' + esc(v.nama) : '') + (s.bengkel ? ', ' + esc(s.bengkel) : '') + '</div></div>' +
          '<div class="end num">' + (s.biaya ? L.fmtRp(s.biaya) : '<span class="muted small">' + tr('Tanpa biaya') + '</span>') + '</div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>';
      }).join('') + '</div>';
    } else {
      h += '<div class="timeline section"><i class="tl-isi" aria-hidden="true"></i>';
      let month = '';
      list.forEach((s) => {
        const m = s.date.slice(0, 7);
        if (m !== month) { month = m; h += '<div class="tl-month">' + L.fmtDate(m + '-01', { month: 'long', year: 'numeric' }) + '</div>'; }
        const v = vehicleById(s.vehicleId);
        h += '<div class="tl-item"><a class="tl-card" href="#/servis/' + s.id + '" style="text-decoration:none"><div class="title" style="font-weight:650">' + L.fmtDate(s.date, { day: 'numeric', month: 'long' }) + ': ' + esc(v ? v.nama : '') + demoChip(s) + '</div>' +
          '<div class="tags">' + s.items.map((i) => '<span class="tag">' + esc(i.nama) + '</span>').join('') + '</div>' +
          '<div class="meta muted small" style="margin-top:6px">' + dist(s.odometer) + (s.bengkel ? ', ' + esc(s.bengkel) : '') + (s.biaya ? ', ' + L.fmtRp(s.biaya) : '') + '</div></a></div>';
      });
      h += '</div>';
    }

    // Per motor
    h += '<div class="two">';
    const perMotor = {};
    list.forEach((s) => { perMotor[s.vehicleId] = (perMotor[s.vehicleId] || 0) + (Number(s.biaya) || 0); });
    h += '<section class="section"><h2>' + tr('Biaya per motor') + '</h2><div class="list"><table class="tbl"><thead><tr><th>' + tr('Motor') + '</th><th class="r">' + tr('Servis') + '</th><th class="r">Total</th></tr></thead><tbody>' +
      Object.keys(perMotor).map((id) => { const v = vehicleById(id); return '<tr><td>' + esc(v ? v.nama : tr('Motor terhapus')) + (v && v.isDemo ? ' <span class="chip-demo">' + tr('Contoh') + '</span>' : '') + '</td><td class="r">' + list.filter((s) => s.vehicleId === id).length + '</td><td class="r">' + L.fmtRp(perMotor[id]) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>';

    // Per bulan, termasuk bulan tanpa catatan
    const start = (ui.filters.dari || list[list.length - 1].date).slice(0, 7);
    const end = (ui.filters.sampai || L.todayISO()).slice(0, 7);
    const months = [];
    let cur = start + '-01';
    while (cur.slice(0, 7) <= end && months.length < 120) { months.push(cur.slice(0, 7)); cur = L.addMonths(cur, 1); }
    const shown = months.slice(-24).reverse();
    const kosong = shown.filter((m) => !list.some((s) => s.date.startsWith(m))).length;
    h += '<section class="section"><h2>' + tr('Biaya per bulan') + '</h2>' +
      (kosong ? '<p class="small muted" style="margin-bottom:8px">' + kosong + tr(' bulan belum punya catatan. Bila Anda servis di bulan itu tetapi tidak mencatatnya, totalnya belum lengkap.') + '</p>' : '') +
      '<div class="list"><table class="tbl"><thead><tr><th>' + tr('Bulan') + '</th><th class="r">' + tr('Servis') + '</th><th class="r">Total</th></tr></thead><tbody>' +
      shown.map((m) => {
        const ms = list.filter((s) => s.date.startsWith(m));
        const label = L.fmtDate(m + '-01', { month: 'long', year: 'numeric' });
        if (!ms.length) return '<tr class="empty"><td>' + label + '</td><td class="r">0</td><td class="r">' + tr('Belum ada catatan') + '</td></tr>';
        return '<tr><td>' + label + '</td><td class="r">' + ms.length + '</td><td class="r">' + L.fmtRp(ms.reduce((a, s) => a + (Number(s.biaya) || 0), 0)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (months.length > 24 ? '<p class="small muted" style="margin-top:6px">' + tr('Menampilkan 24 bulan terakhir dari rentang ini.') + '</p>' : '') + '</section></div>';
    return h;
  }

  // ---------- Detail servis ----------
  function pageServiceDetail(id) {
    const s = state.services.find((x) => x.id === id);
    if (!s) return '<div class="state-block"><h1>' + tr('Catatan tidak ditemukan') + '</h1><p>' + tr('Catatan ini mungkin sudah dihapus.') + '</p><a class="btn primary" href="#/riwayat">' + tr('Ke riwayat') + '</a></div>';
    const v = vehicleById(s.vehicleId);
    let h = '<div class="page-head"><div><a class="btn small ghost" href="#/riwayat" style="margin-left:-10px">' + icon('back') + tr('Riwayat') + '</a>' +
      '<h1 style="margin-top:6px">' + tr('Servis ') + L.fmtDate(s.date, { day: 'numeric', month: 'long', year: 'numeric' }) + demoChip(s) + '</h1><p>' + esc(v ? v.nama : tr('Motor terhapus')) + '</p></div></div>';
    h += '<div class="split"><div class="split-main"><div class="panel"><div class="tags" style="margin:0 0 16px">' + s.items.map((i) => '<span class="tag">' + esc(i.nama) + '</span>').join('') + '</div>';
    h += '<dl class="kv"><dt>Odometer</dt><dd class="num">' + dist(s.odometer) + '</dd><dt>' + tr('Bengkel') + '</dt><dd>' + (esc(s.bengkel) || '<span class="muted">' + tr('Tidak dicatat') + '</span>') + '</dd>' +
      '<dt>' + tr('Biaya') + '</dt><dd class="num">' + (s.biaya ? L.fmtRp(s.biaya) : '<span class="muted">' + tr('Tidak dicatat') + '</span>') + '</dd>' +
      '<dt>' + tr('Suku cadang') + '</dt><dd>' + (esc(s.suku) || '<span class="muted">' + tr('Tidak dicatat') + '</span>') + '</dd>' +
      '<dt>' + tr('Catatan') + '</dt><dd style="font-weight:400">' + (esc(s.catatan) || '<span class="muted">' + tr('Tidak ada') + '</span>') + '</dd></dl></div>';
    if (s.foto && s.foto.length) h += '<section class="section"><h2>' + tr('Foto') + '</h2><div class="photos">' + s.foto.map((f, i) => '<a class="photo" href="' + f + '" target="_blank" rel="noopener"><img src="' + f + '" alt="' + tr('Foto ke-') + (i + 1) + tr(' untuk servis ini') + '"></a>').join('') + '</div></section>';

    h += '</div><div class="side">';
    // Jadwal berikutnya yang terkait
    const linked = s.items.filter((i) => i.scheduleId).map((i) => state.schedules.find((x) => x.id === i.scheduleId)).filter((x) => x && D.tampil(x));
    if (linked.length) {
      h += '<section><h2 style="margin-bottom:10px">' + tr('Jadwal berikutnya') + '</h2><div class="list">' + linked.map((sc) => scheduleRow({ s: sc, r: L.scheduleStatus(state, sc) })).join('') + '</div></section>';
    }
    h += '<section class="btn-row no-print"><a class="btn" href="#/servis/' + s.id + '/edit">' + icon('edit') + tr('Ubah catatan') + '</a>' +
      '<button type="button" class="btn danger" data-action="delete-service" data-id="' + s.id + '">' + icon('trash') + tr('Hapus catatan') + '</button></section></div></div>';
    return h;
  }

  // ---------- Form servis ----------
  function initServiceForm(id, query) {
    if (id) {
      const s = state.services.find((x) => x.id === id);
      if (!s) return null;
      return {
        key: 'edit:' + id, id, vehicleId: s.vehicleId,
        items: s.items.filter((i) => i.scheduleId).map((i) => i.scheduleId),
        lainnya: s.items.filter((i) => !i.scheduleId).map((i) => i.nama).join(', '),
        date: s.date, odo: String(Math.round(L.toDisplay(s.odometer, unit()))), bengkel: s.bengkel || '',
        biaya: s.biaya ? String(s.biaya) : '', suku: s.suku || '', catatan: s.catatan || '', foto: (s.foto || []).slice()
      };
    }
    const draft = L.drafts.get('service');
    const pre = query.item && state.schedules.find((x) => x.id === query.item);
    if (draft && vehicleById(draft.vehicleId) && !pre) { ui.restoredDraft = true; return Object.assign(draft, { key: 'new' }); }
    const v = pre ? vehicleById(pre.vehicleId) : activeVehicle();
    return {
      key: 'new' + (pre ? ':' + pre.id : ''), id: null, vehicleId: v.id, items: pre ? [pre.id] : [], lainnya: '',
      date: L.todayISO(), odo: String(Math.round(L.toDisplay(v.odometer, unit()))), bengkel: '', biaya: '', suku: '', catatan: '', foto: []
    };
  }

  function pageServiceForm(id, query) {
    if (!state.vehicles.length) return emptyNoVehicle(tr('Catat servis'));
    const key = id ? 'edit:' + id : 'new' + (query.item ? ':' + query.item : '');
    if (!ui.sf || ui.sf.key !== key) {
      ui.restoredDraft = false;
      ui.sf = initServiceForm(id, query);
    }
    const f = ui.sf;
    if (!f) return '<div class="state-block"><h1>' + tr('Catatan tidak ditemukan') + '</h1><a class="btn primary" href="#/riwayat">' + tr('Ke riwayat') + '</a></div>';
    const v = vehicleById(f.vehicleId) || activeVehicle();
    const schs = state.schedules.filter((s) => s.vehicleId === v.id && D.tampil(s));
    const bengkelList = Array.from(new Set(state.services.map((s) => s.bengkel).filter(Boolean)));

    let h = '<div class="page-head"><div><a class="btn small ghost" href="' + (id ? '#/servis/' + id : '#/') + '" style="margin-left:-10px">' + icon('back') + tr('Kembali') + '</a>' +
      '<h1 style="margin-top:6px">' + (id ? tr('Ubah catatan servis') : tr('Catat servis')) + '</h1></div></div>';
    if (ui.restoredDraft && !id) h += '<div class="note" style="margin-bottom:14px">' + icon('info') + '<div>' + tr('Draf yang belum disimpan sebelumnya dipulihkan.') + '<div class="btn-row"><button type="button" class="btn small" data-action="discard-draft">' + icon('trash') + tr('Buang draf') + '</button></div></div></div>';

    h += '<form class="form" data-form="service" novalidate><div class="form-cols"><div class="form panel">';
    if (state.vehicles.length > 1) {
      h += '<div class="field" data-field="vehicleId"><div class="lbl">' + tr('Motor') + '</div><div class="choices" role="radiogroup" aria-label="' + tr('Motor') + '">' + state.vehicles.map((x) =>
        '<label class="choice"><input type="radio" name="vehicleId" data-bind="sf:vehicleId" data-rerender value="' + x.id + '"' + (x.id === v.id ? ' checked' : '') + '><span>' + icon('check') + esc(x.nama) + (x.isDemo ? tr(' (contoh)') : '') + '</span></label>').join('') + '</div></div>';
    } else {
      h += '<p class="muted">' + tr('Motor: ') + '<strong>' + esc(v.nama) + '</strong></p>';
    }
    h += '<div class="field" data-field="items"><div class="lbl">' + tr('Pekerjaan yang dilakukan') + '</div>';
    if (schs.length) {
      h += '<div class="list checklist cols">' + schs.map((s) => '<label class="check-row"><input type="checkbox" data-toggle="sf:items" value="' + s.id + '"' + (f.items.includes(s.id) ? ' checked' : '') + '><span><span class="t">' + esc(s.nama) + '</span></span></label>').join('') + '</div>';
    } else {
      h += '<p class="hint">' + tr('Motor ini belum punya jadwal perawatan. Tulis pekerjaannya di kolom berikut, atau ') + '<a href="#/jadwal">' + tr('atur jadwal') + '</a>' + tr(' dulu.') + '</p>';
    }
    h += '<label for="sf-lain" class="small" style="margin-top:6px">' + tr('Pekerjaan lain ') + '<span class="opt">' + tr('(opsional, pisahkan dengan koma)') + '</span></label>' +
      '<input type="text" id="sf-lain" name="lainnya" data-bind="sf:lainnya" value="' + esc(f.lainnya) + '" placeholder="' + tr('Misal: ganti lampu rem') + '" maxlength="160"></div></div><div class="form panel">';
    h += '<div class="grid-2"><div class="field"><label for="sf-date">' + tr('Tanggal servis') + '</label><input type="date" id="sf-date" name="date" data-bind="sf:date" max="' + L.todayISO() + '" value="' + f.date + '" required></div>' +
      '<div class="field"><div class="lbl"><label for="sf-odo">' + tr('Odometer saat servis') + '</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="sf-odo" name="odo" data-bind="sf:odo" value="' + esc(f.odo) + '" required><span>' + unitLabel() + '</span></div></div></div>';
    h += '<details class="disclosure plain"' + (WIDE.matches || f.bengkel || f.biaya || f.suku || f.catatan || f.foto.length ? ' open' : '') + '><summary>' + tr('Bengkel, biaya, dan foto (opsional)') + '</summary><div class="form" style="padding-bottom:14px">' +
      '<div class="field"><label for="sf-bengkel">' + tr('Nama bengkel') + '</label><input type="text" id="sf-bengkel" name="bengkel" data-bind="sf:bengkel" list="bengkel-list" value="' + esc(f.bengkel) + '" maxlength="80"><datalist id="bengkel-list">' + bengkelList.map((b) => '<option value="' + esc(b) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label for="sf-biaya">' + tr('Biaya total') + '</label><div class="input-unit"><input type="number" inputmode="numeric" min="0" step="500" id="sf-biaya" name="biaya" data-bind="sf:biaya" value="' + esc(f.biaya) + '" style="padding-left:44px"><span style="left:14px;right:auto">Rp</span></div></div>' +
      '<div class="field"><label for="sf-suku">' + tr('Suku cadang') + '</label><input type="text" id="sf-suku" name="suku" data-bind="sf:suku" value="' + esc(f.suku) + '" maxlength="200" placeholder="' + tr('Misal: oli 0,8 L, kampas rem depan') + '"></div>' +
      '<div class="field"><label for="sf-cat">' + tr('Catatan') + '</label><textarea id="sf-cat" name="catatan" data-bind="sf:catatan" maxlength="800">' + esc(f.catatan) + '</textarea></div>' +
      '<div class="field" data-field="foto"><div class="lbl">' + tr('Foto nota atau komponen') + '</div>' +
      '<div class="photos">' + f.foto.map((p, i) => '<div class="photo"><img src="' + p + '" alt="' + tr('Foto ke-') + (i + 1) + '"><button type="button" data-action="remove-photo" data-i="' + i + '" aria-label="' + tr('Hapus foto ') + (i + 1) + '">' + icon('x') + '</button></div>').join('') + '</div>' +
      (f.foto.length < 4 ? '<label class="btn small" style="align-self:flex-start;margin-top:6px">' + icon('camera') + tr('Tambah foto') + '<input type="file" accept="image/*" multiple data-photo class="sr"></label>' : '') +
      '<p class="hint">' + tr('Maksimal 4 foto. Foto diperkecil dan hanya disimpan di perangkat ini.') + '</p></div></div></details></div></div>';
    h += '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + tr('Simpan servis') + '</button></div></form>';
    return h;
  }

  // ---------- Kendaraan ----------
  function pageVehicles() {
    if (!state.vehicles.length) return emptyNoVehicle(tr('Kendaraan'));
    const act = activeVehicle(), lain = state.vehicles.filter((v) => v.id !== act.id);
    const jadwal = (v) => schedulesWithStatus(v.id).filter((x) => x.r.status !== 'mati');
    const hitung = (v) => { const j = jadwal(v); return ['lewat', 'segera', 'aman'].map((k) => [L.STATUS[k].kelas, j.filter((x) => x.r.status === k).length, tr(k)]).filter((x) => x[1]); };
    const pelat = (v) => v.plat ? '<span class="pelat" aria-label="' + tr('Nomor polisi ') + esc(v.plat) + '">' + esc(v.plat) + '</span>' : '';
    const servis = state.services.filter((s) => s.vehicleId === act.id), akhir = servis.map((s) => s.date).sort().pop();
    const biaya = servis.reduce((a, s) => a + (Number(s.biaya) || 0), 0), skala = hitung(act);
    return '<div class="page-head"><div><h1>' + tr('Kendaraan') + '</h1><p>' + state.vehicles.length + tr(' motor tersimpan') + '</p></div><a class="btn primary" href="#/kendaraan/baru">' + icon('plus') + tr('Tambah motor') + '</a></div>' +
      '<div class="pit-tata' + (!lain.length ? ' satu' : lain.length === 1 ? ' dua' : lain.length > 2 ? ' banyak' : '') + '">' +
      '<section class="stage pit-utama" data-jenis="garasi" style="--c:' + catMotor(act) + '" aria-labelledby="pit-nama"><div class="pit-in">' +
      '<div class="stage-say">' + (act.foto ? '<img class="stage-photo" src="' + esc(act.foto) + '" alt="' + tr('Foto ') + esc(act.nama) + '">' : '') + '<div><h2 class="stage-name" id="pit-nama" tabindex="-1">' + esc(act.nama) + '</h2>' +
      '<p class="dash-sub">' + esc(vehicleDesc(act)) + demoChip(act) + '</p>' + pelat(act) + '</div></div>' +
      '<div class="stage-bike" role="img" aria-label="' + tr('Ilustrasi 3D ') + esc(act.nama) + '">' + icon('moto').replace('<svg', '<svg class="stage-datar"') + petunjukPutar() + '</div>' +
      '<div class="stage-data">' + odoDigits(act.odometer) +
      (skala.length ? '<a class="stage-skala" href="#/jadwal"><span class="sr">' + tr('Jadwal: ') + '</span>' + skala.map((x) => '<span class="' + x[0] + '"><b>' + x[1] + '</b> ' + x[2] + '</span>').join('') + '</a>' : '') +
      '<dl class="pit-fakta"><div><dt>' + tr('Servis tercatat') + '</dt><dd>' + servis.length + '</dd></div>' + (akhir ? '<div><dt>' + tr('Servis terakhir') + '</dt><dd>' + L.fmtDate(akhir) + '</dd></div>' : '') +
      (biaya ? '<div><dt>' + tr('Biaya tercatat') + '</dt><dd>' + L.fmtRp(biaya) + '</dd></div>' : '') + '</dl>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-action="odometer" data-id="' + act.id + '">' + icon('gauge') + tr('Perbarui odometer') + '</button><a class="btn" href="#/kendaraan/' + act.id + '/edit">' + icon('edit') + tr('Ubah data') + '</a></div></div></div></section>' +
      (lain.length ? '<ul class="pit-lain" aria-label="' + tr('Motor lain') + '">' + lain.map((v) => {
        const n = jadwal(v).filter((x) => x.r.status === 'lewat' || x.r.status === 'segera').length;
        return '<li class="pit-box" style="--c:' + catMotor(v) + '"><button type="button" class="pit-pilih" data-action="select-vehicle" data-id="' + v.id + '"><span class="pit-dinding" aria-hidden="true"><canvas class="pit-foto" data-id="' + v.id + '" width="720" height="400"></canvas>' + icon('moto') + '</span>' +
          '<span class="pit-ket"><strong>' + esc(v.nama) + '</strong><span>' + esc(vehicleDesc(v)) + demoChip(v) + '</span><span class="num">' + dist(v.odometer) + '</span>' + (n ? '<span class="pit-awas">' + n + tr(' perlu perhatian') + '</span>' : '') + '</span><span class="sr">' + tr('Pilih motor ini') + '</span></button>' +
          pelat(v) + '<a class="pit-ubah" href="#/kendaraan/' + v.id + '/edit" aria-label="' + tr('Ubah data') + ' ' + esc(v.nama) + '" title="' + tr('Ubah data') + '">' + icon('edit') + '</a></li>';
      }).join('') + '</ul>' : '') + '</div>';
  }
  /** Motor terpilih tampil langsung dalam 3D; motor lain dipotret satu per satu supaya halaman tidak tersendat. */
  function pasangPit() {
    const v = activeVehicle(); if (!v || !$('.pit-utama')) return show3D();
    show3D(homeStageData(v, schedulesWithStatus(v.id).sort(byUrgency)), v.id);
    const antre = $$('.pit-foto');
    const lanjut = () => {
      const k = antre.shift(); if (!k) return;
      if (!k.isConnected) return;
      const x = vehicleById(k.dataset.id);
      if (x && d3.mesin && d3.mesin.potret(k, { jenis: bentuk3D(x), warna: catMotor(x), plat: x.plat || '' }, Math.PI - 0.62)) k.closest('.pit-box').classList.add('siap');
      setTimeout(lanjut, 70);
    };
    setTimeout(lanjut, 60);
  }

  function vehicleFields(f, prefix) {
    const ch = (name, opts) => '<div class="choices" role="radiogroup">' + opts.map((o) => '<label class="choice"><input type="radio" name="' + name + '" data-bind="vf:' + name + '" value="' + o[0] + '"' + (f[name] === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div>';
    return '<div class="form-cols"><div class="form panel"><div class="field"><label for="' + prefix + 'nama">' + tr('Nama panggilan') + '</label><input type="text" id="' + prefix + 'nama" name="nama" data-bind="vf:nama" value="' + esc(f.nama) + '" maxlength="40" placeholder="' + tr('Misal: Motor kerja') + '" required autocomplete="off"><p class="hint">' + tr('Nama yang mudah Anda kenali di MotoPit.') + '</p></div>' +
      '<div class="field" data-field="jenis"><div class="lbl">' + tr('Jenis motor') + '</div>' + ch('jenis', [['matic', tr('Matic')], ['bebek', tr('Bebek')], ['sport', tr('Sport / kopling')]]) + '</div>' +
      '<div class="grid-2"><div class="field"><label for="' + prefix + 'merek">' + tr('Merek ') + '<span class="opt">' + tr('(opsional)') + '</span></label><input type="text" id="' + prefix + 'merek" name="merek" data-bind="vf:merek" value="' + esc(f.merek) + '" maxlength="30"></div>' +
      '<div class="field"><label for="' + prefix + 'model">Model <span class="opt">' + tr('(opsional)') + '</span></label><input type="text" id="' + prefix + 'model" name="model" data-bind="vf:model" value="' + esc(f.model) + '" maxlength="40"></div></div>' +
      '<div id="foto-block">' + photoBlock(f) + '</div></div><div class="form panel">' +
      '<div class="field"><div class="stage mini" data-jenis="isian"><div class="stage-bike" role="img" aria-label="' + tr('Pratinjau 3D motor') + '">' + icon('moto').replace('<svg', '<svg class="stage-datar"') + '</div></div><div class="field" id="bentuk-field"' + (f.jenis !== 'matic' ? ' hidden' : '') + ' style="margin-bottom:14px"><div class="lbl">' + tr('Bentuk 3D') + '</div><div class="choices" role="radiogroup" aria-label="' + tr('Bentuk 3D') + '">' +
        [['aerox', tr('Skutik sport')], ['matic', tr('Skutik standar')]].map((o) => '<label class="choice"><input type="radio" name="bentuk" data-bind="vf:bentuk" value="' + o[0] + '"' + (bentuk3D(f) === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div></div><div class="lbl">' + tr('Warna motor') + '</div><div class="cats" role="radiogroup" aria-label="' + tr('Warna motor') + '">' + swatches(catMotor(f), true) + '</div><p class="hint">' + tr('Gambar 3D adalah ilustrasi menurut jenis dan warna, bukan tiruan persis model Anda.') + '</p></div>' +
      '<div class="grid-2"><div class="field"><label for="' + prefix + 'tahun">' + tr('Tahun ') + '<span class="opt">' + tr('(opsional)') + '</span></label><input type="number" inputmode="numeric" id="' + prefix + 'tahun" name="tahun" data-bind="vf:tahun" min="1950" max="' + (new Date().getFullYear() + 1) + '" value="' + esc(f.tahun) + '"></div>' +
      '<div class="field"><label for="' + prefix + 'tgl">' + tr('Tanggal beli ') + '<span class="opt">' + tr('(opsional)') + '</span></label><input type="date" id="' + prefix + 'tgl" name="tglBeli" data-bind="vf:tglBeli" max="' + L.todayISO() + '" value="' + esc(f.tglBeli) + '"></div></div>' +
      '<div class="field"><label for="' + prefix + 'plat">' + tr('Nomor polisi ') + '<span class="opt">' + tr('(opsional)') + '</span></label><input type="text" id="' + prefix + 'plat" name="plat" data-bind="vf:plat" value="' + esc(f.plat) + '" maxlength="14" autocomplete="off" style="text-transform:uppercase"><p class="hint">' + (syncOn() ? tr('Ikut tersalin ke akun sinkronisasi Anda.') : tr('Hanya disimpan di perangkat ini.')) + '</p></div>' +
      '<div class="field"><div class="lbl">' + tr('Memakai radiator? ') + info('radiator') + '</div>' + ch('radiator', [['ya', tr('Ya')], ['tidak', tr('Tidak')], ['tidaktahu', tr('Tidak tahu')]]) + '</div></div></div>';
  }

  function blankVehicleForm() {
    return { key: 'new', id: null, step: 1, nama: '', jenis: 'matic', merek: '', model: '', tahun: '', tglBeli: '', plat: '', warna: '#B3163F', bentuk: '', radiator: 'tidaktahu', odo: '', types: null, mulai: 'sekarang', foto: '', fotoSumber: null };
  }

  function pageVehicleNew() {
    if (!ui.vf || ui.vf.key !== 'new') {
      const d = L.drafts.get('vehicle');
      ui.restoredDraft = !!d;
      ui.vf = d ? Object.assign(blankVehicleForm(), d) : blankVehicleForm();
      ui.photo = { status: 'idle' };
    }
    const f = ui.vf;
    const titles = [tr('Data motor'), tr('Odometer saat ini'), tr('Perawatan yang dilacak')];
    let h = '<div class="page-head"><div><h1>' + tr('Tambah motor') + '</h1><p class="step-label">' + tr('Langkah ') + f.step + tr(' dari 3: ') + titles[f.step - 1] + '</p></div></div>' +
      '<div class="steps" aria-hidden="true">' + [1, 2, 3].map((n) => '<i class="' + (n <= f.step ? 'on' : '') + '"></i>').join('') + '</div>';
    if (ui.restoredDraft) h += '<div class="note" style="margin-bottom:14px">' + icon('info') + '<div>' + tr('Isian sebelumnya dipulihkan dari draf.') + '<div class="btn-row"><button type="button" class="btn small" data-action="discard-vdraft">' + icon('trash') + tr('Mulai ulang') + '</button></div></div></div>';
    h += '<form class="form" data-form="vehicle-step" novalidate>';
    if (f.step === 1) h += vehicleFields(f, 'vf-');
    if (f.step === 2) {
      h += '<div class="field input-big panel read"><div class="lbl"><label for="vf-odo">' + tr('Angka odometer sekarang') + '</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="vf-odo" name="odo" data-bind="vf:odo" value="' + esc(f.odo) + '" required><span>' + unitLabel() + '</span></div>' +
        '<p class="hint">' + tr('Lihat angka total jarak di panel speedometer (bukan trip meter). Anda bisa memperbaikinya nanti.') + '</p></div>';
    }
    if (f.step === 3) {
      const tmp = { jenis: f.jenis, radiator: f.radiator };
      const typesFor = f.jenis + '/' + f.radiator;
      if (!f.types || f.typesFor !== typesFor) { f.types = D.TYPES.filter((t) => t.cocok(tmp)).map((t) => t.id); f.typesFor = typesFor; }
      h += '<div class="note">' + icon('book') + '<span>' + tr('Angka di bawah hanya contoh awal, bukan anjuran untuk semua motor. Setelah ini Anda bisa mengubah setiap interval sesuai buku manual.') + '</span></div>';
      h += '<div class="field" data-field="types"><div class="list checklist cols tiga">' + D.TYPES.map((t) =>
        '<label class="check-row"><input type="checkbox" data-toggle="vf:types" value="' + t.id + '"' + (f.types.includes(t.id) ? ' checked' : '') + '><span><span class="t">' + esc(t.nama) + '</span><br><span class="s">' + tr('Contoh awal: ') + exampleInterval(t) + (t.cocok(tmp) ? '' : tr('. Biasanya tidak diperlukan untuk motor ini')) + '</span></span></label>').join('') + '</div></div>';
      h += '<div class="field"><div class="lbl">' + tr('Kapan terakhir diservis?') + '</div><div class="choices" role="radiogroup">' +
        '<label class="choice"><input type="radio" name="mulai" data-bind="vf:mulai" value="sekarang"' + (f.mulai === 'sekarang' ? ' checked' : '') + '><span>' + icon('check') + tr('Mulai hitung dari hari ini') + '</span></label>' +
        '<label class="choice"><input type="radio" name="mulai" data-bind="vf:mulai" value="nanti"' + (f.mulai === 'nanti' ? ' checked' : '') + '><span>' + icon('check') + tr('Saya isi per perawatan nanti') + '</span></label></div>' +
        '<p class="hint">' + tr('"Mulai hitung dari hari ini" memakai odometer dan tanggal hari ini sebagai servis terakhir. Pilih ini jika motor baru diservis atau Anda tidak ingat.') + '</p></div>';
    }
    h += '<div class="sticky-actions btn-row">' + (f.step > 1 ? '<button type="button" class="btn" data-action="vstep-back">' + icon('back') + tr('Kembali') + '</button>' : '<a class="btn" href="#/kendaraan" data-action="cancel-vehicle">' + tr('Batal') + '</a>') +
      '<button type="submit" class="btn primary">' + (f.step < 3 ? tr('Lanjut') : icon('check') + tr('Simpan motor')) + '</button></div></form>';
    return h;
  }

  function pageVehicleEdit(id) {
    const v = vehicleById(id);
    if (!v) return '<div class="state-block"><h1>' + tr('Motor tidak ditemukan') + '</h1><a class="btn primary" href="#/kendaraan">' + tr('Ke daftar kendaraan') + '</a></div>';
    if (!ui.vf || ui.vf.key !== 'edit:' + id) {
      ui.vf = { key: 'edit:' + id, id, nama: v.nama, jenis: v.jenis, merek: v.merek || '', model: v.model || '', tahun: v.tahun || '', tglBeli: v.tglBeli || '', plat: v.plat || '', warna: catMotor(v), bentuk: v.bentuk || '', radiator: v.radiator || 'tidaktahu', foto: v.foto || '', fotoSumber: v.fotoSumber || null };
      ui.photo = { status: 'idle' };
    }
    return '<div class="page-head"><div><a class="btn small ghost" href="#/kendaraan" style="margin-left:-10px">' + icon('back') + tr('Kendaraan') + '</a><h1 style="margin-top:6px">' + tr('Ubah ') + esc(v.nama) + demoChip(v) + '</h1></div></div>' +
      '<form class="form" data-form="vehicle-edit" data-id="' + id + '" novalidate>' + vehicleFields(ui.vf, 've-') +
      '<div class="field"><div class="lbl">Odometer</div><p>' + dist(v.odometer) + ' <button type="button" class="btn small" data-action="odometer" data-id="' + id + '">' + icon('gauge') + tr('Perbarui atau koreksi') + '</button></p></div>' +
      '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + tr('Simpan perubahan') + '</button></div></form>' +
      '<section class="section"><button type="button" class="btn danger block" data-action="delete-vehicle" data-id="' + id + '">' + icon('trash') + tr('Hapus motor ini') + '</button>' +
      '<p class="small muted" style="margin-top:6px">' + tr('Jadwal, riwayat servis, dan catatan odometer motor ini ikut terhapus.') + '</p></section>';
  }

  // ---------- Pengaturan ----------
  function notifSupport() {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission; // 'default' | 'granted' | 'denied'
  }
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  function pageSettings() {
    const st = state.settings;
    const ch = (name, cur, opts) => '<div class="choices" role="radiogroup">' + opts.map((o) => '<label class="choice"><input type="radio" name="' + name + '" data-setting="' + name + '" value="' + o[0] + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div>';
    let h = '<div class="page-head"><h1>' + tr('Pengaturan') + '</h1></div><div class="set-cols"><div>';
    h += '<section class="section"><h2>' + tr('Tampilan') + '</h2><div class="form"><div class="field"><div class="lbl">' + tr('Bahasa') + '</div>' + langChoice() + '<p class="hint">' + tr('Nama perawatan bawaan ikut diterjemahkan. Catatan yang Anda tulis sendiri tidak diubah.') + '</p></div><div class="field"><div class="lbl">' + tr('Tema') + '</div>' + ch('tema', st.tema, [['sistem', tr('Ikuti perangkat')], ['terang', tr('Terang')], ['gelap', tr('Gelap')]]) + '</div>' +
      '<div class="field"><div class="lbl">' + tr('Ukuran teks') + '</div>' + ch('ukuranTeks', st.ukuranTeks || 'normal', [['normal', 'Normal'], ['besar', tr('Besar')], ['sangat-besar', tr('Sangat besar')]]) + '<p class="hint">' + tr('Memperbesar semua teks dan tombol di MotoPit.') + '</p></div>' +
      '<div class="field"><div class="lbl">' + tr('Satuan jarak') + '</div>' + ch('satuan', st.satuan, [['km', tr('Kilometer (km)')], ['mi', tr('Mil (mi)')]]) + '<p class="hint">' + tr('Data tetap disimpan dalam kilometer dan dikonversi saat ditampilkan.') + '</p></div>' +
      '<label class="switch"><span><strong>' + tr('Efek gerak') + '</strong><br><span class="small muted">' + tr('Animasi saat menggulir, angka odometer berputar, dan perayaan setelah servis. Mengikuti pengaturan "kurangi gerakan" di perangkat Anda.') + '</span></span><input type="checkbox" data-setting-bool="animasi"' + (st.animasi ? ' checked' : '') + '></label></div></section>';

    h += syncBox() + '</div><div>';

    // Pengingat
    const s = notifSupport();
    h += '<section class="section" id="pengingat"><h2>' + tr('Pengingat') + '</h2><div class="form">';
    h += '<div class="note">' + icon('info') + '<span>' + tr('Pengingat dalam aplikasi selalu tampil di Beranda. Notifikasi perangkat hanya muncul ketika MotoPit dibuka atau masih berjalan, karena versi ini tidak memakai server pengirim notifikasi.') + '</span></div>';
    if (s === 'unsupported') {
      h += '<div class="note warn">' + icon('bellOff') + '<span>' + tr('Browser ini tidak mendukung notifikasi perangkat.') + (isIOS() && !isStandalone() ? tr(' Di iPhone/iPad (iOS 16.4 ke atas), pasang MotoPit ke Layar Utama dulu, lalu buka dari ikon tersebut.') : '') + '</span></div>';
    } else if (s === 'denied') {
      h += '<div class="note warn">' + icon('bellOff') + '<span>' + tr('Notifikasi diblokir untuk situs ini. Untuk mengizinkan, buka pengaturan situs di browser (ikon gembok di bilah alamat), ubah Notifikasi menjadi Izinkan, lalu muat ulang MotoPit.') + '</span></div>';
    } else if (s === 'default') {
      h += '<div class="note">' + icon('bell') + '<div>' + tr('Notifikasi perangkat belum diizinkan.') + '<div class="btn-row"><button type="button" class="btn small primary" data-action="ask-notif">' + icon('bell') + tr('Izinkan notifikasi') + '</button></div></div></div>';
    } else {
      h += '<label class="switch"><span><strong>' + tr('Notifikasi perangkat') + '</strong><br><span class="small muted">' + tr('Diizinkan oleh browser') + '</span></span><input type="checkbox" data-setting-bool="notifAktif"' + (st.notifAktif ? ' checked' : '') + '></label>' +
        '<div class="grid-2"><div class="field"><label for="s-jam">' + tr('Kirim setelah pukul') + '</label><input type="time" id="s-jam" data-setting="notifJam" value="' + esc(st.notifJam) + '"></div>' +
        '<div class="field"><div class="lbl">&nbsp;</div><button type="button" class="btn" data-action="test-notif">' + icon('bell') + tr('Kirim notifikasi uji') + '</button></div></div>';
    }
    h += '<div class="field"><label for="s-odo">' + tr('Ingatkan perbarui odometer jika tidak diperbarui selama') + '</label><select id="s-odo" data-setting="odoBasiHari">' +
      [7, 14, 30, 60].map((n) => '<option value="' + n + '"' + (st.odoBasiHari === n ? ' selected' : '') + '>' + n + tr(' hari') + '</option>').join('') + '</select></div>';
    const v = activeVehicle();
    if (v) {
      const schs = state.schedules.filter((x) => x.vehicleId === v.id && D.tampil(x));
      if (schs.length) h += '<details class="disclosure"><summary>' + tr('Nyalakan atau matikan pengingat per jenis (') + esc(v.nama) + ')</summary><div style="padding-bottom:8px">' +
        schs.map((x) => '<label class="switch"><span>' + esc(x.nama) + '</span><input type="checkbox" data-action-change="toggle-schedule" value="' + x.id + '"' + (x.aktif ? ' checked' : '') + '></label>').join('') + '</div></details>';
    }
    h += '</div></section>';

    // Pasang
    h += '<section class="section"><h2>' + tr('Pasang di perangkat') + '</h2>';
    if (isStandalone()) h += '<div class="note">' + icon('check') + '<span>' + tr('MotoPit sudah terpasang dan berjalan sebagai aplikasi.') + '</span></div>';
    else if (installPrompt) h += '<button type="button" class="btn primary" data-action="install">' + icon('phone') + tr('Pasang MotoPit') + '</button>';
    else h += '<div class="note">' + icon('phone') + '<span>' + tr('Android (Chrome): ketuk menu titik tiga, lalu "Tambahkan ke layar utama" atau "Instal aplikasi". iPhone (Safari): ketuk tombol Bagikan, lalu "Tambah ke Layar Utama".') + '</span></div>';
    h += '</section>';

    // Akun & privasi
    h += '<section class="section"><h2>' + tr('Akun dan privasi') + '</h2><div class="form">' +
      '<div class="note">' + icon('shield') + '<div>' + (syncOn() ? '<strong>' + tr('Data disimpan di perangkat ini dan disinkronkan ke akun Anda.') + '</strong>' + tr(' Salinannya ada di Supabase dan hanya bisa dibuka lewat akun Anda atau oleh pengelola MotoPit.') : sync ? '<strong>' + tr('Mode lokal, tanpa akun.') + '</strong>' + tr(' Semua data disimpan hanya di browser perangkat ini dan tidak dikirim ke server, kecuali Anda mengaktifkan sinkronisasi.') : '<strong>' + tr('Mode lokal, tanpa akun.') + '</strong>' + tr(' Semua data disimpan hanya di browser perangkat ini dan tidak dikirim ke server atau pihak lain. Sinkronisasi antarperangkat belum tersedia di versi ini; untuk pindah perangkat, gunakan Ekspor dan Impor cadangan.')) + '</div></div>' +
      '<details class="disclosure"><summary>' + tr('Data apa saja yang disimpan?') + '</summary><ul style="margin:0 0 14px;padding-left:20px">' +
      '<li>' + tr('Data motor: nama panggilan, merek, model, tahun, jenis, tanggal beli, dan nomor polisi (opsional).') + '</li><li>' + tr('Riwayat odometer beserta tanggalnya.') + '</li>' +
      '<li>' + tr('Jadwal perawatan dan pengaturan pengingat.') + '</li><li>' + tr('Catatan servis: tanggal, pekerjaan, bengkel, biaya, suku cadang, catatan, dan foto (opsional).') + '</li>' +
      '<li>' + tr('Pengaturan tampilan dan pengingat.') + '</li><li>' + tr('Foto motor (opsional): foto Anda sendiri, atau foto dari Wikipedia yang dicari otomatis. Untuk pencarian itu, hanya merek dan model yang dikirim ke Wikipedia.') + '</li></ul><p class="small muted" style="margin-bottom:14px">' + tr('Menghapus data situs di pengaturan browser juga menghapus data MotoPit. Ekspor cadangan secara berkala.') + '</p></details>' +
      '<label class="switch"><span><strong>' + tr('Cari foto motor otomatis') + '</strong><br><span class="small muted">' + tr('Saat merek dan model diisi, foto dicari di Wikipedia. Hanya merek dan model yang dikirim.') + '</span></span><input type="checkbox" data-setting-bool="fotoOtomatis"' + (st.fotoOtomatis ? ' checked' : '') + '></label>' +
      '<div class="btn-row"><button type="button" class="btn" data-action="export-json">' + icon('download') + tr('Ekspor cadangan (JSON)') + '</button>' +
      '<label class="btn">' + icon('upload') + tr('Impor cadangan') + '<input type="file" accept="application/json,.json" data-import class="sr"></label>' +
      '<button type="button" class="btn" data-action="export-csv-all">' + icon('download') + tr('Ekspor riwayat (CSV)') + '</button></div>' +
      (hasDemo() ? '<button type="button" class="btn" data-action="clear-demo">' + icon('trash') + tr('Hapus data contoh') + '</button>' : '<button type="button" class="btn" data-action="load-demo">' + icon('book') + tr('Tambahkan data contoh') + '</button>') +
      '<button type="button" class="btn danger" data-action="wipe">' + icon('trash') + tr('Hapus semua data') + '</button></div></section>';

    h += '<section class="section"><h2>' + tr('Tentang') + '</h2><p class="muted">' + tr('MotoPit 2.4. Aplikasi pencatat; bukan pengganti buku manual, rekomendasi pabrikan, atau pemeriksaan mekanik. MotoPit tidak terhubung ke motor dan tidak membaca odometer secara otomatis.') + '</p><p class="muted">' + tr('Kecepatan pada tombol "Tarik gas" mengikuti angka spidometer hasil uji media otomotif untuk motor yang dikenali. Motor lain memakai perkiraan menurut jenis dan kapasitas mesin. Akselerasinya dipercepat dua kali. Suara mesinnya dibuat aplikasi dari cara kerja tiap tipe mesin, bukan rekaman.') + '</p>' +
      '<p style="margin-top:10px"><a href="#/edukasi">' + tr('Panduan perawatan dan istilah') + '</a><br><a href="#/tentang">' + tr('Lihat halaman perkenalan') + '</a></p></section></div></div>';
    return h;
  }

  // =====================================================================
  // SETELAH RENDER & EVENT
  // =====================================================================
  function afterRender(route) {
    if (route.parts[0] === 'kendaraan' && ui.vf && $('#foto-block') && !ui.vf.foto && ui.photo && ui.photo.status === 'idle') schedulePhotoSearch();
    if (route.parts[0] === 'jadwal' && route.parts[1]) syncDasar();
    const sel = $('.stage-tabs [aria-pressed="true"]');
    if (sel) sel.parentElement.scrollLeft = Math.max(0, sel.offsetLeft - sel.parentElement.offsetLeft - 8);
    if (!route.parts[0] && !ui.landing) { const v = activeVehicle(); show3D(homeStageData(v, schedulesWithStatus(v.id).sort(byUrgency)), v.id); }
    else if ($('.pit-utama')) pasangPit();
    else if (ui.vf && $('.stage')) show3DForm();
    else if (!ui.landing) show3D();
    if (location.hash.includes('#pengingat')) { const el = $('#pengingat'); if (el) el.scrollIntoView(); }
  }
  function syncDasar() {
    const form = $('form[data-form="schedule"]');
    if (!form) return;
    const d = (form.querySelector('[name="dasar"]:checked') || {}).value;
    $('#wrap-km').hidden = d === 'waktu';
    $('#wrap-bln').hidden = d === 'km';
  }

  // Klik
  document.addEventListener('click', async (e) => {
    const scrim = e.target.matches('[data-sheet-scrim]');
    if (scrim) { closeSheet(); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;
    switch (a) {
      case 'close-sheet': closeSheet(); break;
      case 'sync-start': openSyncSheet(); break;
      case 'sync-now': resumeSync(); break;
      case 'sync-logout': syncLogout(); break;
      case 'sync-wipe': syncWipe(); break;
      case 'merge-dup': mergeDuplicate(); break;
      case 'term': {
        const g = D.GLOSSARY[el.dataset.term];
        openSheet(g.judul, '<p>' + esc(g.isi) + '</p><div class="btn-row" style="margin-top:18px"><button type="button" class="btn" data-action="close-sheet">' + tr('Mengerti') + '</button></div>');
        break;
      }
      case 'jump': { const t = document.getElementById(el.dataset.to); if (t) t.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto' }); break; }
      case 'fullscreen':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => toast(tr('Browser ini menolak layar penuh. Coba tekan F11.'), { type: 'err' }));
        break;
      case 'load-demo': loadDemo(); break;
      case 'clear-demo': clearDemo(); break;
      case 'select-vehicle': selectVehicle(id); break;
      case 'ganti-tema': toggleTheme(); break;
      case 'set-warna': setWarna(el.dataset.w); $$('.stage-btn i, .stage-tabs [aria-pressed="true"] i').forEach((i) => i.style.setProperty('--c', el.dataset.w)); break;
      case 'buka-warna': { const p = $('#stage-warna'); p.hidden = !p.hidden; el.setAttribute('aria-expanded', String(!p.hidden)); break; }
      case 'putar': if (d3.mesin) d3.mesin.putar(Number(el.dataset.d)); break;
      case 'copy-link': copyLink(); break;
      case 'pick-vehicle': openVehiclePicker(); break;
      case 'odometer': openOdometer(id); break;
      case 'add-schedule': openAddSchedule(); break;
      case 'create-schedule': {
        const v = activeVehicle();
        const s = newSchedule(v, el.dataset.type);
        if (commit((st) => st.schedules.push(s))) { closeSheet(); go('#/jadwal/' + s.id); toast(s.nama + tr(' ditambahkan. Atur interval dan servis terakhirnya.')); }
        break;
      }
      case 'delete-schedule': {
        const s = state.schedules.find((x) => x.id === id);
        if (!s) break;
        const ok = await confirmDialog({ title: tr('Hapus jadwal?'), body: tr('Jadwal "') + esc(s.nama) + tr('" dan pengaturan intervalnya akan dihapus. Catatan servis tetap ada.'), confirm: tr('Hapus jadwal'), danger: true });
        if (!ok) break;
        const snap = commit((st) => { st.schedules = st.schedules.filter((x) => x.id !== id); });
        if (snap) { go('#/jadwal'); toast(tr('Jadwal dihapus.'), { undo: () => restore(snap, tr('Jadwal dikembalikan.')) }); }
        break;
      }
      case 'snooze': openSnooze(id); break;
      case 'do-snooze': {
        const days = Number(el.dataset.days);
        const sid = el.dataset.sid;
        const snap = commit((st) => { const s = st.schedules.find((x) => x.id === sid); s.tundaSampai = days ? L.addDays(L.todayISO(), days) : null; });
        if (snap) { closeSheet(); render(); toast(days ? tr('Pengingat ditunda ') + days + tr(' hari.') : tr('Penundaan dibatalkan.'), { undo: () => restore(snap) }); }
        break;
      }
      case 'delete-service': {
        const ok = await confirmDialog({ title: tr('Hapus catatan servis?'), body: tr('Catatan ini akan dihapus dari riwayat, dan jadwal terkait dihitung ulang dari catatan lain.'), confirm: tr('Hapus catatan'), danger: true });
        if (!ok) break;
        const snap = commit((st) => { st.services = st.services.filter((x) => x.id !== id); });
        if (snap) { go('#/riwayat'); toast(tr('Catatan servis dihapus.'), { undo: () => restore(snap, tr('Catatan servis dikembalikan.')) }); }
        break;
      }
      case 'delete-vehicle': {
        const v = vehicleById(id);
        const n = state.services.filter((s) => s.vehicleId === id).length;
        const ok = await confirmDialog({ title: tr('Hapus ') + esc(v.nama) + '?', body: tr('Motor ini beserta ') + n + tr(' catatan servis, jadwal, dan riwayat odometernya akan dihapus.'), confirm: tr('Hapus motor'), danger: true });
        if (!ok) break;
        const snap = commit((st) => removeVehicles(st, [id]));
        if (snap) { ui.vf = null; go(state.vehicles.length ? '#/kendaraan' : '#/'); toast(v.nama + tr(' dihapus.'), { undo: () => restore(snap, v.nama + tr(' dikembalikan.')) }); }
        break;
      }
      case 'discard-draft': L.drafts.clear('service'); ui.sf = null; ui.restoredDraft = false; render(); toast(tr('Draf dibuang.')); break;
      case 'discard-vdraft': L.drafts.clear('vehicle'); ui.vf = blankVehicleForm(); ui.restoredDraft = false; render(); break;
      case 'cancel-vehicle': L.drafts.clear('vehicle'); ui.vf = null; break;
      case 'vstep-back': ui.vf.step = Math.max(1, ui.vf.step - 1); L.drafts.set('vehicle', ui.vf); render(); break;
      case 'photo-consent': {
        const yes = el.dataset.v === 'ya';
        if (commit((st) => { st.settings.fotoOtomatis = yes; }) && ui.vf) { if (yes) runPhotoSearch(photoQuery(ui.vf)); else refreshPhotoBlock(); }
        break;
      }
      case 'photo-search': if (ui.vf && photoQuery(ui.vf)) runPhotoSearch(photoQuery(ui.vf)); break;
      case 'photo-remove':
        if (!ui.vf) break;
        ui.photo = { status: 'removed', query: photoQuery(ui.vf) };
        ui.vf.foto = ''; ui.vf.fotoSumber = null; persistDraft('vf'); refreshPhotoBlock();
        toast(tr('Foto dihapus dari isian. Simpan untuk menerapkan.'));
        break;
      case 'remove-photo': ui.sf.foto.splice(Number(el.dataset.i), 1); saveServiceDraft(); render(); break;
      case 'hview': ui.riwayatView = el.dataset.v; render(); break;
      case 'reset-filter': ui.filters = { motor: 'all', jenis: 'all', dari: '', sampai: '', bengkel: 'all', q: '' }; render(); break;
      case 'period': {
        const t = L.todayISO();
        ui.filters.dari = el.dataset.p === '30' ? L.addDays(t, -30) : t.slice(0, 4) + '-01-01';
        ui.filters.sampai = t;
        render();
        break;
      }
      case 'export-csv': exportCSV(filteredServices(), 'motopit-riwayat-terfilter'); break;
      case 'export-csv-all': exportCSV(state.services.slice().sort((a, b) => b.date.localeCompare(a.date)), 'motopit-riwayat'); break;
      case 'print': window.print(); break;
      case 'share': shareSummary(); break;
      case 'export-json': download('motopit-cadangan-' + L.todayISO() + '.json', JSON.stringify(state, null, 2), 'application/json'); toast(tr('Cadangan diunduh.')); break;
      case 'wipe': wipeAll(); break;
      case 'ask-notif': askNotif(); break;
      case 'test-notif': sendNotification(tr('Notifikasi uji MotoPit'), tr('Notifikasi perangkat berfungsi.'), 'uji'); break;
      case 'install':
        if (installPrompt) { installPrompt.prompt(); const r = await installPrompt.userChoice; installPrompt = null; if (r.outcome === 'accepted') toast(tr('MotoPit dipasang.')); render(); }
        break;
      case 'download-raw': download('motopit-data-mentah.txt', loadError.raw || '', 'text/plain'); break;
      case 'reset-broken': {
        const ok = await confirmDialog({ title: tr('Mulai dari awal?'), body: tr('Data yang rusak akan dihapus dan tidak bisa dikembalikan. Unduh data mentah dulu jika perlu.'), confirm: tr('Hapus dan mulai'), danger: true });
        if (!ok) break;
        try { localStorage.removeItem(L.KEY); } catch (_) { /* abaikan */ }
        loadError = null; state = L.emptyState();
        startSync();
        if (syncOn()) { sync.disable(); cloud.signOut().catch(() => {}); }
        render();
        break;
      }
    }
  });

  // Perubahan (radio/checkbox/select)
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.actionChange === 'select-vehicle') { selectVehicle(t.value); return; }
    if (t.dataset.actionChange === 'toggle-schedule') {
      const snap = commit((st) => { const s = st.schedules.find((x) => x.id === t.value); s.aktif = t.checked; });
      if (snap) { renderTopbar(); toast(tr('Pengingat ') + (t.checked ? tr('dinyalakan.') : tr('dimatikan.')), { undo: () => restore(snap) }); }
      return;
    }
    if (t.name === 'dasar') { syncDasar(); return; }
    if (t.matches('[data-lang-pick]')) { setLanguage(t.value); return; }
    if (t.dataset.setting) {
      const k = t.dataset.setting;
      const val = k === 'odoBasiHari' ? Number(t.value) : t.value;
      if (commit((st) => { st.settings[k] = val; })) {
        if (k === 'tema') crossfade(applyTheme); else if (k !== 'notifJam') render();
        toast(k === 'tema' ? tr('Tema diubah.') : k === 'ukuranTeks' ? tr('Ukuran teks diubah.') : k === 'satuan' ? tr('Satuan jarak diubah ke ') + (val === 'mi' ? tr('mil') : tr('kilometer')) + '.' : tr('Pengaturan disimpan.'));
      }
      return;
    }
    if (t.dataset.settingBool) {
      const k = t.dataset.settingBool;
      if (commit((st) => { st.settings[k] = t.checked; })) {
        if (k === 'notifAktif') { toast(t.checked ? tr('Notifikasi perangkat dinyalakan.') : tr('Notifikasi perangkat dimatikan.')); if (t.checked) checkNotifications(); }
        else if (k === 'animasi') { applyTheme(); toast(t.checked ? tr('Efek gerak dinyalakan.') : tr('Efek gerak dimatikan.')); }
        else toast(t.checked ? tr('Foto motor otomatis dinyalakan.') : tr('Foto motor otomatis dimatikan.'));
      }
      return;
    }
    if (t.dataset.toggle) {
      const [obj, key] = t.dataset.toggle.split(':');
      const arr = ui[obj][key] || (ui[obj][key] = []);
      const i = arr.indexOf(t.value);
      if (t.checked && i < 0) arr.push(t.value);
      if (!t.checked && i >= 0) arr.splice(i, 1);
      persistDraft(obj);
      return;
    }
    if (t.dataset.bind && (t.type === 'radio')) {
      bindValue(t);
      if (t.hasAttribute('data-rerender')) {
        if (ui.sf) { ui.sf.items = []; const v = vehicleById(ui.sf.vehicleId); if (v) ui.sf.odo = String(Math.round(L.toDisplay(v.odometer, unit()))); }
        render();
      }
      return;
    }
    if (t.matches('[data-photo]')) { addPhotos(t.files); return; }
    if (t.matches('[data-vphoto]')) { setOwnVehiclePhoto(t.files[0]); return; }
    if (t.matches('[data-import]')) { importBackup(t.files[0]); t.value = ''; return; }
    if (t.dataset.filter && t.dataset.filter !== 'q') { ui.filters[t.dataset.filter] = t.value; ui.filterOpen = true; render(); }
  });

  // Ketikan (data-bind, pencarian)
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.bind && t.type !== 'radio') bindValue(t);
    if (t.dataset.bind === 'vf:merek' || t.dataset.bind === 'vf:model') schedulePhotoSearch();
    if (t.dataset.filter === 'q') {
      ui.filters.q = t.value;
      const box = $('#history-results');
      if (box) box.innerHTML = historyResults();
    }
    if (t.getAttribute('aria-invalid') === 'true') {
      t.removeAttribute('aria-invalid');
      const err = t.closest('.field') && t.closest('.field').querySelector('.err-msg');
      if (err) err.remove();
    }
  });
  function bindValue(t) {
    const [obj, key] = t.dataset.bind.split(':');
    if (!ui[obj]) return;
    ui[obj][key] = t.value;
    persistDraft(obj);
    if (obj === 'vf' && ['jenis', 'bentuk', 'merek', 'model', 'warna', 'plat'].includes(key)) show3DForm();
  }
  function persistDraft(obj) {
    if (obj === 'sf') saveServiceDraft();
    if (obj === 'vf' && ui.vf && ui.vf.key === 'new') L.drafts.set('vehicle', ui.vf);
  }
  function saveServiceDraft() { if (ui.sf && !ui.sf.id) L.drafts.set('service', ui.sf); }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet(); });

  // Submit form
  document.addEventListener('submit', (e) => {
    const form = e.target;
    const kind = form.dataset.form;
    if (!kind) return;
    e.preventDefault();
    clearErrors(form);
    if (kind === 'sync-auth') syncLogin(form, e.submitter && e.submitter.value === 'baru');
    else if (kind === 'service') submitService(form);
    else if (kind === 'vehicle-step') submitVehicleStep(form);
    else if (kind === 'vehicle-edit') submitVehicleEdit(form);
    else if (kind === 'schedule') submitSchedule(form);
    else if (kind === 'odometer') submitOdometer(form);
    else if (kind === 'custom-schedule') {
      const nama = form.nama.value.trim();
      if (!nama) { fieldError(form, 'nama', tr('Tulis nama perawatan, misalnya "Ganti lampu depan".')); return; }
      const v = activeVehicle();
      const s = newSchedule(v, 'custom', nama);
      if (commit((st) => st.schedules.push(s))) { closeSheet(); go('#/jadwal/' + s.id); toast(nama + tr(' ditambahkan. Atur intervalnya.')); }
    }
  });

  // ---------- Aksi ----------
  function selectVehicle(id) {
    if (!vehicleById(id)) return;
    if (commit((st) => { st.settings.motorAktif = id; })) {
      closeSheet();
      render();
      if (!parseRoute().parts[0]) { const b = $('.stage-tabs [aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }
      else if ($('.pit-utama')) { const p = $('.pit-utama'); $('#pit-nama').focus({ preventScroll: true }); if (p.getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start', behavior: motionOK() ? 'smooth' : 'auto' }); }
      else toast(tr('Motor dipilih: ') + vehicleById(id).nama + '.');
    }
  }

  function openVehiclePicker() {
    const act = activeVehicle();
    openSheet(tr('Pilih motor'), '<div class="list">' + state.vehicles.map((v) =>
      '<button type="button" class="row" data-action="select-vehicle" data-id="' + v.id + '" aria-pressed="' + (v.id === act.id) + '"><div class="main"><div class="title">' + esc(v.nama) + demoChip(v) + '</div><div class="meta">' + esc(vehicleDesc(v)) + ', ' + dist(v.odometer) + '</div></div>' +
      (v.id === act.id ? '<span class="status st-aman">' + icon('check') + tr('Dipilih') + '</span>' : '') + '</button>').join('') + '</div>' +
      '<a class="btn block" style="margin-top:12px" href="#/kendaraan/baru" data-action="close-sheet">' + icon('plus') + tr('Tambah motor') + '</a>');
  }

  function openSnooze(id) {
    const s = state.schedules.find((x) => x.id === id);
    const opts = [3, 7, 14, 30];
    openSheet(tr('Tunda pengingat'), '<p class="muted" style="margin-bottom:12px">' + esc(s.nama) + tr(' tidak akan muncul di "Perlu perhatian" dan notifikasi selama masa tunda. Status sebenarnya tetap terlihat di halaman jadwal.') + '</p>' +
      '<div class="list">' + opts.map((n) => '<button type="button" class="row" data-action="do-snooze" data-sid="' + id + '" data-days="' + n + '"><div class="main"><div class="title">' + n + tr(' hari') + '</div><div class="meta">' + tr('Sampai ') + L.fmtDate(L.addDays(L.todayISO(), n)) + '</div></div></button>').join('') + '</div>' +
      (s.tundaSampai ? '<button type="button" class="btn block" style="margin-top:12px" data-action="do-snooze" data-sid="' + id + '" data-days="0">' + tr('Batalkan penundaan') + '</button>' : ''));
  }

  function openOdometer(id) {
    const v = vehicleById(id) || activeVehicle();
    const logs = state.odometerLogs.filter((l) => l.vehicleId === v.id).sort((a, b) => b.date.localeCompare(a.date) || b.value - a.value).slice(0, 5);
    const body = '<form class="form" data-form="odometer" data-id="' + v.id + '" novalidate>' +
      '<p class="muted">' + esc(v.nama) + tr(': tercatat ') + '<strong class="num">' + dist(v.odometer) + '</strong>' + tr(' pada ') + L.fmtDate(v.odometerAt) + '.</p>' +
      '<div class="field input-big"><div class="lbl"><label for="o-val">' + tr('Odometer sekarang') + '</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="o-val" name="odo" value="" placeholder="' + Math.round(L.toDisplay(v.odometer, unit())) + '" required><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field"><label for="o-date">' + tr('Tanggal') + '</label><input type="date" id="o-date" name="date" value="' + L.todayISO() + '" max="' + L.todayISO() + '"></div>' +
      '<label class="check-row" style="padding:4px 0"><input type="checkbox" name="koreksi"><span><span class="t">' + tr('Ini koreksi salah input') + '</span><br><span class="s">' + tr('Centang jika angka sebelumnya salah ketik dan angka baru memang lebih kecil.') + '</span></span></label>' +
      '<p class="small muted">' + tr('MotoPit tidak membaca odometer otomatis. Lihat angka total di panel speedometer.') + '</p>' +
      '<button class="btn primary block" type="submit">' + icon('check') + tr('Simpan odometer') + '</button></form>' +
      (logs.length ? '<h3 style="margin:20px 0 8px">' + tr('Riwayat odometer') + '</h3><div class="list">' + logs.map((l) => '<div class="row" style="min-height:48px;cursor:default"><div class="main"><span class="num">' + dist(l.value) + '</span>' + (l.koreksi ? ' <span class="tag">' + tr('koreksi') + '</span>' : '') + '</div><div class="end muted small">' + L.fmtDate(l.date) + '</div></div>').join('') + '</div>' : '');
    openSheet(tr('Perbarui odometer'), body);
  }

  function submitOdometer(form) {
    const v = vehicleById(form.dataset.id);
    const raw = form.odo.value.trim();
    const date = form.date.value || L.todayISO();
    const koreksi = form.koreksi.checked;
    if (!raw) { fieldError(form, 'odo', tr('Masukkan angka odometer yang tertera di speedometer.')); return focusFirstError(form); }
    const km = toKm(raw);
    if (!(km >= 0) || km > 2000000) { fieldError(form, 'odo', tr('Angka tidak valid. Masukkan angka tanpa titik atau koma, misalnya 28650.')); return focusFirstError(form); }
    if (date > L.todayISO()) { fieldError(form, 'date', tr('Tanggal tidak boleh setelah hari ini.')); return focusFirstError(form); }
    if (km < v.odometer && !koreksi) {
      fieldError(form, 'odo', tr('Angka ini lebih kecil dari catatan terakhir (') + dist(v.odometer) + tr('). Periksa lagi angkanya. Jika catatan sebelumnya yang salah ketik, centang "Ini koreksi salah input".'));
      return focusFirstError(form);
    }
    const snap = commit((st) => {
      const x = st.vehicles.find((y) => y.id === v.id);
      x.odometer = km;
      x.odometerAt = date;
      st.odometerLogs.push({ id: L.uid(), vehicleId: v.id, value: km, date, koreksi: koreksi && km < v.odometer, isDemo: !!v.isDemo });
    });
    if (!snap) return;
    closeSheet();
    render();
    if (d3.mesin && $('.stage')) d3.mesin.gas(koreksi ? -3 : 5);
    toast((koreksi ? tr('Odometer dikoreksi ke ') : tr('Odometer diperbarui ke ')) + dist(km) + '.', { undo: () => restore(snap, tr('Odometer dikembalikan ke ') + dist(v.odometer) + '.') });
    checkNotifications();
  }

  function submitSchedule(form) {
    const s = state.schedules.find((x) => x.id === form.dataset.id);
    const fd = new FormData(form);
    const dasar = fd.get('dasar');
    const num = (n) => { const v = String(fd.get(n) || '').trim(); return v === '' ? null : Number(v); };
    const nama = String(fd.get('nama') || '').trim();
    const iKm = num('intervalKm'), iBln = num('intervalBulan'), lKm = num('lastKm'), iKmB = num('ingatKm'), iHari = num('ingatHari');
    const lDate = String(fd.get('lastDate') || '');
    let bad = false;
    if (!nama) { fieldError(form, 'nama', tr('Nama perawatan wajib diisi.')); bad = true; }
    if (dasar !== 'waktu' && !(iKm > 0)) { fieldError(form, 'intervalKm', tr('Isi jarak interval, misalnya 3000. Lihat buku manual jika ragu.')); bad = true; }
    if (dasar !== 'km' && !(iBln > 0 && iBln <= 120)) { fieldError(form, 'intervalBulan', tr('Isi jumlah bulan antara 1 dan 120.')); bad = true; }
    const v = vehicleById(s.vehicleId);
    if (lKm != null && (lKm < 0 || toKm(lKm) > v.odometer)) { fieldError(form, 'lastKm', tr('Odometer servis terakhir tidak boleh melebihi odometer sekarang (') + dist(v.odometer) + tr('). Perbarui odometer dulu bila perlu.')); bad = true; }
    if (lDate && lDate > L.todayISO()) { fieldError(form, 'lastDate', tr('Tanggal tidak boleh setelah hari ini.')); bad = true; }
    if (bad) return focusFirstError(form);
    const snap = commit(() => {
      s.nama = nama;
      s.intervalKm = dasar === 'waktu' ? null : toKm(iKm);
      s.intervalBulan = dasar === 'km' ? null : iBln;
      s.lastKm = lKm == null ? null : toKm(lKm);
      s.lastDate = lDate || null;
      s.ingatKm = iKmB == null ? 0 : toKm(iKmB);
      s.ingatHari = iHari == null ? 0 : iHari;
      s.aktif = !!fd.get('aktif');
      s.catatan = String(fd.get('catatan') || '').trim();
    });
    if (!snap) return;
    render();
    toast(tr('Jadwal ') + nama + tr(' disimpan.'), { undo: () => restore(snap) });
  }

  function submitService(form) {
    const f = ui.sf;
    const v = vehicleById(f.vehicleId);
    const lain = f.lainnya.split(',').map((x) => x.trim()).filter(Boolean);
    let bad = false;
    if (!f.items.length && !lain.length) { fieldError(form, 'items', tr('Pilih minimal satu pekerjaan, atau tulis di kolom "Pekerjaan lain".')); bad = true; }
    if (!f.date) { fieldError(form, 'date', tr('Isi tanggal servis.')); bad = true; }
    else if (f.date > L.todayISO()) { fieldError(form, 'date', tr('Tanggal servis tidak boleh setelah hari ini.')); bad = true; }
    const odoNum = Number(f.odo);
    if (f.odo === '' || !(odoNum >= 0)) { fieldError(form, 'odo', tr('Isi odometer saat servis. Lihat nota bengkel atau perkiraan terdekat.')); bad = true; }
    if (f.biaya !== '' && !(Number(f.biaya) >= 0)) { fieldError(form, 'biaya', tr('Biaya harus berupa angka, misalnya 85000.')); bad = true; }
    if (bad) return focusFirstError(form);

    const km = toKm(odoNum);
    const items = f.items.map((id) => state.schedules.find((s) => s.id === id)).filter(Boolean).map((s) => ({ scheduleId: s.id, nama: s.nama }))
      .concat(lain.map((n) => ({ scheduleId: null, nama: n })));
    const record = { id: f.id || L.uid(), vehicleId: v.id, date: f.date, odometer: km, items, bengkel: f.bengkel.trim(), biaya: f.biaya === '' ? 0 : Math.round(Number(f.biaya)), suku: f.suku.trim(), catatan: f.catatan.trim(), foto: f.foto.slice(), isDemo: !!v.isDemo };
    const odoUpdated = km > v.odometer;
    const snap = commit((st) => {
      if (f.id) st.services = st.services.map((s) => s.id === f.id ? record : s);
      else st.services.push(record);
      if (odoUpdated) {
        const x = st.vehicles.find((y) => y.id === v.id);
        x.odometer = km;
        x.odometerAt = f.date > (x.odometerAt || '') ? f.date : x.odometerAt;
        st.odometerLogs.push({ id: L.uid(), vehicleId: v.id, value: km, date: f.date, koreksi: false, isDemo: !!v.isDemo });
      }
    });
    if (!snap) return;
    if (!f.id) L.drafts.clear('service');
    ui.sf = null;
    ui.restoredDraft = false;
    go('#/servis/' + record.id);
    if (!f.id) celebrate();
    const linked = items.filter((i) => i.scheduleId).length;
    toast((f.id ? tr('Catatan servis diperbarui.') : tr('Servis disimpan.')) + (linked ? ' ' + linked + tr(' jadwal dihitung ulang.') : '') + (odoUpdated ? tr(' Odometer ikut diperbarui.') : ''), { undo: () => restore(snap, tr('Penyimpanan servis dibatalkan.')) });
  }

  function validateVehicleBasics(form, f) {
    let bad = false;
    if (!f.nama.trim()) { fieldError(form, 'nama', tr('Beri nama panggilan, misalnya "Motor kerja".')); bad = true; }
    const y = Number(f.tahun);
    if (f.tahun !== '' && f.tahun != null && (!(y >= 1950) || y > new Date().getFullYear() + 1)) { fieldError(form, 'tahun', tr('Tahun tidak valid. Contoh: 2021.')); bad = true; }
    if (f.tglBeli && f.tglBeli > L.todayISO()) { fieldError(form, 'tglBeli', tr('Tanggal beli tidak boleh setelah hari ini.')); bad = true; }
    return !bad;
  }

  function submitVehicleStep(form) {
    const f = ui.vf;
    if (f.step === 1) {
      if (!validateVehicleBasics(form, f)) return focusFirstError(form);
      f.step = 2;
    } else if (f.step === 2) {
      const n = Number(f.odo);
      if (f.odo === '' || !(n >= 0) || n > 2000000) { fieldError(form, 'odo', tr('Masukkan angka odometer tanpa titik, misalnya 12500. Motor baru boleh diisi 0.')); return focusFirstError(form); }
      f.step = 3;
    } else {
      const v = {
        id: L.uid(), nama: f.nama.trim(), merek: f.merek.trim(), model: f.model.trim(), tahun: f.tahun ? Number(f.tahun) : null,
        plat: f.plat.trim().toUpperCase(), tglBeli: f.tglBeli || null, odometer: toKm(f.odo), odometerAt: L.todayISO(),
        jenis: f.jenis, warna: catMotor(f), bentuk: f.bentuk || '', radiator: f.radiator, foto: f.foto || '', fotoSumber: f.foto ? f.fotoSumber : null, isDemo: false, createdAt: L.todayISO()
      };
      const schs = (f.types || []).filter((tid) => D.tampil({ typeId: tid })).map((tid) => newSchedule(v, tid, null, f.mulai === 'sekarang'));
      const ok = commit((st) => {
        st.vehicles.push(v);
        st.schedules.push.apply(st.schedules, schs);
        st.odometerLogs.push({ id: L.uid(), vehicleId: v.id, value: v.odometer, date: v.odometerAt, koreksi: false, isDemo: false });
        st.settings.motorAktif = v.id;
        st.settings.sudahOnboarding = true;
      });
      if (!ok) return;
      L.drafts.clear('vehicle');
      ui.vf = null;
      ui.restoredDraft = false;
      go('#/');
      toast(v.nama + tr(' ditambahkan dengan ') + schs.length + tr(' jadwal. Sesuaikan intervalnya dengan buku manual.'));
      return;
    }
    L.drafts.set('vehicle', f);
    render();
  }

  function submitVehicleEdit(form) {
    const f = ui.vf;
    if (!validateVehicleBasics(form, f)) return focusFirstError(form);
    const snap = commit((st) => {
      const v = st.vehicles.find((x) => x.id === f.id);
      Object.assign(v, { nama: f.nama.trim(), jenis: f.jenis, merek: f.merek.trim(), model: f.model.trim(), tahun: f.tahun ? Number(f.tahun) : null, tglBeli: f.tglBeli || null, plat: String(f.plat || '').trim().toUpperCase(), warna: catMotor(f), bentuk: f.bentuk || '', radiator: f.radiator, foto: f.foto || '', fotoSumber: f.foto ? f.fotoSumber : null });
    });
    if (!snap) return;
    ui.vf = null;
    go('#/kendaraan');
    toast(tr('Data motor disimpan.'), { undo: () => restore(snap) });
  }

  function removeVehicles(st, ids) {
    st.vehicles = st.vehicles.filter((v) => !ids.includes(v.id));
    st.schedules = st.schedules.filter((s) => !ids.includes(s.vehicleId));
    st.services = st.services.filter((s) => !ids.includes(s.vehicleId));
    st.odometerLogs = st.odometerLogs.filter((l) => !ids.includes(l.vehicleId));
    if (!st.vehicles.find((v) => v.id === st.settings.motorAktif)) st.settings.motorAktif = st.vehicles[0] ? st.vehicles[0].id : null;
  }

  function loadDemo() {
    const demo = D.makeDemo(L.uid, L.todayISO(), L.addDays);
    I.localizeState(demo, D.TYPE_NAMES);
    const ok = commit((st) => {
      st.vehicles.push.apply(st.vehicles, demo.vehicles);
      st.schedules.push.apply(st.schedules, demo.schedules);
      st.services.push.apply(st.services, demo.services);
      st.odometerLogs.push.apply(st.odometerLogs, demo.odometerLogs);
      st.settings.motorAktif = demo.vehicles[0].id;
      st.settings.sudahOnboarding = true;
    });
    if (ok) { go('#/'); toast(tr('Data contoh dimuat. Semua bertanda "Contoh".')); }
  }

  async function clearDemo() {
    const ok = await confirmDialog({ title: tr('Hapus data contoh?'), body: tr('Semua motor, jadwal, dan catatan bertanda Contoh akan dihapus. Data Anda sendiri tidak terpengaruh.'), confirm: tr('Hapus data contoh'), danger: true });
    if (!ok) return;
    const snap = commit((st) => removeVehicles(st, st.vehicles.filter((v) => v.isDemo).map((v) => v.id)));
    if (snap) { go('#/'); toast(tr('Data contoh dihapus.'), { undo: () => restore(snap, tr('Data contoh dikembalikan.')) }); }
  }

  async function wipeAll() {
    const ok = await confirmDialog({ title: tr('Hapus semua data?'), body: tr('Semua motor, jadwal, riwayat servis, foto, dan pengaturan di perangkat ini akan dihapus permanen. Ekspor cadangan dulu jika ingin menyimpannya.') + (syncOn() ? tr(' Salinan di cloud tidak ikut terhapus, dan perangkat ini keluar dari sinkronisasi.') : ''), confirm: tr('Hapus semua'), danger: true });
    if (!ok) return;
    if (syncOn()) { sync.disable(); cloud.signOut().catch(() => {}); }
    const snap = JSON.stringify(state);
    state = L.emptyState();
    state.settings.bahasa = I.get();
    try { L.save(state); } catch (e) { toast(e.message, { type: 'err' }); }
    L.drafts.clear('service'); L.drafts.clear('vehicle');
    ui.sf = null; ui.vf = null;
    go('#/');
    toast(tr('Semua data dihapus.'), { undo: () => restore(snap, tr('Data dikembalikan.')) });
  }

  // ---------- Foto motor otomatis ----------
  // Saat merek dan model terisi, MotoPit mencari foto di Wikipedia (setelah pengguna setuju sekali),
  // lalu menyimpannya sebagai JPEG kecil di perangkat. Hanya merek dan model yang dikirim.
  let photoTimer = null;
  function photoQuery(f) {
    const m = String(f.merek || '').trim(), md = String(f.model || '').trim();
    return m.length >= 2 && md.length >= 2 ? m + ' ' + md : '';
  }
  const uploadBtn = (label) => '<label class="btn small">' + icon('camera') + label + '<input type="file" accept="image/*" data-vphoto class="sr"></label>';

  function photoBlock(f) {
    const ps = ui.photo || {};
    const q = photoQuery(f);
    const consent = state.settings.fotoOtomatis;
    let h = '<div class="field" data-field="foto"><div class="lbl">' + tr('Foto motor ') + '<span class="opt">' + tr('(opsional)') + '</span></div>';
    if (f.foto) {
      const src = f.fotoSumber || {};
      return h + '<div class="vphoto-edit"><img src="' + esc(f.foto) + '" alt="' + tr('Foto ') + esc(f.nama || tr('motor')) + '"><div>' +
        (src.jenis === 'wikipedia'
          ? '<p class="small">' + tr('Dipasang otomatis dari Wikipedia: ') + '<a href="' + esc(src.url) + '" target="_blank" rel="noopener">' + esc(src.judul) + '</a>' + tr('. Tahun atau warnanya bisa berbeda dengan motor Anda.') + '</p>'
          : '<p class="small">' + tr('Foto dari perangkat Anda.') + '</p>') +
        '<div class="btn-row" style="margin-top:8px">' + uploadBtn(tr('Ganti dengan foto sendiri')) +
        '<button type="button" class="btn small" data-action="photo-remove">' + icon('trash') + tr('Hapus foto') + '</button></div></div></div></div>';
    }
    if (ps.status === 'loading') {
      h += '<div class="note" role="status"><div class="spinner" style="width:20px;height:20px;border-width:3px;flex:none"></div><span>' + tr('Mencari foto ') + esc(ps.query) + tr(' di Wikipedia…') + '</span></div>';
    } else if (q && consent == null) {
      h += '<div class="note">' + icon('camera') + '<div>' + tr('Pasang foto motor otomatis dari Wikipedia berdasarkan merek dan model? Hanya merek dan model yang dikirim, bukan nomor polisi atau data lain.') +
        '<div class="btn-row"><button type="button" class="btn small primary" data-action="photo-consent" data-v="ya">' + tr('Ya, cari otomatis') + '</button><button type="button" class="btn small" data-action="photo-consent" data-v="tidak">' + tr('Tidak') + '</button></div></div></div>';
    } else if (ps.status === 'none' && ps.query === q) {
      h += '<div class="note">' + icon('info') + '<span>' + tr('Foto untuk "') + esc(q) + tr('" tidak ditemukan. Periksa ejaan merek dan model, atau unggah foto sendiri.') + '</span></div>';
    } else if (ps.status === 'error' && ps.query === q) {
      h += '<div class="note warn">' + icon('alert') + '<span>' + tr('Foto tidak bisa dicari: ') + esc(ps.err) + '</span></div>';
    } else if (!q) {
      h += '<p class="hint">' + (consent === false ? tr('Unggah foto motor Anda, atau isi merek dan model lalu ketuk "Cari foto otomatis".') : tr('Isi merek dan model, foto motor akan dicari dan dipasang otomatis. Anda juga bisa mengunggah foto sendiri.')) + '</p>';
    }
    const canSearch = q && ps.status !== 'loading' && (consent === false || ps.status === 'removed' || ps.status === 'error' || ps.status === 'none');
    h += '<div class="btn-row">' + uploadBtn(tr('Unggah foto sendiri')) +
      (canSearch ? '<button type="button" class="btn small" data-action="photo-search">' + icon('search') + (ps.status === 'error' ? tr('Coba lagi') : tr('Cari foto otomatis')) + '</button>' : '') + '</div>';
    return h + '</div>';
  }
  function refreshPhotoBlock() {
    const el = $('#foto-block');
    if (el && ui.vf) el.innerHTML = photoBlock(ui.vf);
  }
  function schedulePhotoSearch() {
    clearTimeout(photoTimer);
    const f = ui.vf;
    if (!f) return;
    const q = photoQuery(f);
    const ps = ui.photo || {};
    // Foto otomatis hanya berlaku untuk merek/model yang dicari; lepas bila isian berubah.
    if (f.fotoSumber && f.fotoSumber.jenis === 'wikipedia' && f.fotoSumber.query !== q) { f.foto = ''; f.fotoSumber = null; persistDraft('vf'); }
    const own =f.foto && (!f.fotoSumber || f.fotoSumber.jenis !== 'wikipedia');
    const same = f.fotoSumber && f.fotoSumber.query === q;
    if (!q || own || same || state.settings.fotoOtomatis !== true || (ps.status === 'removed' && ps.query === q)) {
      // Merek/model dikosongkan: foto otomatis lama tidak berlaku lagi.
      if (!q && f.fotoSumber && f.fotoSumber.jenis === 'wikipedia') { f.foto = ''; f.fotoSumber = null; persistDraft('vf'); }
      refreshPhotoBlock();
      return;
    }
    photoTimer = setTimeout(() => runPhotoSearch(q), 900);
  }
  async function runPhotoSearch(q) {
    const f = ui.vf;
    if (!f || !q) return;
    clearTimeout(photoTimer);
    // Foto otomatis lama milik merek/model lain tidak lagi cocok: lepas sebelum mencari yang baru.
    if (f.fotoSumber && f.fotoSumber.jenis === 'wikipedia') { f.foto = ''; f.fotoSumber = null; persistDraft('vf'); }
    ui.photo = { status: 'loading', query: q };
    refreshPhotoBlock();
    try {
      const hit = await searchWikiPhoto(String(f.merek).trim(), String(f.model).trim());
      if (ui.vf !== f || photoQuery(f) !== q) return; // isian berubah saat mencari
      if (!hit) { ui.photo = { status: 'none', query: q }; refreshPhotoBlock(); return; }
      const data = await imageToDataURL(hit.src).catch(() => hit.src);
      if (ui.vf !== f || photoQuery(f) !== q) return;
      f.foto = data;
      f.fotoSumber = { jenis: 'wikipedia', judul: hit.title, url: hit.url, query: q };
      ui.photo = { status: 'found', query: q };
      persistDraft('vf');
      refreshPhotoBlock();
      toast(tr('Foto ') + hit.title + tr(' dipasang otomatis.'));
    } catch (e) {
      if (ui.vf !== f) return;
      ui.photo = { status: 'error', query: q, err: navigator.onLine === false ? tr('perangkat sedang offline. Sambungkan internet, lalu coba lagi.') : tr('layanan foto tidak dapat dihubungi. Periksa internet, lalu coba lagi, atau unggah foto sendiri.') };
      refreshPhotoBlock();
    }
  }
  async function searchWikiPhoto(merek, model) {
    const key = model.toLowerCase().split(/\s+/)[0];
    const tries = [['id', merek + ' ' + model], ['en', merek + ' ' + model + ' motorcycle']];
    for (const [lang, q] of tries) {
      const url = 'https://' + lang + '.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=5' +
        '&prop=pageimages%7Cinfo&inprop=url&piprop=thumbnail&pithumbsize=640&gsrsearch=' + encodeURIComponent(q);
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
      // Hanya terima halaman yang judulnya memuat nama model, agar tidak memasang foto motor lain.
      const hit = pages.find((p) => p.thumbnail && p.title.toLowerCase().includes(key));
      if (hit) return { src: hit.thumbnail.source, title: hit.title, url: hit.fullurl || ('https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(hit.title)) };
    }
    return null;
  }
  function imageToDataURL(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const s = Math.min(1, 520 / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s);
          c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.72));
        } catch (e) { reject(e); }
      };
      img.onerror = () => reject(new Error('gambar gagal dimuat'));
      img.src = src;
    });
  }
  function setOwnVehiclePhoto(file) {
    if (!file || !ui.vf) return;
    const f = ui.vf;
    compressImage(file).then((url) => {
      if (!url) { toast(tr('File itu bukan gambar yang bisa dibaca. Pilih foto JPG atau PNG.'), { type: 'err' }); return; }
      clearTimeout(photoTimer);
      f.foto = url;
      f.fotoSumber = { jenis: 'pengguna' };
      ui.photo = { status: 'idle' };
      persistDraft('vf');
      refreshPhotoBlock();
      toast(tr('Foto motor dipasang. Simpan untuk menerapkan.'));
    });
  }

  // ---------- Foto ----------
  function addPhotos(files) {
    const list = Array.from(files || []).slice(0, 4 - ui.sf.foto.length);
    if (!list.length) return;
    Promise.all(list.map(compressImage)).then((urls) => {
      ui.sf.foto.push.apply(ui.sf.foto, urls.filter(Boolean));
      saveServiceDraft();
      render();
      if (urls.some((u) => !u)) toast(tr('Sebagian foto tidak bisa dibaca. Pilih file gambar JPG atau PNG.'), { type: 'err' });
    });
  }
  function compressImage(file) {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) return resolve(null);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        // Dibatasi sekitar 160 KB agar 4 foto muat dalam satu catatan sinkronisasi.
        let q = 0.7, out = c.toDataURL('image/jpeg', q);
        while (out.length > 220000 && q > 0.2) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        resolve(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  // ---------- Ekspor / impor / bagikan ----------
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function exportCSV(list, name) {
    if (!list.length) { toast(tr('Tidak ada catatan untuk diekspor.'), { type: 'err' }); return; }
    const rows = [[tr('Tanggal'), tr('Motor'), 'Odometer (km)', tr('Pekerjaan'), tr('Bengkel'), tr('Biaya (Rp)'), tr('Suku cadang'), tr('Catatan'), tr('Data contoh')]];
    list.forEach((s) => { const v = vehicleById(s.vehicleId); rows.push([s.date, v ? v.nama : '', s.odometer, s.items.map((i) => i.nama).join('; '), s.bengkel, s.biaya || 0, s.suku, s.catatan, s.isDemo ? tr('ya') : tr('tidak')]); });
    download(name + '-' + L.todayISO() + '.csv', L.toCSV(rows), 'text/csv;charset=utf-8');
    toast(list.length + tr(' catatan diekspor ke CSV.'));
  }
  async function shareSummary() {
    const list = filteredServices();
    const total = list.reduce((a, s) => a + (Number(s.biaya) || 0), 0);
    const text = tr('Ringkasan servis MotoPit (') + L.fmtDate(L.todayISO()) + ')\n' + list.length + tr(' servis, total ') + L.fmtRp(total) + tr(' (hanya catatan yang tersimpan).\n\n') +
      list.slice(0, 20).map((s) => { const v = vehicleById(s.vehicleId); return '- ' + L.fmtDate(s.date) + ', ' + (v ? v.nama : '') + ': ' + s.items.map((i) => i.nama).join(', ') + (s.biaya ? ' (' + L.fmtRp(s.biaya) + ')' : ''); }).join('\n') +
      (list.length > 20 ? tr('\n…dan ') + (list.length - 20) + tr(' lainnya') : '');
    if (navigator.share) {
      try { await navigator.share({ title: tr('Ringkasan servis'), text }); } catch (_) { /* dibatalkan */ }
      return;
    }
    try { await navigator.clipboard.writeText(text); toast(tr('Ringkasan disalin. Tempel di aplikasi pesan.')); }
    catch (_) { openSheet(tr('Ringkasan servis'), '<p class="muted" style="margin-bottom:8px">' + tr('Salin teks berikut:') + '</p><textarea readonly style="min-height:220px">' + esc(text) + '</textarea>'); }
  }
  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try { data = JSON.parse(reader.result); } catch (_) { toast(tr('File bukan cadangan MotoPit yang valid. Pilih file .json hasil "Ekspor cadangan".'), { type: 'err' }); return; }
      if (!data || !Array.isArray(data.vehicles) || !Array.isArray(data.services)) { toast(tr('Isi file tidak dikenali sebagai cadangan MotoPit.'), { type: 'err' }); return; }
      const ok = await confirmDialog({ title: tr('Impor cadangan?'), body: tr('Data di perangkat ini akan diganti dengan isi cadangan (') + data.vehicles.length + tr(' motor, ') + data.services.length + tr(' catatan servis).') + (syncOn() ? tr(' Karena sinkronisasi aktif, penggantian ini berlaku di semua perangkat Anda.') : ''), confirm: tr('Ganti dengan cadangan') });
      if (!ok) return;
      const snap = commit((st) => {
        const base = L.emptyState();
        Object.keys(base).forEach((k) => { st[k] = data[k] != null ? data[k] : base[k]; });
        st.settings = Object.assign(base.settings, data.settings || {});
        I.set(st.settings.bahasa);
        I.localizeState(st, D.TYPE_NAMES);
      });
      if (snap) { go('#/'); toast(tr('Cadangan diimpor.'), { undo: () => restore(snap, tr('Impor dibatalkan.')) }); }
    };
    reader.onerror = () => toast(tr('File tidak bisa dibaca. Coba pilih ulang.'), { type: 'err' });
    reader.readAsText(file);
  }

  // ---------- Notifikasi ----------
  async function askNotif() {
    if (notifSupport() === 'unsupported') return;
    try {
      const r = await Notification.requestPermission();
      if (r === 'granted') { commit((st) => { st.settings.notifAktif = true; }); toast(tr('Notifikasi diizinkan.')); checkNotifications(); }
      else if (r === 'denied') toast(tr('Notifikasi ditolak. Pengingat tetap tampil di Beranda.'), { type: 'err' });
    } catch (_) { toast(tr('Browser tidak dapat meminta izin notifikasi saat ini.'), { type: 'err' }); }
    render();
  }
  async function sendNotification(title, body, tag) {
    if (notifSupport() !== 'granted') { toast(tr('Notifikasi belum diizinkan.'), { type: 'err' }); return false; }
    try {
      if (swReg && swReg.showNotification) await swReg.showNotification(title, { body, tag, icon: LOGO_SRC, badge: LOGO_SRC });
      else new Notification(title, { body, tag, icon: LOGO_SRC });
      return true;
    } catch (_) {
      toast(tr('Perangkat ini tidak bisa menampilkan notifikasi dari halaman ini. Coba pasang MotoPit sebagai aplikasi.'), { type: 'err' });
      return false;
    }
  }
  function checkNotifications() {
    if (!state || !state.settings.notifAktif || notifSupport() !== 'granted') return;
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (hhmm < state.settings.notifJam) return;
    const today = L.todayISO();
    const due = schedulesWithStatus().filter((x) => (x.r.status === 'lewat' || x.r.status === 'segera') && state.settings.terakhirNotif[x.s.id] !== today);
    if (!due.length) return;
    due.slice(0, 3).forEach((x) => {
      const v = vehicleById(x.s.vehicleId);
      sendNotification(L.STATUS[x.r.status].label + ': ' + x.s.nama, (v ? v.nama + '. ' : '') + dueText(x.r), x.s.id);
    });
    commit((st) => { due.forEach((x) => { st.settings.terakhirNotif[x.s.id] = today; }); });
  }

  // ---------- Efek gerak & gulir ----------
  // Semua efek hanya hiasan: tanpa JavaScript gerak atau dengan "kurangi gerakan", isi tetap sama.
  const reduceQuery = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function motionOK() { return !reduceQuery.matches && !(state && state.settings.animasi === false); }
  const NAV_ORDER = ['beranda', 'jadwal', 'riwayat', 'kendaraan', 'pengaturan'];
  const motion = { pos: null, odo: {}, io: null, lastY: 0, ticking: false };

  function motionAfterRender(route, changed) {
    const root = document.documentElement;
    measureTop();
    if (motion.io) { motion.io.disconnect(); motion.io = null; }
    const view = $('#view');
    const pos = [NAV_ORDER.indexOf(navSection(route.parts)), route.parts.length];
    if (motionOK()) {
      rollOdometer();
      if (changed) {
        if (motion.pos) {
          const fwd = pos[0] !== motion.pos[0] ? pos[0] > motion.pos[0] : pos[1] >= motion.pos[1];
          view.classList.remove('enter-f', 'enter-b');
          void view.offsetWidth;
          view.classList.add(fwd ? 'enter-f' : 'enter-b');
        }
        revealOnScroll(view);
        if (!ui.landing && (!motion.pos || motion.pos[0] !== pos[0])) { const a = $('#nav [aria-current]'); if (a) a.classList.add('pop'); }
      }
    }
    motion.pos = pos;
    onScroll();
  }

  /** Pergantian tema melebur, bila browser mendukungnya. */
  function crossfade(fn) {
    if (motionOK() && document.startViewTransition) document.startViewTransition(fn); else fn();
  }
  /** Ukuran yang dipakai saat menggulir, dihitung di luar peristiwa gulir agar gulirannya ringan. */
  function measureTop() {
    const wrap = $('#topwrap');
    motion.topH = wrap.offsetHeight;
    const road = $('.road', wrap);
    motion.road = Math.max(0, road.clientWidth - 34);
    // Jalan memendek saat odometer muncul di bilah atas; motor kecilnya ikut menyesuaikan.
    if (window.ResizeObserver && motion.jalan !== road) {
      if (motion.ro) motion.ro.disconnect();
      motion.jalan = road;
      motion.ro = new ResizeObserver(() => { motion.road = Math.max(0, road.clientWidth - 34); if (!motion.ticking) { motion.ticking = true; requestAnimationFrame(onScroll); } });
      motion.ro.observe(road);
    }
    document.documentElement.style.setProperty('--top-h', motion.topH + 'px');
  }

  /** Angka odometer berputar dari nilai yang terakhir terlihat ke nilai sekarang. */
  function rollOdometer() {
    const el = $('.odo[data-odo]');
    const v = activeVehicle();
    if (!el || !v) return;
    const now = el.dataset.odo;
    const before = motion.odo[v.id];
    motion.odo[v.id] = now;
    if (before === now) return;
    const from = (before || '').padStart(now.length, '0').slice(-now.length);
    const reels = $$('.reel', el);
    reels.forEach((r, i) => { r.style.transition = 'none'; r.style.setProperty('--n', from[i]); });
    void el.offsetWidth;
    reels.forEach((r, i) => { r.style.transition = ''; r.style.transitionDelay = (reels.length - 1 - i) * 70 + 'ms'; r.style.setProperty('--n', now[i]); });
  }

  /** Baris dan kartu di bawah layar muncul saat digulir; batang progres terisi saat terlihat. */
  function revealOnScroll(view) {
    if (!('IntersectionObserver' in window)) return;
    const h = window.innerHeight;
    const items = $$('.list > .row, .tl-item, .total-box, .state-block, .section > .note, .list > div:not(.row), .vbox, .lp-pair > *, .lp-fact, .lp-steps > li, .nusa', view);
    motion.io = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.style.setProperty('--d', Math.min(n++, 5) * 45 + 'ms');
        en.target.classList.remove('pre', 'pre-bar');
        motion.io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => {
      const below = el.getBoundingClientRect().top > h * 0.94 && !el.parentElement.classList.contains('cols');
      if (below) el.classList.add('reveal', 'pre');
      else if ($('.bar, .cincin', el)) el.classList.add('pre-bar');
      else return;
      motion.io.observe(el);
    });
  }

  function onScroll() {
    motion.ticking = false;
    // Semua ukuran dibaca dulu, baru ditulis: browser tidak perlu menata ulang halaman di tengah guliran.
    const y = Math.max(0, window.scrollY), tinggi = window.innerHeight;
    const max = document.documentElement.scrollHeight - tinggi;
    const p = max > 40 ? Math.min(1, y / max) : 0;
    const wrap = $('#topwrap'), odo = $('.odo'), up = $('#to-top'), tl = $('.timeline');
    const lewat = !ui.landing && !!odo && odo.getBoundingClientRect().bottom < motion.topH;
    const show = y > 500 && !$('.sticky-actions');
    let isi = null;
    if (tl) {
      const r = tl.getBoundingClientRect(), reach = p >= 0.995 ? r.height : Math.max(0, Math.min(r.height, tinggi * 0.62 - r.top));
      isi = { k: r.height > 12 ? Math.max(0, reach - 12) / (r.height - 12) : 0, on: $$('.tl-item', tl).map((el) => [el, el.offsetTop + 18 <= reach]) };
    }
    if (Math.abs(y - motion.lastY) > 2) { wrap.dataset.arah = y < motion.lastY ? 'mundur' : 'maju'; motion.lastY = y; }
    wrap.classList.toggle('scrollable', max > 40);
    wrap.classList.toggle('scrolled', y > 8);
    const [garis, motor] = $('.road', wrap).children;
    garis.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    motor.style.translate = (p * motion.road).toFixed(1) + 'px 0';
    $$('.wheel', motor).forEach((w) => { w.style.transform = 'rotate(' + Math.round(y * 1.6) % 360 + 'deg)'; });
    if (lewat !== wrap.classList.contains('odo-lewat')) wrap.classList.toggle('odo-lewat', lewat);
    up.classList.toggle('show', show);
    up.tabIndex = show ? 0 : -1;
    if (show) up.style.setProperty('--p', p.toFixed(2));
    if (isi) { $('.tl-isi', tl).style.transform = 'scaleY(' + isi.k.toFixed(4) + ')'; isi.on.forEach(([el, on]) => el.classList.toggle('on', on)); }
  }

  /** Bendera finis dan serpihan warna setelah servis baru disimpan. */
  function celebrate() {
    if (!motionOK()) return;
    const el = document.createElement('div');
    el.className = 'finish no-print';
    el.setAttribute('aria-hidden', 'true');
    let h = '<div class="flag"></div>';
    for (let i = 0; i < 36; i++) {
      h += '<i class="c' + (i % 4) + '" style="--x:' + Math.round((Math.random() - 0.5) * 90) + 'vw;--y:' + Math.round(-18 - Math.random() * 50) + 'vh;--r:' + Math.round(Math.random() * 900 - 450) + 'deg;--d:' + Math.round(Math.random() * 160) + 'ms"></i>';
    }
    el.innerHTML = h;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }

  // ---------- Mulai ----------
  function start() {
    const r = L.load();
    state = r.state;
    loadError = r.error;
    ui.memoryOnly = !!r.memoryOnly;
    if (!location.hash) history.replaceState(null, '', '#/');
    // Tautan membuka halaman dari atas; tombol Kembali browser mengembalikan posisi gulir sebelumnya.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (a && a.getAttribute('href') !== location.hash) ui.maju = true; }, true);
    window.addEventListener('hashchange', () => { closeSheet(); ui.scroll[ui.route] = window.scrollY; ui.backTo = ui.maju ? 0 : ui.scroll[parseRoute().key]; ui.maju = false; render(); });
    document.addEventListener('fullscreenchange', renderTopbar);
    const queueScroll = () => { if (!motion.ticking) { motion.ticking = true; requestAnimationFrame(onScroll); } };
    window.addEventListener('scroll', () => { if (d3.mesin) d3.mesin.gulir(); queueScroll(); }, { passive: true });
    window.addEventListener('resize', () => { measureTop(); queueScroll(); }, { passive: true });
    $('#to-top').addEventListener('click', () => { window.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' }); $('#view').focus({ preventScroll: true }); });
    try { reduceQuery.addEventListener('change', () => applyTheme()); } catch (_) { /* browser lama */ }
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme()); } catch (_) { /* browser lama */ }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (ui.route.startsWith('pengaturan')) render(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { reloadFromDisk(); checkNotifications(); renderTopbar(); } });
    window.addEventListener('storage', (e) => { if (e.key === L.KEY) reloadFromDisk(); else if (e.key === window.MCSync.META_KEY && sync) sync.reload(); });
    setInterval(checkNotifications, 30 * 60 * 1000);
    if (!window.MC_SINGLE_FILE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').then((reg) => { swReg = reg; checkNotifications(); }).catch(() => { /* PWA offline tidak tersedia di lingkungan ini */ });
    }
    startSync();
    S.init({ mesin: () => d3.mesin, gerak: motionOK });
    render();
    checkNotifications();
  }
  start();
})();
