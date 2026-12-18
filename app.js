/* MotoPit — antarmuka: router, halaman, form, dialog, notifikasi. */
(function () {
  'use strict';
  const D = window.MCData;
  const L = window.MCLogic;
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
    restoredDraft: false
  };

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
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
  const LOGO_SRC = 'icon-192.png';
  const LOGO_FULL = 'logo.png';
  const LOGO = '<img class="logo-mark" src="' + LOGO_SRC + '" alt="" width="34" height="34">';

  // ---------- Utilitas tampilan ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const unit = () => state.settings.satuan;
  const unitLabel = () => unit() === 'mi' ? 'mil' : 'km';
  const dist = (km) => L.fmtNum(L.toDisplay(km, unit())) + ' ' + unitLabel();
  const toKm = (val) => Math.round(L.fromDisplay(Number(val), unit()));
  const demoChip = (x) => x && x.isDemo ? ' <span class="chip-demo">Contoh</span>' : '';
  const vehicleById = (id) => state.vehicles.find((v) => v.id === id);
  const activeVehicle = () => vehicleById(state.settings.motorAktif) || state.vehicles[0] || null;
  const vehicleDesc = (v) => [v.merek, v.model, v.tahun].filter(Boolean).join(' ') || D.JENIS_LABEL[v.jenis] || 'Motor';
  const hasDemo = () => state.vehicles.some((v) => v.isDemo);
  const info = (key) => '<button type="button" class="term-i" data-action="term" data-term="' + key + '" aria-label="Apa itu ' + esc(D.GLOSSARY[key].judul) + '?">' + icon('help') + '</button>';
  const term = (key, text) => '<button type="button" class="term" data-action="term" data-term="' + key + '">' + esc(text) + '</button>';
  const statusChip = (st) => { const s = L.STATUS[st]; return '<span class="status ' + s.kelas + '">' + icon(s.ikon) + s.label + '</span>'; };
  const typeOf = (sch) => D.TYPES.find((t) => t.id === sch.typeId) || null;

  function dueText(r) {
    const st = r.statusAsli || r.status;
    if (st === 'perlu') return r.alasan + '. Ketuk untuk mengatur.';
    const parts = [];
    if (st === 'lewat') {
      // Hanya sebutkan batas yang memang sudah terlewati.
      if (r.sisaKm != null && r.sisaKm <= 0) parts.push((r.sisaKm === 0 ? 'Tepat di batas ' : 'Lewat ' + dist(-r.sisaKm) + ' dari batas ') + dist(r.dueKm));
      if (r.sisaHari != null && r.sisaHari <= 0) parts.push(r.sisaHari === 0 ? 'Jatuh tempo hari ini' : 'Lewat sejak ' + L.fmtDate(r.dueDate) + ' (' + L.relDays(r.dueDate) + ')');
      return parts.join(', dan ');
    }
    if (r.sisaKm != null) parts.push(dist(r.sisaKm) + ' lagi (di ' + dist(r.dueKm) + ')');
    if (r.sisaHari != null) parts.push(L.fmtDate(r.dueDate) + ' (' + L.relDays(r.dueDate) + ')');
    return parts.join(' atau ');
  }

  function schedulesWithStatus(vehicleId) {
    return state.schedules.filter((s) => !vehicleId || s.vehicleId === vehicleId).map((s) => ({ s, r: L.scheduleStatus(state, s) }));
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
    } catch (e) {
      state = JSON.parse(before);
      toast(e.message || 'Perubahan tidak tersimpan. Coba lagi.', { type: 'err' });
      return null;
    }
    return before;
  }
  function restore(snapshot, msg) {
    state = JSON.parse(snapshot);
    try { L.save(state); } catch (e) { toast(e.message, { type: 'err' }); return; }
    render();
    toast(msg || 'Perubahan dibatalkan.');
  }

  // ---------- Toast ----------
  function toast(msg, opts) {
    opts = opts || {};
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', opts.type === 'err' ? 'alert' : 'status');
    el.innerHTML = icon(opts.type === 'err' ? 'alert' : 'check') + '<span class="msg">' + esc(msg) + '</span>' +
      (opts.undo ? '<button type="button" data-t="undo">Urungkan</button>' : '') +
      '<button type="button" data-t="close" aria-label="Tutup pesan">' + icon('x') + '</button>';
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
      '<button type="button" class="icon-btn" data-action="close-sheet" aria-label="Tutup">' + icon('x') + '</button></div>' +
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
        '<button type="button" class="btn" data-c="no">' + esc(o.cancel || 'Batal') + '</button>' +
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
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

  function navSection(parts) {
    const p = parts[0] || '';
    if (p === 'jadwal' || p === 'edukasi') return 'jadwal';
    if (p === 'riwayat' || p === 'servis') return 'riwayat';
    if (p === 'kendaraan') return 'kendaraan';
    if (p === 'pengaturan') return 'pengaturan';
    return 'beranda';
  }

  function render() {
    applyTheme();
    const route = parseRoute();
    const changed = route.key !== ui.route;
    ui.route = route.key;
    renderNav(navSection(route.parts));
    renderTopbar();
    const view = $('#view');
    if (loadError) { view.innerHTML = pageLoadError(); return; }
    const [a, b, c] = route.parts;
    // Form yang ditinggalkan tidak dipertahankan di memori (draf servis/motor baru tetap tersimpan sebagai draf).
    if (a !== 'servis' || !(b === 'baru' || c === 'edit')) ui.sf = null;
    if (a !== 'kendaraan' || !(b === 'baru' || c === 'edit')) ui.vf = null;
    let html;
    try {
      if (!a) html = state.vehicles.length ? pageHome() : pageOnboarding();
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
      else html = pageNotFound();
    } catch (e) {
      console.error(e);
      html = '<div class="state-block">' + icon('alert').replace('<svg', '<svg class="big-ico"') +
        '<h2>Halaman gagal ditampilkan</h2><p>Terjadi kesalahan saat menyiapkan halaman ini. Kembali ke Beranda, lalu coba lagi. Jika terus terjadi, ekspor cadangan di Pengaturan.</p>' +
        '<a class="btn primary" href="#/">Ke Beranda</a></div>';
    }
    if (ui.memoryOnly) html = '<div class="note warn no-print" style="margin:8px 0 12px">' + icon('alert') + '<span>Penyimpanan browser tidak tersedia di sini, jadi data hanya bertahan sampai halaman ditutup. Buka MotoPit di browser biasa agar data tersimpan.</span></div>' + html;
    view.innerHTML = html;
    afterRender(route);
    if (changed) { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
  }

  function renderNav(active) {
    const items = [
      ['beranda', '#/', 'home', 'Beranda'],
      ['jadwal', '#/jadwal', 'calendar', 'Jadwal'],
      ['riwayat', '#/riwayat', 'history', 'Riwayat'],
      ['kendaraan', '#/kendaraan', 'moto', 'Kendaraan'],
      ['pengaturan', '#/pengaturan', 'settings', 'Pengaturan']
    ];
    $('#nav').innerHTML = '<div class="nav-brand">' + LOGO + '<span>Moto<span class="pit">Pit</span></span></div>' + items.map((i) =>
      '<a href="' + i[1] + '"' + (i[0] === active ? ' aria-current="page"' : '') + '>' + icon(i[2]) + '<span>' + i[3] + '</span></a>').join('');
  }

  function renderTopbar() {
    const v = state && activeVehicle();
    const n = state ? attentionCount() : 0;
    $('#topbar').innerHTML = '<div class="brand">' + LOGO + '<span class="brand-txt">Moto<span class="pit">Pit</span></span></div><div class="spacer"></div>' +
      (v ? '<button type="button" class="btn small ghost" data-action="pick-vehicle" aria-label="Ganti motor. Motor dipilih: ' + esc(v.nama) + '">' + icon('moto') + '<span>' + esc(v.nama) + '</span>' + icon('down') + '</button>' : '') +
      (v ? '<a class="btn small ghost" href="#/" aria-label="' + (n ? n + ' servis perlu perhatian' : 'Tidak ada servis yang perlu perhatian') + '">' + icon('bell') + '<span class="num">' + n + '</span></a>' : '');
  }

  // ---------- Tema ----------
  function applyTheme() {
    const t = state ? state.settings.tema : 'sistem';
    const dark = t === 'gelap' || (t === 'sistem' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'gelap' : 'terang';
    document.documentElement.dataset.teks = (state && state.settings.ukuranTeks) || 'normal';
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#1D2029' : '#E6DAC4';
  }

  // =====================================================================
  // HALAMAN
  // =====================================================================

  function pageLoadError() {
    return '<div class="state-block">' + icon('alert').replace('<svg', '<svg class="big-ico"') +
      '<h1>Data tidak bisa dibaca</h1><p>Data MotoPit di perangkat ini rusak atau penyimpanan browser diblokir (' + esc(loadError.pesan) + ').</p>' +
      '<div class="btn-row" style="max-width:480px;width:100%">' +
      (loadError.raw ? '<button class="btn" data-action="download-raw">' + icon('download') + 'Unduh data mentah</button>' : '') +
      '<button class="btn danger" data-action="reset-broken">' + icon('trash') + 'Mulai dari awal</button></div>' +
      '<p class="small">Unduh data mentah dulu bila ingin menyelamatkan catatan Anda. "Mulai dari awal" menghapus data yang rusak.</p></div>';
  }

  function pageNotFound() {
    return '<div class="state-block">' + icon('help').replace('<svg', '<svg class="big-ico"') + '<h1>Halaman tidak ditemukan</h1><p>Alamat ini tidak ada di MotoPit. Gunakan menu untuk berpindah halaman.</p><a class="btn primary" href="#/">Ke Beranda</a></div>';
  }

  // ---------- Onboarding ----------
  function pageOnboarding() {
    return '<div class="onb">' +
      '<div class="dash"><img class="onb-logo" src="' + LOGO_FULL + '" alt="Logo MotoPit" width="140" height="140"><h1>Catat servis motor, tahu kapan servis berikutnya.</h1>' +
      '<p>MotoPit menyimpan riwayat servis dan menghitung jadwal dari odometer serta tanggal. Data tersimpan di perangkat ini, tanpa akun.</p></div>' +
      '<ul class="points">' +
      '<li>' + icon('gauge') + '<span>Masukkan odometer sesekali. MotoPit tidak terhubung ke motor, jadi angkanya Anda yang perbarui.</span></li>' +
      '<li>' + icon('calendar') + '<span>Atur interval tiap perawatan sesuai buku manual atau saran bengkel Anda.</span></li>' +
      '<li>' + icon('bell') + '<span>Lihat mana yang sudah lewat, segera, atau masih aman.</span></li></ul>' +
      '<div class="btn-row"><a class="btn primary" href="#/kendaraan/baru">' + icon('plus') + 'Tambah motor</a>' +
      '<button type="button" class="btn" data-action="load-demo">' + icon('book') + 'Mulai dengan contoh</button></div>' +
      '<p class="muted small">Data contoh diberi label <span class="chip-demo">Contoh</span> dan bisa dihapus kapan saja dari Beranda atau Pengaturan.</p></div>';
  }

  // ---------- Beranda ----------
  function odoDigits(km) {
    const n = Math.max(0, Math.round(L.toDisplay(km, unit())));
    const s = String(n).padStart(6, '0');
    const lead = s.length - String(n).length;
    return '<div class="odo" aria-label="Odometer ' + L.fmtNum(n) + ' ' + unitLabel() + '" role="img">' +
      s.split('').map((d, i) => '<span class="d' + (i < lead ? ' lead' : '') + '" aria-hidden="true">' + d + '</span>').join('') +
      '<span class="unit" aria-hidden="true">' + unitLabel() + '</span></div>';
  }

  function scheduleRow(x, v) {
    return '<a class="row" href="#/jadwal/' + x.s.id + '"><div class="main">' +
      '<div class="title">' + esc(x.s.nama) + demoChip(x.s) + '</div>' +
      '<div class="meta">' + (v ? esc(v.nama) + ': ' : '') + esc(dueText(x.r)) + '</div>' +
      (x.r.status !== 'perlu' ? '<div class="bar ' + L.STATUS[x.r.status].kelas + '" aria-hidden="true"><i style="width:' + Math.round(x.r.progres * 100) + '%"></i></div>' : '') +
      '</div><div class="end">' + statusChip(x.r.status) + '</div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>';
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

    let h = '';
    if (hasDemo()) {
      h += '<div class="note no-print" style="margin:8px 0 16px">' + icon('info') + '<div>Anda sedang melihat <strong>data contoh</strong> (simulasi), ditandai label <span class="chip-demo">Contoh</span>. ' +
        '<div class="btn-row"><button type="button" class="btn small" data-action="clear-demo">' + icon('trash') + 'Hapus data contoh</button></div></div></div>';
    }
    h += '<div class="home-grid"><div>';
    h += '<section class="dash" aria-labelledby="dash-name"><div class="dash-top"><div><div class="dash-name" id="dash-name">' + esc(v.nama) + demoChip(v) + '</div>' +
      '<div class="dash-sub">' + esc(vehicleDesc(v)) + (v.plat ? ' (' + esc(v.plat) + ')' : '') + '</div></div>' + (v.foto ? '<img class="dash-photo" src="' + esc(v.foto) + '" alt="Foto ' + esc(v.nama) + '">' : '') + '</div>' +
      '<div class="label">' + icon('gauge').replace('<svg', '<svg width="18" height="18"') + 'Odometer terakhir</div>' + odoDigits(v.odometer) +
      '<div class="dash-sub">Diperbarui ' + (v.odometerAt ? L.fmtDate(v.odometerAt) + ' (' + L.relDays(v.odometerAt) + ')' : 'belum pernah') + '</div>' +
      (stale ? '<div class="dash-note" role="note">' + icon('clock') + '<span>Odometer belum diperbarui selama ' + staleDays + ' hari. Perbarui agar jadwal berbasis kilometer tetap tepat.</span></div>' : '') +
      '<div class="btn-row"><a class="btn primary" href="#/servis/baru">' + icon('wrench') + 'Catat servis</a>' +
      '<button type="button" class="btn" data-action="odometer" data-id="' + v.id + '">' + icon('gauge') + 'Perbarui odometer</button></div></section>';

    h += '<div class="vpicker" role="group" aria-label="Pilih motor">' + state.vehicles.map((x) => {
      const n = schedulesWithStatus(x.id).filter((y) => y.r.status === 'lewat' || y.r.status === 'segera').length;
      return '<button type="button" class="vcard" data-action="select-vehicle" data-id="' + x.id + '" aria-pressed="' + (x.id === v.id) + '">' +
        (x.foto ? '<img class="vc-photo" src="' + esc(x.foto) + '" alt="">' : '') + '<span class="vc-name">' + esc(x.nama) + demoChip(x) + '</span><span class="muted small">' + esc(vehicleDesc(x)) + '</span>' +
        (x.id === v.id ? '<span class="vc-sel">' + icon('check') + 'Dipilih</span>' : '<span class="small muted">' + (n ? n + ' perlu perhatian' : 'Tidak ada yang mendesak') + '</span>') + '</button>';
    }).join('') + '<a class="vcard add" href="#/kendaraan/baru">' + icon('plus') + 'Tambah motor</a></div>';
    h += '</div><div>';

    h += '<section class="section" id="perhatian"><div class="section-head"><h2>Perlu perhatian</h2><a class="small" href="#/jadwal">Semua jadwal</a></div>';
    if (perhatian.length) h += '<div class="list">' + perhatian.map((x) => scheduleRow(x)).join('') + '</div>';
    else if (all.length) h += '<div class="note">' + icon('check') + '<span>Tidak ada servis yang sudah lewat atau segera jatuh tempo untuk ' + esc(v.nama) + '.</span></div>';
    else h += '<div class="note">' + icon('info') + '<div>Belum ada jadwal perawatan untuk motor ini.<div class="btn-row"><a class="btn small" href="#/jadwal">' + icon('plus') + 'Atur jadwal</a></div></div></div>';
    if (otherAttention.length) {
      h += '<p class="small muted" style="margin-top:8px">Motor lain: ' + otherAttention.length + ' servis perlu perhatian. Ketuk kartu motornya untuk berpindah.</p>';
    }
    h += '</section>';

    if (terdekat.length) h += '<section class="section"><h2>Jadwal terdekat</h2><div class="list">' + terdekat.map((x) => scheduleRow(x)).join('') + '</div></section>';
    if (perlu.length) h += '<section class="section"><h2>Perlu dijadwalkan</h2><p class="muted small" style="margin:-4px 0 10px">Isi kapan terakhir diservis agar MotoPit bisa menghitung jadwal berikutnya.</p><div class="list">' + perlu.map((x) => scheduleRow(x)).join('') + '</div></section>';

    h += '<section class="section">' + notifSummary() + '</section>';
    h += '</div></div>';
    return h;
  }

  function notifSummary() {
    const s = notifSupport();
    let t;
    if (s === 'unsupported') t = 'Browser ini tidak mendukung notifikasi perangkat. Pengingat tetap tampil di Beranda setiap kali Anda membuka MotoPit.';
    else if (s === 'denied') t = 'Notifikasi perangkat diblokir di browser. Pengingat tetap tampil di Beranda.';
    else if (s === 'granted' && state.settings.notifAktif) t = 'Notifikasi perangkat aktif. Muncul setelah pukul ' + esc(state.settings.notifJam) + ' saat MotoPit dibuka.';
    else t = 'Notifikasi perangkat belum aktif. Pengingat hanya tampil di Beranda.';
    return '<div class="note">' + icon(s === 'granted' && state.settings.notifAktif ? 'bell' : 'bellOff') + '<div>' + t + ' <a href="#/pengaturan#pengingat">Atur pengingat</a></div></div>';
  }

  // ---------- Jadwal ----------
  function vehicleSwitcher(currentId) {
    if (state.vehicles.length < 2) return '';
    return '<div class="choices" role="radiogroup" aria-label="Motor" style="margin-bottom:14px">' + state.vehicles.map((v) =>
      '<label class="choice"><input type="radio" name="sw-vehicle" data-action-change="select-vehicle" value="' + v.id + '"' + (v.id === currentId ? ' checked' : '') + '><span>' + icon('check') + esc(v.nama) + '</span></label>').join('') + '</div>';
  }

  function pageSchedules() {
    const v = activeVehicle();
    if (!v) return emptyNoVehicle('Jadwal perawatan');
    const all = schedulesWithStatus(v.id).sort(byUrgency);
    let h = '<div class="page-head"><div><h1>Jadwal perawatan</h1><p>' + esc(v.nama) + ': odometer ' + dist(v.odometer) + '</p></div>' +
      '<button type="button" class="btn primary" data-action="add-schedule">' + icon('plus') + 'Tambah perawatan</button></div>';
    h += vehicleSwitcher(v.id);
    h += '<div class="note" style="margin-bottom:16px">' + icon('book') + '<span>Interval di sini adalah pengaturan Anda, bukan aturan untuk semua motor. Sesuaikan dengan buku manual motor atau saran bengkel. ' +
      'Istilah: ' + term('interval', 'interval') + ', ' + term('ambang', 'ambang pengingat') + '. <a href="#/edukasi">Panduan perawatan</a></span></div>';
    if (!all.length) {
      return h + '<div class="state-block">' + icon('calendar').replace('<svg', '<svg class="big-ico"') + '<h2>Belum ada jadwal</h2><p>Pilih perawatan yang ingin Anda lacak, misalnya ganti oli mesin atau pemeriksaan rem.</p>' +
        '<button type="button" class="btn primary" data-action="add-schedule">' + icon('plus') + 'Tambah perawatan</button></div>';
    }
    const groups = [['Perlu perhatian', ['lewat', 'segera']], ['Perlu dijadwalkan', ['perlu']], ['Aman', ['aman']], ['Ditunda atau dimatikan', ['tunda', 'mati']]];
    groups.forEach((g) => {
      const items = all.filter((x) => g[1].includes(x.r.status));
      if (items.length) h += '<h2 class="group-label">' + g[0] + ' (' + items.length + ')</h2><div class="list">' + items.map((x) => scheduleRow(x)).join('') + '</div>';
    });
    return h;
  }

  function emptyNoVehicle(title) {
    return '<div class="page-head"><h1>' + title + '</h1></div><div class="state-block">' + icon('moto').replace('<svg', '<svg class="big-ico"') +
      '<h2>Belum ada motor</h2><p>Tambahkan motor dulu, atau coba MotoPit dengan data contoh.</p><div class="btn-row" style="width:100%;max-width:440px">' +
      '<a class="btn primary" href="#/kendaraan/baru">' + icon('plus') + 'Tambah motor</a><button class="btn" type="button" data-action="load-demo">Mulai dengan contoh</button></div></div>';
  }

  function openAddSchedule() {
    const v = activeVehicle();
    const existing = state.schedules.filter((s) => s.vehicleId === v.id).map((s) => s.typeId);
    const avail = D.TYPES.filter((t) => !existing.includes(t.id));
    const body = '<p class="muted" style="margin-bottom:12px">Untuk ' + esc(v.nama) + '. Angka interval yang terisi hanya contoh awal; ubah sesuai buku manual.</p>' +
      (avail.length ? '<div class="list">' + avail.map((t) =>
        '<button type="button" class="row" data-action="create-schedule" data-type="' + t.id + '"><div class="main"><div class="title">' + esc(t.nama) + '</div>' +
        '<div class="meta">' + (t.cocok(v) ? 'Contoh awal: ' + exampleInterval(t) : 'Biasanya tidak diperlukan untuk motor jenis ini') + '</div></div>' + icon('plus').replace('<svg', '<svg class="chev"') + '</button>').join('') + '</div>'
        : '<p class="muted">Semua jenis bawaan sudah ditambahkan.</p>') +
      '<form data-form="custom-schedule" class="form" style="margin-top:18px" novalidate><div class="field"><label for="cs-nama">Atau buat jenis sendiri</label>' +
      '<input type="text" id="cs-nama" name="nama" placeholder="Misal: Ganti lampu depan" maxlength="60"></div>' +
      '<button class="btn" type="submit">' + icon('plus') + 'Tambah jenis ini</button></form>';
    openSheet('Tambah perawatan', body);
  }
  function exampleInterval(t) {
    const p = [];
    if (t.contohKm) p.push('tiap ' + dist(t.contohKm));
    if (t.contohBulan) p.push('tiap ' + t.contohBulan + ' bulan');
    return p.join(' atau ') || 'atur sendiri';
  }
  function newSchedule(v, typeId, nama, startNow) {
    const t = D.TYPES.find((x) => x.id === typeId);
    return {
      id: L.uid(), vehicleId: v.id, typeId: t ? t.id : 'custom', nama: nama || (t ? t.nama : 'Perawatan'),
      intervalKm: t ? t.contohKm : null, intervalBulan: t ? t.contohBulan : 6,
      lastKm: startNow ? v.odometer : null, lastDate: startNow ? L.todayISO() : null,
      ingatKm: 300, ingatHari: 7, aktif: true, tundaSampai: null, catatan: '', isDemo: !!v.isDemo
    };
  }

  function pageScheduleDetail(id) {
    const s = state.schedules.find((x) => x.id === id);
    if (!s) return '<div class="state-block"><h1>Jadwal tidak ditemukan</h1><p>Jadwal ini mungkin sudah dihapus.</p><a class="btn primary" href="#/jadwal">Ke daftar jadwal</a></div>';
    const v = vehicleById(s.vehicleId);
    const r = L.scheduleStatus(state, s);
    const t = typeOf(s);
    const dasar = s.intervalKm && s.intervalBulan ? 'keduanya' : s.intervalKm ? 'km' : 'waktu';
    const fromService = r.last && r.last.sumber === 'servis' ? state.services.find((x) => x.id === r.last.serviceId) : null;
    const dispNum = (km) => km == null ? '' : Math.round(L.toDisplay(km, unit()));

    let h = '<div class="page-head"><div><a class="btn small ghost" href="#/jadwal" style="margin-left:-10px">' + icon('back') + 'Jadwal</a>' +
      '<h1 style="margin-top:6px">' + esc(s.nama) + demoChip(s) + '</h1><p>' + esc(v ? v.nama : '') + '</p></div>' + statusChip(r.status) + '</div>';
    h += '<div class="note' + (r.status === 'lewat' ? ' err' : r.status === 'segera' ? ' warn' : '') + '" style="margin-bottom:12px">' + icon(L.STATUS[r.status].ikon) + '<span>' +
      (r.status === 'mati' ? 'Pengingat untuk perawatan ini dimatikan. ' : r.status === 'tunda' ? 'Pengingat ditunda sampai ' + L.fmtDate(s.tundaSampai) + '. ' : '') +
      esc(dueText(Object.assign({}, r, { status: r.statusAsli }))) + '</span></div>';
    h += '<div class="btn-row no-print" style="margin-bottom:8px"><a class="btn primary" href="#/servis/baru?item=' + s.id + '">' + icon('check') + 'Tandai selesai</a>' +
      '<button type="button" class="btn" data-action="snooze" data-id="' + s.id + '">' + icon('pause') + (s.tundaSampai && s.tundaSampai > L.todayISO() ? 'Ubah penundaan' : 'Tunda') + '</button></div>';

    h += '<form class="form section" data-form="schedule" data-id="' + s.id + '" novalidate>';
    h += '<div class="field"><label for="f-nama">Nama perawatan</label><input type="text" id="f-nama" name="nama" value="' + esc(s.nama) + '" maxlength="60" required></div>';
    h += '<div class="field" data-field="dasar"><div class="lbl">Ingatkan berdasarkan ' + info('interval') + '</div><div class="choices" role="radiogroup" aria-label="Dasar pengingat">' +
      [['km', 'Jarak tempuh'], ['waktu', 'Waktu'], ['keduanya', 'Keduanya (mana yang lebih dulu)']].map((o) =>
        '<label class="choice"><input type="radio" name="dasar" value="' + o[0] + '"' + (dasar === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div></div>';
    h += '<div class="grid-2"><div class="field" id="wrap-km"><label for="f-ikm">Setiap</label><div class="input-unit"><input type="number" inputmode="numeric" min="1" id="f-ikm" name="intervalKm" value="' + dispNum(s.intervalKm) + '"><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field" id="wrap-bln"><label for="f-ibln">Setiap</label><div class="input-unit"><input type="number" inputmode="numeric" min="1" max="120" id="f-ibln" name="intervalBulan" value="' + (s.intervalBulan || '') + '"><span>bulan</span></div></div></div>';
    if (t) h += '<p class="small muted" style="margin-top:-6px">Contoh awal di MotoPit: ' + exampleInterval(t) + '. Ini bukan anjuran pabrikan; ikuti buku manual atau saran bengkel untuk motor Anda.</p>';

    h += '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="lbl" style="font-weight:650;margin-bottom:6px">Servis terakhir (isi manual)</legend>' +
      '<div class="grid-2"><div class="field"><label for="f-lkm" class="small">Odometer saat itu</label><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="f-lkm" name="lastKm" value="' + dispNum(s.lastKm) + '"><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field"><label for="f-ldate" class="small">Tanggal</label><input type="date" id="f-ldate" name="lastDate" max="' + L.todayISO() + '" value="' + (s.lastDate || '') + '"></div></div>' +
      '<p class="hint small muted">' + (fromService ? 'Catatan servis terbaru dipakai otomatis: ' + L.fmtDate(fromService.date) + ' di ' + dist(fromService.odometer) + '. <a href="#/servis/' + fromService.id + '">Lihat catatan</a>' : 'Jika Anda tidak ingat, kosongkan. MotoPit juga memakai catatan servis yang Anda simpan.') + '</p></fieldset>';

    h += '<div class="field"><div class="lbl">Ingatkan lebih awal ' + info('ambang') + '</div><div class="grid-2">' +
      '<div class="input-unit"><input type="number" inputmode="numeric" min="0" name="ingatKm" aria-label="Ingatkan sebelum, dalam ' + unitLabel() + '" value="' + dispNum(s.ingatKm) + '"><span>' + unitLabel() + '</span></div>' +
      '<div class="input-unit"><input type="number" inputmode="numeric" min="0" max="90" name="ingatHari" aria-label="Ingatkan sebelum, dalam hari" value="' + (s.ingatHari == null ? '' : s.ingatHari) + '"><span>hari</span></div></div>' +
      '<p class="hint">Status berubah menjadi "Segera" saat sisa jarak atau waktu mencapai angka ini.</p></div>';
    h += '<label class="switch"><span><strong>Pengingat aktif</strong><br><span class="small muted">Matikan jika Anda tidak ingin diingatkan untuk perawatan ini.</span></span><input type="checkbox" name="aktif"' + (s.aktif ? ' checked' : '') + '></label>';
    h += '<div class="field"><label for="f-cat">Catatan dan rekomendasi <span class="opt">(opsional)</span></label><textarea id="f-cat" name="catatan" maxlength="600" placeholder="Misal: saran bengkel pakai oli SAE 10W-30">' + esc(s.catatan) + '</textarea></div>';
    h += '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + 'Simpan perubahan</button></div></form>';

    if (t) h += '<section class="section"><details class="disclosure edu"><summary>' + icon('book').replace('<svg', '<svg width="20" height="20" style="margin-right:8px"') + 'Tentang ' + esc(t.nama.toLowerCase()) + '</summary>' + eduBody(t) + '</details></section>';
    h += '<section class="section"><button type="button" class="btn danger block" data-action="delete-schedule" data-id="' + s.id + '">' + icon('trash') + 'Hapus jadwal ini</button>' +
      '<p class="small muted" style="margin-top:6px">Catatan servis yang sudah ada tidak ikut terhapus.</p></section>';
    return h;
  }

  function eduBody(t) {
    const li = (arr) => '<ul>' + arr.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    return '<div style="padding-bottom:12px"><p>' + esc(t.ringkas) + '</p><h3>Yang biasanya diperiksa</h3>' + li(t.diperiksa) +
      '<h3>Tanda umum yang perlu diperhatikan</h3>' + li(t.tanda) + '<h3>Kapan ke bengkel</h3><p>' + esc(t.bengkel) + '</p>' +
      '<p class="note" style="margin-top:14px">' + icon('info') + '<span>Informasi umum, bukan rekomendasi pabrikan dan bukan diagnosis kerusakan. Untuk kepastian, periksakan motor ke mekanik.</span></p></div>';
  }

  function pageEducation(typeId) {
    const t = typeId && D.TYPES.find((x) => x.id === typeId);
    if (t) return '<div class="page-head"><div><a class="btn small ghost" href="#/edukasi" style="margin-left:-10px">' + icon('back') + 'Panduan</a><h1 style="margin-top:6px">' + esc(t.nama) + '</h1></div></div><div class="edu">' + eduBody(t) + '</div>';
    return '<div class="page-head"><div><a class="btn small ghost" href="#/jadwal" style="margin-left:-10px">' + icon('back') + 'Jadwal</a><h1 style="margin-top:6px">Panduan perawatan</h1>' +
      '<p>Penjelasan singkat dan umum. Rekomendasi khusus untuk motor Anda ada di buku manual atau dari bengkel.</p></div></div>' +
      '<div class="list">' + D.TYPES.map((x) => '<a class="row" href="#/edukasi/' + x.id + '"><div class="main"><div class="title">' + esc(x.nama) + '</div><div class="meta">' + esc(x.ringkas) + '</div></div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>').join('') + '</div>' +
      '<section class="section"><h2>Istilah</h2><div class="list">' + Object.keys(D.GLOSSARY).map((k) => '<div class="row" style="cursor:default"><div class="main"><div class="title">' + esc(D.GLOSSARY[k].judul) + '</div><div class="meta">' + esc(D.GLOSSARY[k].isi) + '</div></div></div>').join('') + '</div></section>';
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
    if (!state.vehicles.length) return emptyNoVehicle('Riwayat servis');
    const f = ui.filters;
    const jenis = Array.from(new Set(state.services.flatMap((s) => s.items.map((i) => i.nama)))).sort();
    const bengkel = Array.from(new Set(state.services.map((s) => s.bengkel).filter(Boolean))).sort();
    const opt = (val, label, cur) => '<option value="' + esc(val) + '"' + (val === cur ? ' selected' : '') + '>' + esc(label) + '</option>';

    let h = '<div class="print-only"><h1>Laporan servis MotoPit</h1><p>Dibuat ' + L.fmtDate(L.todayISO()) + '. Total hanya mencakup catatan yang tersimpan di MotoPit.</p></div>';
    h += '<div class="page-head no-print"><div><h1>Riwayat servis</h1><p>' + state.services.length + ' catatan tersimpan</p></div>' +
      '<a class="btn primary" href="#/servis/baru">' + icon('plus') + 'Catat servis</a></div>';
    if (!state.services.length) {
      return h + '<div class="state-block">' + icon('history').replace('<svg', '<svg class="big-ico"') + '<h2>Belum ada catatan servis</h2><p>Setiap servis yang Anda catat akan muncul di sini, lengkap dengan biaya dan bengkelnya.</p>' +
        '<a class="btn primary" href="#/servis/baru">' + icon('wrench') + 'Catat servis</a></div>';
    }
    h += '<div class="no-print"><div class="field" style="margin-bottom:10px"><label class="sr" for="q">Cari catatan</label><div class="input-unit"><input type="search" id="q" data-filter="q" placeholder="Cari bengkel, suku cadang, atau catatan" value="' + esc(f.q) + '"><span>' + icon('search').replace('<svg', '<svg width="20" height="20"') + '</span></div></div>' +
      '<details class="disclosure"' + (filterActive() || ui.filterOpen ? ' open' : '') + '><summary>Filter' + (filterActive() ? ' (aktif)' : '') + '</summary><div class="filters" style="padding-bottom:14px">' +
      '<div class="field"><label for="f-motor">Motor</label><select id="f-motor" data-filter="motor">' + opt('all', 'Semua motor', f.motor) + state.vehicles.map((v) => opt(v.id, v.nama + (v.isDemo ? ' (contoh)' : ''), f.motor)).join('') + '</select></div>' +
      '<div class="field"><label for="f-jenis">Jenis servis</label><select id="f-jenis" data-filter="jenis">' + opt('all', 'Semua jenis', f.jenis) + jenis.map((j) => opt(j, j, f.jenis)).join('') + '</select></div>' +
      '<div class="field"><label for="f-dari">Dari tanggal</label><input type="date" id="f-dari" data-filter="dari" value="' + f.dari + '"></div>' +
      '<div class="field"><label for="f-sampai">Sampai tanggal</label><input type="date" id="f-sampai" data-filter="sampai" value="' + f.sampai + '"></div>' +
      '<div class="field wide"><label for="f-bengkel">Bengkel</label><select id="f-bengkel" data-filter="bengkel">' + opt('all', 'Semua bengkel', f.bengkel) + bengkel.map((b) => opt(b, b, f.bengkel)).join('') + '</select></div>' +
      '<div class="wide btn-row"><button type="button" class="btn small" data-action="period" data-p="30">30 hari terakhir</button><button type="button" class="btn small" data-action="period" data-p="year">Tahun ini</button><button type="button" class="btn small" data-action="reset-filter">Reset filter</button></div>' +
      '</div></details>' +
      '<div class="section-head" style="margin-top:16px"><div class="seg" role="group" aria-label="Tampilan">' +
      '<button type="button" data-action="hview" data-v="daftar" aria-pressed="' + (ui.riwayatView === 'daftar') + '">' + icon('list') + 'Daftar</button>' +
      '<button type="button" data-action="hview" data-v="linimasa" aria-pressed="' + (ui.riwayatView === 'linimasa') + '">' + icon('timeline') + 'Linimasa</button></div>' +
      '<div class="btn-row" style="flex:0 1 auto"><button type="button" class="icon-btn" data-action="export-csv" aria-label="Ekspor CSV" title="Ekspor CSV">' + icon('download') + '</button>' +
      '<button type="button" class="icon-btn" data-action="print" aria-label="Cetak atau simpan PDF" title="Cetak / simpan PDF">' + icon('printer') + '</button>' +
      '<button type="button" class="icon-btn" data-action="share" aria-label="Bagikan ringkasan" title="Bagikan ringkasan">' + icon('share') + '</button></div></div></div>';
    h += '<div id="history-results">' + historyResults() + '</div>';
    return h;
  }
  const filterActive = () => { const f = ui.filters; return f.motor !== 'all' || f.jenis !== 'all' || f.bengkel !== 'all' || f.dari || f.sampai; };

  function historyResults() {
    const list = filteredServices();
    if (!list.length) {
      return '<div class="state-block">' + icon('search').replace('<svg', '<svg class="big-ico"') + '<h2>Tidak ada catatan yang cocok</h2><p>Ubah kata pencarian atau filter untuk melihat catatan lain.</p>' +
        '<button type="button" class="btn" data-action="reset-filter">Reset filter dan pencarian</button></div>';
    }
    const total = list.reduce((a, s) => a + (Number(s.biaya) || 0), 0);
    const tanpaBiaya = list.filter((s) => !s.biaya).length;
    let h = '<div class="totals" style="margin-top:14px"><div class="total-box"><div class="k">Total biaya tercatat</div><div class="v">' + L.fmtRp(total) + '</div></div>' +
      '<div class="total-box"><div class="k">Jumlah servis</div><div class="v">' + list.length + '</div></div>' +
      '<div class="total-box"><div class="k">Rata-rata per servis</div><div class="v">' + L.fmtRp(total / list.length) + '</div></div></div>';
    h += '<p class="small muted" style="margin-top:8px">Total hanya mencakup catatan yang tersimpan di MotoPit' + (tanpaBiaya ? '; ' + tanpaBiaya + ' catatan tanpa biaya dihitung Rp0' : '') + '.' + (list.some((s) => s.isDemo) ? ' Termasuk data contoh.' : '') + '</p>';

    if (ui.riwayatView === 'daftar') {
      h += '<div class="list section">' + list.map((s) => {
        const v = vehicleById(s.vehicleId);
        return '<a class="row" href="#/servis/' + s.id + '"><div class="main"><div class="title">' + esc(s.items.map((i) => i.nama).join(', ')) + demoChip(s) + '</div>' +
          '<div class="meta">' + L.fmtDate(s.date) + ' di ' + dist(s.odometer) + (v ? ', ' + esc(v.nama) : '') + (s.bengkel ? ', ' + esc(s.bengkel) : '') + '</div></div>' +
          '<div class="end num">' + (s.biaya ? L.fmtRp(s.biaya) : '<span class="muted small">Tanpa biaya</span>') + '</div>' + icon('chev').replace('<svg', '<svg class="chev"') + '</a>';
      }).join('') + '</div>';
    } else {
      h += '<div class="timeline section">';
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
    const perMotor = {};
    list.forEach((s) => { perMotor[s.vehicleId] = (perMotor[s.vehicleId] || 0) + (Number(s.biaya) || 0); });
    h += '<section class="section"><h2>Biaya per motor</h2><div class="list"><table class="tbl"><thead><tr><th>Motor</th><th class="r">Servis</th><th class="r">Total</th></tr></thead><tbody>' +
      Object.keys(perMotor).map((id) => { const v = vehicleById(id); return '<tr><td>' + esc(v ? v.nama : 'Motor terhapus') + (v && v.isDemo ? ' <span class="chip-demo">Contoh</span>' : '') + '</td><td class="r">' + list.filter((s) => s.vehicleId === id).length + '</td><td class="r">' + L.fmtRp(perMotor[id]) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>';

    // Per bulan, termasuk bulan tanpa catatan
    const start = (ui.filters.dari || list[list.length - 1].date).slice(0, 7);
    const end = (ui.filters.sampai || L.todayISO()).slice(0, 7);
    const months = [];
    let cur = start + '-01';
    while (cur.slice(0, 7) <= end && months.length < 120) { months.push(cur.slice(0, 7)); cur = L.addMonths(cur, 1); }
    const shown = months.slice(-24).reverse();
    const kosong = shown.filter((m) => !list.some((s) => s.date.startsWith(m))).length;
    h += '<section class="section"><h2>Biaya per bulan</h2>' +
      (kosong ? '<p class="small muted" style="margin-bottom:8px">' + kosong + ' bulan belum punya catatan. Bila Anda servis di bulan itu tetapi tidak mencatatnya, totalnya belum lengkap.</p>' : '') +
      '<div class="list"><table class="tbl"><thead><tr><th>Bulan</th><th class="r">Servis</th><th class="r">Total</th></tr></thead><tbody>' +
      shown.map((m) => {
        const ms = list.filter((s) => s.date.startsWith(m));
        const label = L.fmtDate(m + '-01', { month: 'long', year: 'numeric' });
        if (!ms.length) return '<tr class="empty"><td>' + label + '</td><td class="r">0</td><td class="r">Belum ada catatan</td></tr>';
        return '<tr><td>' + label + '</td><td class="r">' + ms.length + '</td><td class="r">' + L.fmtRp(ms.reduce((a, s) => a + (Number(s.biaya) || 0), 0)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (months.length > 24 ? '<p class="small muted" style="margin-top:6px">Menampilkan 24 bulan terakhir dari rentang ini.</p>' : '') + '</section>';
    return h;
  }

  // ---------- Detail servis ----------
  function pageServiceDetail(id) {
    const s = state.services.find((x) => x.id === id);
    if (!s) return '<div class="state-block"><h1>Catatan tidak ditemukan</h1><p>Catatan ini mungkin sudah dihapus.</p><a class="btn primary" href="#/riwayat">Ke riwayat</a></div>';
    const v = vehicleById(s.vehicleId);
    let h = '<div class="page-head"><div><a class="btn small ghost" href="#/riwayat" style="margin-left:-10px">' + icon('back') + 'Riwayat</a>' +
      '<h1 style="margin-top:6px">Servis ' + L.fmtDate(s.date, { day: 'numeric', month: 'long', year: 'numeric' }) + demoChip(s) + '</h1><p>' + esc(v ? v.nama : 'Motor terhapus') + '</p></div></div>';
    h += '<div class="tags" style="margin-bottom:16px">' + s.items.map((i) => '<span class="tag">' + esc(i.nama) + '</span>').join('') + '</div>';
    h += '<dl class="kv"><dt>Odometer</dt><dd class="num">' + dist(s.odometer) + '</dd><dt>Bengkel</dt><dd>' + (esc(s.bengkel) || '<span class="muted">Tidak dicatat</span>') + '</dd>' +
      '<dt>Biaya</dt><dd class="num">' + (s.biaya ? L.fmtRp(s.biaya) : '<span class="muted">Tidak dicatat</span>') + '</dd>' +
      '<dt>Suku cadang</dt><dd>' + (esc(s.suku) || '<span class="muted">Tidak dicatat</span>') + '</dd>' +
      '<dt>Catatan</dt><dd style="font-weight:400">' + (esc(s.catatan) || '<span class="muted">Tidak ada</span>') + '</dd></dl>';
    if (s.foto && s.foto.length) h += '<section class="section"><h2>Foto</h2><div class="photos">' + s.foto.map((f, i) => '<a class="photo" href="' + f + '" target="_blank" rel="noopener"><img src="' + f + '" alt="Foto ' + (i + 1) + ' untuk servis ini"></a>').join('') + '</div></section>';

    // Jadwal berikutnya yang terkait
    const linked = s.items.filter((i) => i.scheduleId).map((i) => state.schedules.find((x) => x.id === i.scheduleId)).filter(Boolean);
    if (linked.length) {
      h += '<section class="section"><h2>Jadwal berikutnya</h2><div class="list">' + linked.map((sc) => scheduleRow({ s: sc, r: L.scheduleStatus(state, sc) })).join('') + '</div></section>';
    }
    h += '<section class="section btn-row no-print"><a class="btn" href="#/servis/' + s.id + '/edit">' + icon('edit') + 'Ubah catatan</a>' +
      '<button type="button" class="btn danger" data-action="delete-service" data-id="' + s.id + '">' + icon('trash') + 'Hapus catatan</button></section>';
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
    if (!state.vehicles.length) return emptyNoVehicle('Catat servis');
    const key = id ? 'edit:' + id : 'new' + (query.item ? ':' + query.item : '');
    if (!ui.sf || ui.sf.key !== key) {
      ui.restoredDraft = false;
      ui.sf = initServiceForm(id, query);
    }
    const f = ui.sf;
    if (!f) return '<div class="state-block"><h1>Catatan tidak ditemukan</h1><a class="btn primary" href="#/riwayat">Ke riwayat</a></div>';
    const v = vehicleById(f.vehicleId) || activeVehicle();
    const schs = state.schedules.filter((s) => s.vehicleId === v.id);
    const bengkelList = Array.from(new Set(state.services.map((s) => s.bengkel).filter(Boolean)));

    let h = '<div class="page-head"><div><a class="btn small ghost" href="' + (id ? '#/servis/' + id : '#/') + '" style="margin-left:-10px">' + icon('back') + 'Kembali</a>' +
      '<h1 style="margin-top:6px">' + (id ? 'Ubah catatan servis' : 'Catat servis') + '</h1></div></div>';
    if (ui.restoredDraft && !id) h += '<div class="note" style="margin-bottom:14px">' + icon('info') + '<div>Draf yang belum disimpan sebelumnya dipulihkan.<div class="btn-row"><button type="button" class="btn small" data-action="discard-draft">' + icon('trash') + 'Buang draf</button></div></div></div>';

    h += '<form class="form" data-form="service" novalidate>';
    if (state.vehicles.length > 1) {
      h += '<div class="field" data-field="vehicleId"><div class="lbl">Motor</div><div class="choices" role="radiogroup" aria-label="Motor">' + state.vehicles.map((x) =>
        '<label class="choice"><input type="radio" name="vehicleId" data-bind="sf:vehicleId" data-rerender value="' + x.id + '"' + (x.id === v.id ? ' checked' : '') + '><span>' + icon('check') + esc(x.nama) + (x.isDemo ? ' (contoh)' : '') + '</span></label>').join('') + '</div></div>';
    } else {
      h += '<p class="muted">Motor: <strong>' + esc(v.nama) + '</strong></p>';
    }
    h += '<div class="field" data-field="items"><div class="lbl">Pekerjaan yang dilakukan</div>';
    if (schs.length) {
      h += '<div class="list checklist">' + schs.map((s) => '<label class="check-row"><input type="checkbox" data-toggle="sf:items" value="' + s.id + '"' + (f.items.includes(s.id) ? ' checked' : '') + '><span><span class="t">' + esc(s.nama) + '</span></span></label>').join('') + '</div>';
    } else {
      h += '<p class="hint">Motor ini belum punya jadwal perawatan. Tulis pekerjaannya di kolom berikut, atau <a href="#/jadwal">atur jadwal</a> dulu.</p>';
    }
    h += '<label for="sf-lain" class="small" style="margin-top:6px">Pekerjaan lain <span class="opt">(opsional, pisahkan dengan koma)</span></label>' +
      '<input type="text" id="sf-lain" name="lainnya" data-bind="sf:lainnya" value="' + esc(f.lainnya) + '" placeholder="Misal: ganti lampu rem" maxlength="160"></div>';
    h += '<div class="grid-2"><div class="field"><label for="sf-date">Tanggal servis</label><input type="date" id="sf-date" name="date" data-bind="sf:date" max="' + L.todayISO() + '" value="' + f.date + '" required></div>' +
      '<div class="field"><div class="lbl"><label for="sf-odo">Odometer saat servis</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="sf-odo" name="odo" data-bind="sf:odo" value="' + esc(f.odo) + '" required><span>' + unitLabel() + '</span></div></div></div>';
    h += '<details class="disclosure"' + (f.bengkel || f.biaya || f.suku || f.catatan || f.foto.length ? ' open' : '') + '><summary>Bengkel, biaya, dan foto (opsional)</summary><div class="form" style="padding-bottom:14px">' +
      '<div class="field"><label for="sf-bengkel">Nama bengkel</label><input type="text" id="sf-bengkel" name="bengkel" data-bind="sf:bengkel" list="bengkel-list" value="' + esc(f.bengkel) + '" maxlength="80"><datalist id="bengkel-list">' + bengkelList.map((b) => '<option value="' + esc(b) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label for="sf-biaya">Biaya total</label><div class="input-unit"><input type="number" inputmode="numeric" min="0" step="500" id="sf-biaya" name="biaya" data-bind="sf:biaya" value="' + esc(f.biaya) + '" style="padding-left:44px"><span style="left:14px;right:auto">Rp</span></div></div>' +
      '<div class="field"><label for="sf-suku">Suku cadang</label><input type="text" id="sf-suku" name="suku" data-bind="sf:suku" value="' + esc(f.suku) + '" maxlength="200" placeholder="Misal: oli 0,8 L, kampas rem depan"></div>' +
      '<div class="field"><label for="sf-cat">Catatan</label><textarea id="sf-cat" name="catatan" data-bind="sf:catatan" maxlength="800">' + esc(f.catatan) + '</textarea></div>' +
      '<div class="field" data-field="foto"><div class="lbl">Foto nota atau komponen</div>' +
      '<div class="photos">' + f.foto.map((p, i) => '<div class="photo"><img src="' + p + '" alt="Foto ' + (i + 1) + '"><button type="button" data-action="remove-photo" data-i="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">' + icon('x') + '</button></div>').join('') + '</div>' +
      (f.foto.length < 4 ? '<label class="btn small" style="align-self:flex-start;margin-top:6px">' + icon('camera') + 'Tambah foto<input type="file" accept="image/*" multiple data-photo class="sr"></label>' : '') +
      '<p class="hint">Maksimal 4 foto. Foto diperkecil dan hanya disimpan di perangkat ini.</p></div></div></details>';
    h += '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + 'Simpan servis</button></div></form>';
    return h;
  }

  // ---------- Kendaraan ----------
  function pageVehicles() {
    let h = '<div class="page-head"><div><h1>Kendaraan</h1><p>' + state.vehicles.length + ' motor tersimpan</p></div><a class="btn primary" href="#/kendaraan/baru">' + icon('plus') + 'Tambah motor</a></div>';
    if (!state.vehicles.length) return emptyNoVehicle('Kendaraan');
    const act = activeVehicle();
    h += '<div class="list">' + state.vehicles.map((v) => {
      const isAct = v.id === act.id;
      return '<div style="padding:16px"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">' + (v.foto ? '<img class="vlist-photo" src="' + esc(v.foto) + '" alt="Foto ' + esc(v.nama) + '">' : '') + '<div style="flex:1;min-width:0"><h2>' + esc(v.nama) + demoChip(v) + '</h2>' +
        '<p class="muted">' + esc(vehicleDesc(v)) + ', ' + esc(D.JENIS_LABEL[v.jenis] || '') + (v.plat ? ' (' + esc(v.plat) + ')' : '') + '</p></div>' +
        (isAct ? '<span class="status st-aman">' + icon('check') + 'Sedang dipilih</span>' : '') + '</div>' +
        '<p style="margin-top:8px">Odometer <strong class="num">' + dist(v.odometer) + '</strong> <span class="muted small">(diperbarui ' + (v.odometerAt ? L.fmtDate(v.odometerAt) : '—') + ')</span></p>' +
        '<div class="btn-row" style="margin-top:12px">' + (isAct ? '' : '<button type="button" class="btn small" data-action="select-vehicle" data-id="' + v.id + '">' + icon('check') + 'Pilih motor ini</button>') +
        '<button type="button" class="btn small" data-action="odometer" data-id="' + v.id + '">' + icon('gauge') + 'Perbarui odometer</button>' +
        '<a class="btn small" href="#/kendaraan/' + v.id + '/edit">' + icon(v.foto ? 'edit' : 'camera') + (v.foto ? 'Ubah data' : 'Ubah data / tambah foto') + '</a></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function vehicleFields(f, prefix) {
    const ch = (name, opts) => '<div class="choices" role="radiogroup">' + opts.map((o) => '<label class="choice"><input type="radio" name="' + name + '" data-bind="vf:' + name + '" value="' + o[0] + '"' + (f[name] === o[0] ? ' checked' : '') + '><span>' + icon('check') + o[1] + '</span></label>').join('') + '</div>';
    return '<div class="field"><label for="' + prefix + 'nama">Nama panggilan</label><input type="text" id="' + prefix + 'nama" name="nama" data-bind="vf:nama" value="' + esc(f.nama) + '" maxlength="40" placeholder="Misal: Motor kerja" required autocomplete="off"><p class="hint">Nama yang mudah Anda kenali di MotoPit.</p></div>' +
      '<div class="field" data-field="jenis"><div class="lbl">Jenis motor</div>' + ch('jenis', [['matic', 'Matic'], ['bebek', 'Bebek'], ['sport', 'Sport / kopling']]) + '</div>' +
      '<div class="grid-2"><div class="field"><label for="' + prefix + 'merek">Merek <span class="opt">(opsional)</span></label><input type="text" id="' + prefix + 'merek" name="merek" data-bind="vf:merek" value="' + esc(f.merek) + '" maxlength="30"></div>' +
      '<div class="field"><label for="' + prefix + 'model">Model <span class="opt">(opsional)</span></label><input type="text" id="' + prefix + 'model" name="model" data-bind="vf:model" value="' + esc(f.model) + '" maxlength="40"></div></div>' +
      '<div id="foto-block">' + photoBlock(f) + '</div>' +
      '<div class="grid-2"><div class="field"><label for="' + prefix + 'tahun">Tahun <span class="opt">(opsional)</span></label><input type="number" inputmode="numeric" id="' + prefix + 'tahun" name="tahun" data-bind="vf:tahun" min="1950" max="' + (new Date().getFullYear() + 1) + '" value="' + esc(f.tahun) + '"></div>' +
      '<div class="field"><label for="' + prefix + 'tgl">Tanggal beli <span class="opt">(opsional)</span></label><input type="date" id="' + prefix + 'tgl" name="tglBeli" data-bind="vf:tglBeli" max="' + L.todayISO() + '" value="' + esc(f.tglBeli) + '"></div></div>' +
      '<div class="field"><label for="' + prefix + 'plat">Nomor polisi <span class="opt">(opsional)</span></label><input type="text" id="' + prefix + 'plat" name="plat" data-bind="vf:plat" value="' + esc(f.plat) + '" maxlength="14" autocomplete="off" style="text-transform:uppercase"><p class="hint">Hanya disimpan di perangkat ini.</p></div>' +
      '<div class="field"><div class="lbl">Memakai radiator? ' + info('radiator') + '</div>' + ch('radiator', [['ya', 'Ya'], ['tidak', 'Tidak'], ['tidaktahu', 'Tidak tahu']]) + '</div>';
  }

  function blankVehicleForm() {
    return { key: 'new', id: null, step: 1, nama: '', jenis: 'matic', merek: '', model: '', tahun: '', tglBeli: '', plat: '', radiator: 'tidaktahu', odo: '', types: null, mulai: 'sekarang', foto: '', fotoSumber: null };
  }

  function pageVehicleNew() {
    if (!ui.vf || ui.vf.key !== 'new') {
      const d = L.drafts.get('vehicle');
      ui.restoredDraft = !!d;
      ui.vf = d ? Object.assign(blankVehicleForm(), d) : blankVehicleForm();
      ui.photo = { status: 'idle' };
    }
    const f = ui.vf;
    const titles = ['Data motor', 'Odometer saat ini', 'Perawatan yang dilacak'];
    let h = '<div class="page-head"><div><h1>Tambah motor</h1><p class="step-label">Langkah ' + f.step + ' dari 3: ' + titles[f.step - 1] + '</p></div></div>' +
      '<div class="steps" aria-hidden="true">' + [1, 2, 3].map((n) => '<i class="' + (n <= f.step ? 'on' : '') + '"></i>').join('') + '</div>';
    if (ui.restoredDraft) h += '<div class="note" style="margin-bottom:14px">' + icon('info') + '<div>Isian sebelumnya dipulihkan dari draf.<div class="btn-row"><button type="button" class="btn small" data-action="discard-vdraft">' + icon('trash') + 'Mulai ulang</button></div></div></div>';
    h += '<form class="form" data-form="vehicle-step" novalidate>';
    if (f.step === 1) h += vehicleFields(f, 'vf-');
    if (f.step === 2) {
      h += '<div class="field input-big"><div class="lbl"><label for="vf-odo">Angka odometer sekarang</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="vf-odo" name="odo" data-bind="vf:odo" value="' + esc(f.odo) + '" required><span>' + unitLabel() + '</span></div>' +
        '<p class="hint">Lihat angka total jarak di panel speedometer (bukan trip meter). Anda bisa memperbaikinya nanti.</p></div>';
    }
    if (f.step === 3) {
      const tmp = { jenis: f.jenis, radiator: f.radiator };
      const typesFor = f.jenis + '/' + f.radiator;
      if (!f.types || f.typesFor !== typesFor) { f.types = D.TYPES.filter((t) => t.cocok(tmp)).map((t) => t.id); f.typesFor = typesFor; }
      h += '<div class="note">' + icon('book') + '<span>Angka di bawah hanya contoh awal, bukan anjuran untuk semua motor. Setelah ini Anda bisa mengubah setiap interval sesuai buku manual.</span></div>';
      h += '<div class="field" data-field="types"><div class="list checklist">' + D.TYPES.map((t) =>
        '<label class="check-row"><input type="checkbox" data-toggle="vf:types" value="' + t.id + '"' + (f.types.includes(t.id) ? ' checked' : '') + '><span><span class="t">' + esc(t.nama) + '</span><br><span class="s">Contoh awal: ' + exampleInterval(t) + (t.cocok(tmp) ? '' : '. Biasanya tidak diperlukan untuk motor ini') + '</span></span></label>').join('') + '</div></div>';
      h += '<div class="field"><div class="lbl">Kapan terakhir diservis?</div><div class="choices" role="radiogroup">' +
        '<label class="choice"><input type="radio" name="mulai" data-bind="vf:mulai" value="sekarang"' + (f.mulai === 'sekarang' ? ' checked' : '') + '><span>' + icon('check') + 'Mulai hitung dari hari ini</span></label>' +
        '<label class="choice"><input type="radio" name="mulai" data-bind="vf:mulai" value="nanti"' + (f.mulai === 'nanti' ? ' checked' : '') + '><span>' + icon('check') + 'Saya isi per perawatan nanti</span></label></div>' +
        '<p class="hint">"Mulai hitung dari hari ini" memakai odometer dan tanggal hari ini sebagai servis terakhir. Pilih ini jika motor baru diservis atau Anda tidak ingat.</p></div>';
    }
    h += '<div class="sticky-actions btn-row">' + (f.step > 1 ? '<button type="button" class="btn" data-action="vstep-back">' + icon('back') + 'Kembali</button>' : '<a class="btn" href="#/kendaraan" data-action="cancel-vehicle">Batal</a>') +
      '<button type="submit" class="btn primary">' + (f.step < 3 ? 'Lanjut' : icon('check') + 'Simpan motor') + '</button></div></form>';
    return h;
  }

  function pageVehicleEdit(id) {
    const v = vehicleById(id);
    if (!v) return '<div class="state-block"><h1>Motor tidak ditemukan</h1><a class="btn primary" href="#/kendaraan">Ke daftar kendaraan</a></div>';
    if (!ui.vf || ui.vf.key !== 'edit:' + id) {
      ui.vf = { key: 'edit:' + id, id, nama: v.nama, jenis: v.jenis, merek: v.merek || '', model: v.model || '', tahun: v.tahun || '', tglBeli: v.tglBeli || '', plat: v.plat || '', radiator: v.radiator || 'tidaktahu', foto: v.foto || '', fotoSumber: v.fotoSumber || null };
      ui.photo = { status: 'idle' };
    }
    return '<div class="page-head"><div><a class="btn small ghost" href="#/kendaraan" style="margin-left:-10px">' + icon('back') + 'Kendaraan</a><h1 style="margin-top:6px">Ubah ' + esc(v.nama) + demoChip(v) + '</h1></div></div>' +
      '<form class="form" data-form="vehicle-edit" data-id="' + id + '" novalidate>' + vehicleFields(ui.vf, 've-') +
      '<div class="field"><div class="lbl">Odometer</div><p>' + dist(v.odometer) + ' <button type="button" class="btn small" data-action="odometer" data-id="' + id + '">' + icon('gauge') + 'Perbarui atau koreksi</button></p></div>' +
      '<div class="sticky-actions"><button class="btn primary block" type="submit">' + icon('check') + 'Simpan perubahan</button></div></form>' +
      '<section class="section"><button type="button" class="btn danger block" data-action="delete-vehicle" data-id="' + id + '">' + icon('trash') + 'Hapus motor ini</button>' +
      '<p class="small muted" style="margin-top:6px">Jadwal, riwayat servis, dan catatan odometer motor ini ikut terhapus.</p></section>';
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
    let h = '<div class="page-head"><h1>Pengaturan</h1></div>';
    h += '<section class="section" style="margin-top:0"><h2>Tampilan</h2><div class="form"><div class="field"><div class="lbl">Tema</div>' + ch('tema', st.tema, [['sistem', 'Ikuti perangkat'], ['terang', 'Terang'], ['gelap', 'Gelap']]) + '</div>' +
      '<div class="field"><div class="lbl">Ukuran teks</div>' + ch('ukuranTeks', st.ukuranTeks || 'normal', [['normal', 'Normal'], ['besar', 'Besar'], ['sangat-besar', 'Sangat besar']]) + '<p class="hint">Memperbesar semua teks dan tombol di MotoPit.</p></div>' +
      '<div class="field"><div class="lbl">Satuan jarak</div>' + ch('satuan', st.satuan, [['km', 'Kilometer (km)'], ['mi', 'Mil (mi)']]) + '<p class="hint">Data tetap disimpan dalam kilometer dan dikonversi saat ditampilkan.</p></div></div></section>';

    // Pengingat
    const s = notifSupport();
    h += '<section class="section" id="pengingat"><h2>Pengingat</h2><div class="form">';
    h += '<div class="note">' + icon('info') + '<span>Pengingat dalam aplikasi selalu tampil di Beranda. Notifikasi perangkat hanya muncul ketika MotoPit dibuka atau masih berjalan, karena versi ini tidak memakai server pengirim notifikasi.</span></div>';
    if (s === 'unsupported') {
      h += '<div class="note warn">' + icon('bellOff') + '<span>Browser ini tidak mendukung notifikasi perangkat.' + (isIOS() && !isStandalone() ? ' Di iPhone/iPad (iOS 16.4 ke atas), pasang MotoPit ke Layar Utama dulu, lalu buka dari ikon tersebut.' : '') + '</span></div>';
    } else if (s === 'denied') {
      h += '<div class="note warn">' + icon('bellOff') + '<span>Notifikasi diblokir untuk situs ini. Untuk mengizinkan, buka pengaturan situs di browser (ikon gembok di bilah alamat), ubah Notifikasi menjadi Izinkan, lalu muat ulang MotoPit.</span></div>';
    } else if (s === 'default') {
      h += '<div class="note">' + icon('bell') + '<div>Notifikasi perangkat belum diizinkan.<div class="btn-row"><button type="button" class="btn small primary" data-action="ask-notif">' + icon('bell') + 'Izinkan notifikasi</button></div></div></div>';
    } else {
      h += '<label class="switch"><span><strong>Notifikasi perangkat</strong><br><span class="small muted">Diizinkan oleh browser</span></span><input type="checkbox" data-setting-bool="notifAktif"' + (st.notifAktif ? ' checked' : '') + '></label>' +
        '<div class="grid-2"><div class="field"><label for="s-jam">Kirim setelah pukul</label><input type="time" id="s-jam" data-setting="notifJam" value="' + esc(st.notifJam) + '"></div>' +
        '<div class="field"><div class="lbl">&nbsp;</div><button type="button" class="btn" data-action="test-notif">' + icon('bell') + 'Kirim notifikasi uji</button></div></div>';
    }
    h += '<div class="field"><label for="s-odo">Ingatkan perbarui odometer jika tidak diperbarui selama</label><select id="s-odo" data-setting="odoBasiHari">' +
      [7, 14, 30, 60].map((n) => '<option value="' + n + '"' + (st.odoBasiHari === n ? ' selected' : '') + '>' + n + ' hari</option>').join('') + '</select></div>';
    const v = activeVehicle();
    if (v) {
      const schs = state.schedules.filter((x) => x.vehicleId === v.id);
      if (schs.length) h += '<details class="disclosure"><summary>Nyalakan atau matikan pengingat per jenis (' + esc(v.nama) + ')</summary><div style="padding-bottom:8px">' +
        schs.map((x) => '<label class="switch"><span>' + esc(x.nama) + '</span><input type="checkbox" data-action-change="toggle-schedule" value="' + x.id + '"' + (x.aktif ? ' checked' : '') + '></label>').join('') + '</div></details>';
    }
    h += '</div></section>';

    // Pasang
    h += '<section class="section"><h2>Pasang di perangkat</h2>';
    if (isStandalone()) h += '<div class="note">' + icon('check') + '<span>MotoPit sudah terpasang dan berjalan sebagai aplikasi.</span></div>';
    else if (installPrompt) h += '<button type="button" class="btn primary" data-action="install">' + icon('phone') + 'Pasang MotoPit</button>';
    else h += '<div class="note">' + icon('phone') + '<span>Android (Chrome): ketuk menu titik tiga, lalu "Tambahkan ke layar utama" atau "Instal aplikasi". iPhone (Safari): ketuk tombol Bagikan, lalu "Tambah ke Layar Utama".</span></div>';
    h += '</section>';

    // Akun & privasi
    h += '<section class="section"><h2>Akun dan privasi</h2><div class="form">' +
      '<div class="note">' + icon('shield') + '<div><strong>Mode lokal, tanpa akun.</strong> Semua data disimpan hanya di browser perangkat ini dan tidak dikirim ke server atau pihak lain. Sinkronisasi antarperangkat belum tersedia di versi ini; untuk pindah perangkat, gunakan Ekspor dan Impor cadangan.</div></div>' +
      '<details class="disclosure"><summary>Data apa saja yang disimpan?</summary><ul style="margin:0 0 14px;padding-left:20px">' +
      '<li>Data motor: nama panggilan, merek, model, tahun, jenis, tanggal beli, dan nomor polisi (opsional).</li><li>Riwayat odometer beserta tanggalnya.</li>' +
      '<li>Jadwal perawatan dan pengaturan pengingat.</li><li>Catatan servis: tanggal, pekerjaan, bengkel, biaya, suku cadang, catatan, dan foto (opsional).</li>' +
      '<li>Pengaturan tampilan dan pengingat.</li><li>Foto motor (opsional): foto Anda sendiri, atau foto dari Wikipedia yang dicari otomatis. Untuk pencarian itu, hanya merek dan model yang dikirim ke Wikipedia.</li></ul><p class="small muted" style="margin-bottom:14px">Menghapus data situs di pengaturan browser juga menghapus data MotoPit. Ekspor cadangan secara berkala.</p></details>' +
      '<label class="switch"><span><strong>Cari foto motor otomatis</strong><br><span class="small muted">Saat merek dan model diisi, foto dicari di Wikipedia. Hanya merek dan model yang dikirim.</span></span><input type="checkbox" data-setting-bool="fotoOtomatis"' + (st.fotoOtomatis ? ' checked' : '') + '></label>' +
      '<div class="btn-row"><button type="button" class="btn" data-action="export-json">' + icon('download') + 'Ekspor cadangan (JSON)</button>' +
      '<label class="btn">' + icon('upload') + 'Impor cadangan<input type="file" accept="application/json,.json" data-import class="sr"></label>' +
      '<button type="button" class="btn" data-action="export-csv-all">' + icon('download') + 'Ekspor riwayat (CSV)</button></div>' +
      (hasDemo() ? '<button type="button" class="btn" data-action="clear-demo">' + icon('trash') + 'Hapus data contoh</button>' : '<button type="button" class="btn" data-action="load-demo">' + icon('book') + 'Tambahkan data contoh</button>') +
      '<button type="button" class="btn danger" data-action="wipe">' + icon('trash') + 'Hapus semua data</button></div></section>';

    h += '<section class="section"><h2>Tentang</h2><p class="muted">MotoPit 1.1. Aplikasi pencatat; bukan pengganti buku manual, rekomendasi pabrikan, atau pemeriksaan mekanik. MotoPit tidak terhubung ke motor dan tidak membaca odometer secara otomatis.</p>' +
      '<p style="margin-top:10px"><a href="#/edukasi">Panduan perawatan dan istilah</a></p></section>';
    return h;
  }

  // =====================================================================
  // SETELAH RENDER & EVENT
  // =====================================================================
  function afterRender(route) {
    if (route.parts[0] === 'kendaraan' && ui.vf && $('#foto-block') && !ui.vf.foto && ui.photo && ui.photo.status === 'idle') schedulePhotoSearch();
    if (route.parts[0] === 'jadwal' && route.parts[1]) syncDasar();
    const sel = $('.vpicker [aria-pressed="true"]');
    if (sel) sel.parentElement.scrollLeft = Math.max(0, sel.offsetLeft - sel.parentElement.offsetLeft - 8);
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
      case 'term': {
        const g = D.GLOSSARY[el.dataset.term];
        openSheet(g.judul, '<p>' + esc(g.isi) + '</p><div class="btn-row" style="margin-top:18px"><button type="button" class="btn" data-action="close-sheet">Mengerti</button></div>');
        break;
      }
      case 'load-demo': loadDemo(); break;
      case 'clear-demo': clearDemo(); break;
      case 'select-vehicle': selectVehicle(id); break;
      case 'pick-vehicle': openVehiclePicker(); break;
      case 'odometer': openOdometer(id); break;
      case 'add-schedule': openAddSchedule(); break;
      case 'create-schedule': {
        const v = activeVehicle();
        const s = newSchedule(v, el.dataset.type);
        if (commit((st) => st.schedules.push(s))) { closeSheet(); go('#/jadwal/' + s.id); toast(s.nama + ' ditambahkan. Atur interval dan servis terakhirnya.'); }
        break;
      }
      case 'delete-schedule': {
        const s = state.schedules.find((x) => x.id === id);
        if (!s) break;
        const ok = await confirmDialog({ title: 'Hapus jadwal?', body: 'Jadwal "' + esc(s.nama) + '" dan pengaturan intervalnya akan dihapus. Catatan servis tetap ada.', confirm: 'Hapus jadwal', danger: true });
        if (!ok) break;
        const snap = commit((st) => { st.schedules = st.schedules.filter((x) => x.id !== id); });
        if (snap) { go('#/jadwal'); toast('Jadwal dihapus.', { undo: () => restore(snap, 'Jadwal dikembalikan.') }); }
        break;
      }
      case 'snooze': openSnooze(id); break;
      case 'do-snooze': {
        const days = Number(el.dataset.days);
        const sid = el.dataset.sid;
        const snap = commit((st) => { const s = st.schedules.find((x) => x.id === sid); s.tundaSampai = days ? L.addDays(L.todayISO(), days) : null; });
        if (snap) { closeSheet(); render(); toast(days ? 'Pengingat ditunda ' + days + ' hari.' : 'Penundaan dibatalkan.', { undo: () => restore(snap) }); }
        break;
      }
      case 'delete-service': {
        const ok = await confirmDialog({ title: 'Hapus catatan servis?', body: 'Catatan ini akan dihapus dari riwayat, dan jadwal terkait dihitung ulang dari catatan lain.', confirm: 'Hapus catatan', danger: true });
        if (!ok) break;
        const snap = commit((st) => { st.services = st.services.filter((x) => x.id !== id); });
        if (snap) { go('#/riwayat'); toast('Catatan servis dihapus.', { undo: () => restore(snap, 'Catatan servis dikembalikan.') }); }
        break;
      }
      case 'delete-vehicle': {
        const v = vehicleById(id);
        const n = state.services.filter((s) => s.vehicleId === id).length;
        const ok = await confirmDialog({ title: 'Hapus ' + esc(v.nama) + '?', body: 'Motor ini beserta ' + n + ' catatan servis, jadwal, dan riwayat odometernya akan dihapus.', confirm: 'Hapus motor', danger: true });
        if (!ok) break;
        const snap = commit((st) => removeVehicles(st, [id]));
        if (snap) { ui.vf = null; go(state.vehicles.length ? '#/kendaraan' : '#/'); toast(v.nama + ' dihapus.', { undo: () => restore(snap, v.nama + ' dikembalikan.') }); }
        break;
      }
      case 'discard-draft': L.drafts.clear('service'); ui.sf = null; ui.restoredDraft = false; render(); toast('Draf dibuang.'); break;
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
        toast('Foto dihapus dari isian. Simpan untuk menerapkan.');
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
      case 'export-json': download('motopit-cadangan-' + L.todayISO() + '.json', JSON.stringify(state, null, 2), 'application/json'); toast('Cadangan diunduh.'); break;
      case 'wipe': wipeAll(); break;
      case 'ask-notif': askNotif(); break;
      case 'test-notif': sendNotification('Notifikasi uji MotoPit', 'Notifikasi perangkat berfungsi.', 'uji'); break;
      case 'install':
        if (installPrompt) { installPrompt.prompt(); const r = await installPrompt.userChoice; installPrompt = null; if (r.outcome === 'accepted') toast('MotoPit dipasang.'); render(); }
        break;
      case 'download-raw': download('motopit-data-mentah.txt', loadError.raw || '', 'text/plain'); break;
      case 'reset-broken': {
        const ok = await confirmDialog({ title: 'Mulai dari awal?', body: 'Data yang rusak akan dihapus dan tidak bisa dikembalikan. Unduh data mentah dulu jika perlu.', confirm: 'Hapus dan mulai', danger: true });
        if (!ok) break;
        try { localStorage.removeItem(L.KEY); } catch (_) { /* abaikan */ }
        loadError = null; state = L.emptyState(); render();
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
      if (snap) { renderTopbar(); toast('Pengingat ' + (t.checked ? 'dinyalakan.' : 'dimatikan.'), { undo: () => restore(snap) }); }
      return;
    }
    if (t.name === 'dasar') { syncDasar(); return; }
    if (t.dataset.setting) {
      const k = t.dataset.setting;
      const val = k === 'odoBasiHari' ? Number(t.value) : t.value;
      if (commit((st) => { st.settings[k] = val; })) {
        if (k !== 'notifJam') render();
        toast(k === 'tema' ? 'Tema diubah.' : k === 'ukuranTeks' ? 'Ukuran teks diubah.' : k === 'satuan' ? 'Satuan jarak diubah ke ' + (val === 'mi' ? 'mil' : 'kilometer') + '.' : 'Pengaturan disimpan.');
      }
      return;
    }
    if (t.dataset.settingBool) {
      const k = t.dataset.settingBool;
      if (commit((st) => { st.settings[k] = t.checked; })) {
        if (k === 'notifAktif') { toast(t.checked ? 'Notifikasi perangkat dinyalakan.' : 'Notifikasi perangkat dimatikan.'); if (t.checked) checkNotifications(); }
        else toast(t.checked ? 'Foto motor otomatis dinyalakan.' : 'Foto motor otomatis dimatikan.');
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
    if (kind === 'service') submitService(form);
    else if (kind === 'vehicle-step') submitVehicleStep(form);
    else if (kind === 'vehicle-edit') submitVehicleEdit(form);
    else if (kind === 'schedule') submitSchedule(form);
    else if (kind === 'odometer') submitOdometer(form);
    else if (kind === 'custom-schedule') {
      const nama = form.nama.value.trim();
      if (!nama) { fieldError(form, 'nama', 'Tulis nama perawatan, misalnya "Ganti lampu depan".'); return; }
      const v = activeVehicle();
      const s = newSchedule(v, 'custom', nama);
      if (commit((st) => st.schedules.push(s))) { closeSheet(); go('#/jadwal/' + s.id); toast(nama + ' ditambahkan. Atur intervalnya.'); }
    }
  });

  // ---------- Aksi ----------
  function selectVehicle(id) {
    if (!vehicleById(id)) return;
    if (commit((st) => { st.settings.motorAktif = id; })) {
      closeSheet();
      render();
      toast('Motor dipilih: ' + vehicleById(id).nama + '.');
    }
  }

  function openVehiclePicker() {
    const act = activeVehicle();
    openSheet('Pilih motor', '<div class="list">' + state.vehicles.map((v) =>
      '<button type="button" class="row" data-action="select-vehicle" data-id="' + v.id + '" aria-pressed="' + (v.id === act.id) + '"><div class="main"><div class="title">' + esc(v.nama) + demoChip(v) + '</div><div class="meta">' + esc(vehicleDesc(v)) + ', ' + dist(v.odometer) + '</div></div>' +
      (v.id === act.id ? '<span class="status st-aman">' + icon('check') + 'Dipilih</span>' : '') + '</button>').join('') + '</div>' +
      '<a class="btn block" style="margin-top:12px" href="#/kendaraan/baru" data-action="close-sheet">' + icon('plus') + 'Tambah motor</a>');
  }

  function openSnooze(id) {
    const s = state.schedules.find((x) => x.id === id);
    const opts = [3, 7, 14, 30];
    openSheet('Tunda pengingat', '<p class="muted" style="margin-bottom:12px">' + esc(s.nama) + ' tidak akan muncul di "Perlu perhatian" dan notifikasi selama masa tunda. Status sebenarnya tetap terlihat di halaman jadwal.</p>' +
      '<div class="list">' + opts.map((n) => '<button type="button" class="row" data-action="do-snooze" data-sid="' + id + '" data-days="' + n + '"><div class="main"><div class="title">' + n + ' hari</div><div class="meta">Sampai ' + L.fmtDate(L.addDays(L.todayISO(), n)) + '</div></div></button>').join('') + '</div>' +
      (s.tundaSampai ? '<button type="button" class="btn block" style="margin-top:12px" data-action="do-snooze" data-sid="' + id + '" data-days="0">Batalkan penundaan</button>' : ''));
  }

  function openOdometer(id) {
    const v = vehicleById(id) || activeVehicle();
    const logs = state.odometerLogs.filter((l) => l.vehicleId === v.id).sort((a, b) => b.date.localeCompare(a.date) || b.value - a.value).slice(0, 5);
    const body = '<form class="form" data-form="odometer" data-id="' + v.id + '" novalidate>' +
      '<p class="muted">' + esc(v.nama) + ': tercatat <strong class="num">' + dist(v.odometer) + '</strong> pada ' + L.fmtDate(v.odometerAt) + '.</p>' +
      '<div class="field input-big"><div class="lbl"><label for="o-val">Odometer sekarang</label>' + info('odometer') + '</div><div class="input-unit"><input type="number" inputmode="numeric" min="0" id="o-val" name="odo" value="" placeholder="' + Math.round(L.toDisplay(v.odometer, unit())) + '" required><span>' + unitLabel() + '</span></div></div>' +
      '<div class="field"><label for="o-date">Tanggal</label><input type="date" id="o-date" name="date" value="' + L.todayISO() + '" max="' + L.todayISO() + '"></div>' +
      '<label class="check-row" style="padding:4px 0"><input type="checkbox" name="koreksi"><span><span class="t">Ini koreksi salah input</span><br><span class="s">Centang jika angka sebelumnya salah ketik dan angka baru memang lebih kecil.</span></span></label>' +
      '<p class="small muted">MotoPit tidak membaca odometer otomatis. Lihat angka total di panel speedometer.</p>' +
      '<button class="btn primary block" type="submit">' + icon('check') + 'Simpan odometer</button></form>' +
      (logs.length ? '<h3 style="margin:20px 0 8px">Riwayat odometer</h3><div class="list">' + logs.map((l) => '<div class="row" style="min-height:48px;cursor:default"><div class="main"><span class="num">' + dist(l.value) + '</span>' + (l.koreksi ? ' <span class="tag">koreksi</span>' : '') + '</div><div class="end muted small">' + L.fmtDate(l.date) + '</div></div>').join('') + '</div>' : '');
    openSheet('Perbarui odometer', body);
  }

  function submitOdometer(form) {
    const v = vehicleById(form.dataset.id);
    const raw = form.odo.value.trim();
    const date = form.date.value || L.todayISO();
    const koreksi = form.koreksi.checked;
    if (!raw) { fieldError(form, 'odo', 'Masukkan angka odometer yang tertera di speedometer.'); return focusFirstError(form); }
    const km = toKm(raw);
    if (!(km >= 0) || km > 2000000) { fieldError(form, 'odo', 'Angka tidak valid. Masukkan angka tanpa titik atau koma, misalnya 28650.'); return focusFirstError(form); }
    if (date > L.todayISO()) { fieldError(form, 'date', 'Tanggal tidak boleh setelah hari ini.'); return focusFirstError(form); }
    if (km < v.odometer && !koreksi) {
      fieldError(form, 'odo', 'Angka ini lebih kecil dari catatan terakhir (' + dist(v.odometer) + '). Periksa lagi angkanya. Jika catatan sebelumnya yang salah ketik, centang "Ini koreksi salah input".');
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
    toast((koreksi ? 'Odometer dikoreksi ke ' : 'Odometer diperbarui ke ') + dist(km) + '.', { undo: () => restore(snap, 'Odometer dikembalikan ke ' + dist(v.odometer) + '.') });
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
    if (!nama) { fieldError(form, 'nama', 'Nama perawatan wajib diisi.'); bad = true; }
    if (dasar !== 'waktu' && !(iKm > 0)) { fieldError(form, 'intervalKm', 'Isi jarak interval, misalnya 3000. Lihat buku manual jika ragu.'); bad = true; }
    if (dasar !== 'km' && !(iBln > 0 && iBln <= 120)) { fieldError(form, 'intervalBulan', 'Isi jumlah bulan antara 1 dan 120.'); bad = true; }
    const v = vehicleById(s.vehicleId);
    if (lKm != null && (lKm < 0 || toKm(lKm) > v.odometer)) { fieldError(form, 'lastKm', 'Odometer servis terakhir tidak boleh melebihi odometer sekarang (' + dist(v.odometer) + '). Perbarui odometer dulu bila perlu.'); bad = true; }
    if (lDate && lDate > L.todayISO()) { fieldError(form, 'lastDate', 'Tanggal tidak boleh setelah hari ini.'); bad = true; }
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
    toast('Jadwal ' + nama + ' disimpan.', { undo: () => restore(snap) });
  }

  function submitService(form) {
    const f = ui.sf;
    const v = vehicleById(f.vehicleId);
    const lain = f.lainnya.split(',').map((x) => x.trim()).filter(Boolean);
    let bad = false;
    if (!f.items.length && !lain.length) { fieldError(form, 'items', 'Pilih minimal satu pekerjaan, atau tulis di kolom "Pekerjaan lain".'); bad = true; }
    if (!f.date) { fieldError(form, 'date', 'Isi tanggal servis.'); bad = true; }
    else if (f.date > L.todayISO()) { fieldError(form, 'date', 'Tanggal servis tidak boleh setelah hari ini.'); bad = true; }
    const odoNum = Number(f.odo);
    if (f.odo === '' || !(odoNum >= 0)) { fieldError(form, 'odo', 'Isi odometer saat servis. Lihat nota bengkel atau perkiraan terdekat.'); bad = true; }
    if (f.biaya !== '' && !(Number(f.biaya) >= 0)) { fieldError(form, 'biaya', 'Biaya harus berupa angka, misalnya 85000.'); bad = true; }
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
    const linked = items.filter((i) => i.scheduleId).length;
    toast((f.id ? 'Catatan servis diperbarui.' : 'Servis disimpan.') + (linked ? ' ' + linked + ' jadwal dihitung ulang.' : '') + (odoUpdated ? ' Odometer ikut diperbarui.' : ''), { undo: () => restore(snap, 'Penyimpanan servis dibatalkan.') });
  }

  function validateVehicleBasics(form, f) {
    let bad = false;
    if (!f.nama.trim()) { fieldError(form, 'nama', 'Beri nama panggilan, misalnya "Motor kerja".'); bad = true; }
    const y = Number(f.tahun);
    if (f.tahun !== '' && f.tahun != null && (!(y >= 1950) || y > new Date().getFullYear() + 1)) { fieldError(form, 'tahun', 'Tahun tidak valid. Contoh: 2021.'); bad = true; }
    if (f.tglBeli && f.tglBeli > L.todayISO()) { fieldError(form, 'tglBeli', 'Tanggal beli tidak boleh setelah hari ini.'); bad = true; }
    return !bad;
  }

  function submitVehicleStep(form) {
    const f = ui.vf;
    if (f.step === 1) {
      if (!validateVehicleBasics(form, f)) return focusFirstError(form);
      f.step = 2;
    } else if (f.step === 2) {
      const n = Number(f.odo);
      if (f.odo === '' || !(n >= 0) || n > 2000000) { fieldError(form, 'odo', 'Masukkan angka odometer tanpa titik, misalnya 12500. Motor baru boleh diisi 0.'); return focusFirstError(form); }
      f.step = 3;
    } else {
      const v = {
        id: L.uid(), nama: f.nama.trim(), merek: f.merek.trim(), model: f.model.trim(), tahun: f.tahun ? Number(f.tahun) : null,
        plat: f.plat.trim().toUpperCase(), tglBeli: f.tglBeli || null, odometer: toKm(f.odo), odometerAt: L.todayISO(),
        jenis: f.jenis, radiator: f.radiator, foto: f.foto || '', fotoSumber: f.foto ? f.fotoSumber : null, isDemo: false, createdAt: L.todayISO()
      };
      const schs = (f.types || []).map((tid) => newSchedule(v, tid, null, f.mulai === 'sekarang'));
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
      go('#/jadwal');
      toast(v.nama + ' ditambahkan dengan ' + schs.length + ' jadwal. Sesuaikan intervalnya dengan buku manual.');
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
      Object.assign(v, { nama: f.nama.trim(), jenis: f.jenis, merek: f.merek.trim(), model: f.model.trim(), tahun: f.tahun ? Number(f.tahun) : null, tglBeli: f.tglBeli || null, plat: String(f.plat || '').trim().toUpperCase(), radiator: f.radiator, foto: f.foto || '', fotoSumber: f.foto ? f.fotoSumber : null });
    });
    if (!snap) return;
    ui.vf = null;
    go('#/kendaraan');
    toast('Data motor disimpan.', { undo: () => restore(snap) });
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
    const ok = commit((st) => {
      st.vehicles.push.apply(st.vehicles, demo.vehicles);
      st.schedules.push.apply(st.schedules, demo.schedules);
      st.services.push.apply(st.services, demo.services);
      st.odometerLogs.push.apply(st.odometerLogs, demo.odometerLogs);
      st.settings.motorAktif = demo.vehicles[0].id;
      st.settings.sudahOnboarding = true;
    });
    if (ok) { go('#/'); toast('Data contoh dimuat. Semua bertanda "Contoh".'); }
  }

  async function clearDemo() {
    const ok = await confirmDialog({ title: 'Hapus data contoh?', body: 'Semua motor, jadwal, dan catatan bertanda Contoh akan dihapus. Data Anda sendiri tidak terpengaruh.', confirm: 'Hapus data contoh', danger: true });
    if (!ok) return;
    const snap = commit((st) => removeVehicles(st, st.vehicles.filter((v) => v.isDemo).map((v) => v.id)));
    if (snap) { go('#/'); toast('Data contoh dihapus.', { undo: () => restore(snap, 'Data contoh dikembalikan.') }); }
  }

  async function wipeAll() {
    const ok = await confirmDialog({ title: 'Hapus semua data?', body: 'Semua motor, jadwal, riwayat servis, foto, dan pengaturan di perangkat ini akan dihapus permanen. Ekspor cadangan dulu jika ingin menyimpannya.', confirm: 'Hapus semua', danger: true });
    if (!ok) return;
    const snap = JSON.stringify(state);
    state = L.emptyState();
    try { L.save(state); } catch (e) { toast(e.message, { type: 'err' }); }
    L.drafts.clear('service'); L.drafts.clear('vehicle');
    ui.sf = null; ui.vf = null;
    go('#/');
    toast('Semua data dihapus.', { undo: () => restore(snap, 'Data dikembalikan.') });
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
    let h = '<div class="field" data-field="foto"><div class="lbl">Foto motor <span class="opt">(opsional)</span></div>';
    if (f.foto) {
      const src = f.fotoSumber || {};
      return h + '<div class="vphoto-edit"><img src="' + esc(f.foto) + '" alt="Foto ' + esc(f.nama || 'motor') + '"><div>' +
        (src.jenis === 'wikipedia'
          ? '<p class="small">Dipasang otomatis dari Wikipedia: <a href="' + esc(src.url) + '" target="_blank" rel="noopener">' + esc(src.judul) + '</a>. Tahun atau warnanya bisa berbeda dengan motor Anda.</p>'
          : '<p class="small">Foto dari perangkat Anda.</p>') +
        '<div class="btn-row" style="margin-top:8px">' + uploadBtn('Ganti dengan foto sendiri') +
        '<button type="button" class="btn small" data-action="photo-remove">' + icon('trash') + 'Hapus foto</button></div></div></div></div>';
    }
    if (ps.status === 'loading') {
      h += '<div class="note" role="status"><div class="spinner" style="width:20px;height:20px;border-width:3px;flex:none"></div><span>Mencari foto ' + esc(ps.query) + ' di Wikipedia…</span></div>';
    } else if (q && consent == null) {
      h += '<div class="note">' + icon('camera') + '<div>Pasang foto motor otomatis dari Wikipedia berdasarkan merek dan model? Hanya merek dan model yang dikirim, bukan nomor polisi atau data lain.' +
        '<div class="btn-row"><button type="button" class="btn small primary" data-action="photo-consent" data-v="ya">Ya, cari otomatis</button><button type="button" class="btn small" data-action="photo-consent" data-v="tidak">Tidak</button></div></div></div>';
    } else if (ps.status === 'none' && ps.query === q) {
      h += '<div class="note">' + icon('info') + '<span>Foto untuk "' + esc(q) + '" tidak ditemukan. Periksa ejaan merek dan model, atau unggah foto sendiri.</span></div>';
    } else if (ps.status === 'error' && ps.query === q) {
      h += '<div class="note warn">' + icon('alert') + '<span>Foto tidak bisa dicari: ' + esc(ps.err) + '</span></div>';
    } else if (!q) {
      h += '<p class="hint">' + (consent === false ? 'Unggah foto motor Anda, atau isi merek dan model lalu ketuk "Cari foto otomatis".' : 'Isi merek dan model, foto motor akan dicari dan dipasang otomatis. Anda juga bisa mengunggah foto sendiri.') + '</p>';
    }
    const canSearch = q && ps.status !== 'loading' && (consent === false || ps.status === 'removed' || ps.status === 'error' || ps.status === 'none');
    h += '<div class="btn-row">' + uploadBtn('Unggah foto sendiri') +
      (canSearch ? '<button type="button" class="btn small" data-action="photo-search">' + icon('search') + (ps.status === 'error' ? 'Coba lagi' : 'Cari foto otomatis') + '</button>' : '') + '</div>';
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
      toast('Foto ' + hit.title + ' dipasang otomatis.');
    } catch (e) {
      if (ui.vf !== f) return;
      ui.photo = { status: 'error', query: q, err: navigator.onLine === false ? 'perangkat sedang offline. Sambungkan internet, lalu coba lagi.' : 'layanan foto tidak dapat dihubungi. Periksa internet, lalu coba lagi, atau unggah foto sendiri.' };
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
      if (!url) { toast('File itu bukan gambar yang bisa dibaca. Pilih foto JPG atau PNG.', { type: 'err' }); return; }
      clearTimeout(photoTimer);
      f.foto = url;
      f.fotoSumber = { jenis: 'pengguna' };
      ui.photo = { status: 'idle' };
      persistDraft('vf');
      refreshPhotoBlock();
      toast('Foto motor dipasang. Simpan untuk menerapkan.');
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
      if (urls.some((u) => !u)) toast('Sebagian foto tidak bisa dibaca. Pilih file gambar JPG atau PNG.', { type: 'err' });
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
        resolve(c.toDataURL('image/jpeg', 0.7));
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
    if (!list.length) { toast('Tidak ada catatan untuk diekspor.', { type: 'err' }); return; }
    const rows = [['Tanggal', 'Motor', 'Odometer (km)', 'Pekerjaan', 'Bengkel', 'Biaya (Rp)', 'Suku cadang', 'Catatan', 'Data contoh']];
    list.forEach((s) => { const v = vehicleById(s.vehicleId); rows.push([s.date, v ? v.nama : '', s.odometer, s.items.map((i) => i.nama).join('; '), s.bengkel, s.biaya || 0, s.suku, s.catatan, s.isDemo ? 'ya' : 'tidak']); });
    download(name + '-' + L.todayISO() + '.csv', L.toCSV(rows), 'text/csv;charset=utf-8');
    toast(list.length + ' catatan diekspor ke CSV.');
  }
  async function shareSummary() {
    const list = filteredServices();
    const total = list.reduce((a, s) => a + (Number(s.biaya) || 0), 0);
    const text = 'Ringkasan servis MotoPit (' + L.fmtDate(L.todayISO()) + ')\n' + list.length + ' servis, total ' + L.fmtRp(total) + ' (hanya catatan yang tersimpan).\n\n' +
      list.slice(0, 20).map((s) => { const v = vehicleById(s.vehicleId); return '- ' + L.fmtDate(s.date) + ', ' + (v ? v.nama : '') + ': ' + s.items.map((i) => i.nama).join(', ') + (s.biaya ? ' (' + L.fmtRp(s.biaya) + ')' : ''); }).join('\n') +
      (list.length > 20 ? '\n…dan ' + (list.length - 20) + ' lainnya' : '');
    if (navigator.share) {
      try { await navigator.share({ title: 'Ringkasan servis', text }); } catch (_) { /* dibatalkan */ }
      return;
    }
    try { await navigator.clipboard.writeText(text); toast('Ringkasan disalin. Tempel di aplikasi pesan.'); }
    catch (_) { openSheet('Ringkasan servis', '<p class="muted" style="margin-bottom:8px">Salin teks berikut:</p><textarea readonly style="min-height:220px">' + esc(text) + '</textarea>'); }
  }
  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try { data = JSON.parse(reader.result); } catch (_) { toast('File bukan cadangan MotoPit yang valid. Pilih file .json hasil "Ekspor cadangan".', { type: 'err' }); return; }
      if (!data || !Array.isArray(data.vehicles) || !Array.isArray(data.services)) { toast('Isi file tidak dikenali sebagai cadangan MotoPit.', { type: 'err' }); return; }
      const ok = await confirmDialog({ title: 'Impor cadangan?', body: 'Data di perangkat ini akan diganti dengan isi cadangan (' + data.vehicles.length + ' motor, ' + data.services.length + ' catatan servis).', confirm: 'Ganti dengan cadangan' });
      if (!ok) return;
      const snap = commit((st) => {
        const base = L.emptyState();
        Object.keys(base).forEach((k) => { st[k] = data[k] != null ? data[k] : base[k]; });
        st.settings = Object.assign(base.settings, data.settings || {});
      });
      if (snap) { go('#/'); toast('Cadangan diimpor.', { undo: () => restore(snap, 'Impor dibatalkan.') }); }
    };
    reader.onerror = () => toast('File tidak bisa dibaca. Coba pilih ulang.', { type: 'err' });
    reader.readAsText(file);
  }

  // ---------- Notifikasi ----------
  async function askNotif() {
    if (notifSupport() === 'unsupported') return;
    try {
      const r = await Notification.requestPermission();
      if (r === 'granted') { commit((st) => { st.settings.notifAktif = true; }); toast('Notifikasi diizinkan.'); checkNotifications(); }
      else if (r === 'denied') toast('Notifikasi ditolak. Pengingat tetap tampil di Beranda.', { type: 'err' });
    } catch (_) { toast('Browser tidak dapat meminta izin notifikasi saat ini.', { type: 'err' }); }
    render();
  }
  async function sendNotification(title, body, tag) {
    if (notifSupport() !== 'granted') { toast('Notifikasi belum diizinkan.', { type: 'err' }); return false; }
    try {
      if (swReg && swReg.showNotification) await swReg.showNotification(title, { body, tag, icon: LOGO_SRC, badge: LOGO_SRC });
      else new Notification(title, { body, tag, icon: LOGO_SRC });
      return true;
    } catch (_) {
      toast('Perangkat ini tidak bisa menampilkan notifikasi dari halaman ini. Coba pasang MotoPit sebagai aplikasi.', { type: 'err' });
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

  // ---------- Mulai ----------
  function start() {
    const r = L.load();
    state = r.state;
    loadError = r.error;
    ui.memoryOnly = !!r.memoryOnly;
    if (!location.hash) history.replaceState(null, '', '#/');
    window.addEventListener('hashchange', () => { closeSheet(); render(); });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme()); } catch (_) { /* browser lama */ }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (ui.route.startsWith('pengaturan')) render(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkNotifications(); renderTopbar(); } });
    setInterval(checkNotifications, 30 * 60 * 1000);
    if (!window.MC_SINGLE_FILE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').then((reg) => { swReg = reg; checkNotifications(); }).catch(() => { /* PWA offline tidak tersedia di lingkungan ini */ });
    }
    render();
    checkNotifications();
  }
  start();
})();
