/* MotoPit — penyimpanan lokal, utilitas tanggal/angka, dan perhitungan status jadwal. */
(function () {
  'use strict';
  const I = window.MCI18n;
  const tr = I.tr;

  const KEY = 'motocare.v1';           // nama lama sengaja dipertahankan agar data pengguna lama tetap terbaca
  const DRAFT_PREFIX = 'motocare.draft.';
  const KM_PER_MI = 1.609344;

  // ---------- Utilitas ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function todayISO() {
    const d = new Date();
    return toISO(d);
  }
  function toISO(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function parseISO(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(iso, n) {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function addMonths(iso, n) {
    const d = parseISO(iso);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return toISO(d);
  }
  function daysBetween(aISO, bISO) {
    return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000);
  }

  const fmtDate = (iso, opts) => iso ? parseISO(iso).toLocaleDateString(I.locale(), opts || { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const fmtNum = (n) => Math.round(n).toLocaleString(I.locale());
  const fmtRp = (n) => 'Rp' + Math.round(n || 0).toLocaleString(I.locale());

  function relDays(iso) {
    const n = daysBetween(todayISO(), iso);
    if (I.get() === 'en') return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? 'in ' + n + ' days' : -n + ' days ago';
    if (n === 0) return 'hari ini';
    if (n === 1) return 'besok';
    if (n === -1) return 'kemarin';
    if (n > 0) return n + ' hari lagi';
    return Math.abs(n) + ' hari lalu';
  }

  const nBulan = (n) => n + (I.get() === 'en' ? (n === 1 ? ' month' : ' months') : ' bulan');

  // ---------- Penyimpanan ----------
  function emptyState() {
    return {
      version: 1,
      settings: {
        tema: 'sistem',          // 'sistem' | 'terang' | 'gelap'
        bahasa: 'id',            // 'id' | 'en'
        animasi: true,           // efek gerak; selalu mati bila perangkat meminta "kurangi gerakan"
        satuan: 'km',            // 'km' | 'mi' — data selalu disimpan dalam km
        ukuranTeks: 'normal',    // 'normal' | 'besar' | 'sangat-besar'
        fotoOtomatis: null,      // null = belum ditanya; true/false = pilihan pengguna
        motorAktif: null,
        sudahOnboarding: false,
        notifAktif: false,       // pengguna ingin notifikasi perangkat
        notifJam: '08:00',       // notifikasi dikirim setelah jam ini (saat aplikasi dibuka)
        odoBasiHari: 14,         // ingatkan perbarui odometer bila lebih lama dari ini
        terakhirNotif: {}        // { scheduleId: 'YYYY-MM-DD' } agar tidak berulang di hari yang sama
      },
      vehicles: [],
      odometerLogs: [],
      schedules: [],
      services: []
    };
  }

  /** Memuat state. Mengembalikan { state, error } — error terisi bila data rusak/penyimpanan tidak tersedia. */
  let memoryOnly = false;
  function load() {
    let raw;
    try { raw = localStorage.getItem(KEY); } catch (_) {
      // Penyimpanan browser diblokir: aplikasi tetap jalan, data hanya di memori.
      memoryOnly = true;
      return { state: emptyState(), error: null, memoryOnly: true };
    }
    try {
      if (!raw) return { state: emptyState(), error: null };
      const data = JSON.parse(raw);
      const base = emptyState();
      const state = Object.assign(base, data);
      state.settings = Object.assign(emptyState().settings, data.settings || {});
      ['vehicles', 'odometerLogs', 'schedules', 'services'].forEach((k) => { if (!Array.isArray(state[k])) state[k] = []; });
      // Data contoh dari versi lama disamakan dengan bentuk 3D-nya; motor milik pengguna tidak disentuh.
      state.vehicles.forEach((v) => { if (v && v.isDemo && v.merek === 'Honda' && v.model === 'Vario 125') Object.assign(v, { merek: 'Yamaha', model: 'Aerox 155', tahun: 2022 }); });
      return { state, error: null };
    } catch (e) {
      let raw = null;
      try { raw = localStorage.getItem(KEY); } catch (_) { /* penyimpanan diblokir */ }
      return { state: emptyState(), error: { pesan: e.message, raw } };
    }
  }

  /** Menyimpan state. Melempar Error dengan pesan siap tampil bila penuh. */
  function save(state) {
    if (memoryOnly) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      const full = e && (e.name === 'QuotaExceededError' || e.code === 22);
      throw new Error(full
        ? tr('Penyimpanan perangkat penuh. Hapus beberapa foto nota atau ekspor lalu hapus catatan lama, kemudian coba lagi.')
        : tr('Data tidak dapat disimpan di perangkat ini. Pastikan browser tidak dalam mode yang memblokir penyimpanan.'));
    }
  }

  const drafts = {
    get(name) { try { return JSON.parse(localStorage.getItem(DRAFT_PREFIX + name)); } catch (_) { return null; } },
    set(name, val) { try { localStorage.setItem(DRAFT_PREFIX + name, JSON.stringify(val)); } catch (_) { /* abaikan */ } },
    clear(name) { try { localStorage.removeItem(DRAFT_PREFIX + name); } catch (_) { /* abaikan */ } }
  };

  // ---------- Satuan jarak ----------
  const toDisplay = (km, unit) => unit === 'mi' ? km / KM_PER_MI : km;
  const fromDisplay = (val, unit) => unit === 'mi' ? val * KM_PER_MI : val;

  // ---------- Status jadwal ----------
  /**
   * Servis terakhir efektif untuk satu jadwal: yang paling baru antara data manual
   * (lastKm/lastDate yang diisi pengguna) dan catatan servis yang memuat jadwal ini.
   * Dihitung ulang setiap kali, sehingga menghapus catatan servis otomatis memperbarui jadwal.
   */
  function lastDone(state, sch) {
    let best = (sch.lastKm != null || sch.lastDate) ? { km: sch.lastKm, date: sch.lastDate, sumber: 'manual' } : null;
    for (const s of state.services) {
      if (s.vehicleId !== sch.vehicleId) continue;
      if (!s.items.some((it) => it.scheduleId === sch.id)) continue;
      const cand = { km: s.odometer, date: s.date, sumber: 'servis', serviceId: s.id };
      if (!best || isNewer(cand, best)) best = cand;
    }
    return best;
  }
  function isNewer(a, b) {
    if (a.date && b.date && a.date !== b.date) return a.date > b.date;
    if (a.km != null && b.km != null) return a.km > b.km;
    return !!a.date && !b.date;
  }

  /**
   * Status: 'lewat' (Sudah lewat), 'segera' (Segera), 'aman', 'perlu' (Perlu dijadwalkan:
   * belum ada data servis terakhir), 'mati' (pengingat dimatikan), 'tunda' (ditunda).
   */
  function scheduleStatus(state, sch) {
    const v = state.vehicles.find((x) => x.id === sch.vehicleId);
    const today = todayISO();
    const last = lastDone(state, sch);
    const r = { status: 'aman', last, dueKm: null, dueDate: null, sisaKm: null, sisaHari: null, progres: 0, urut: Infinity };

    if (!sch.intervalKm && !sch.intervalBulan) { r.status = 'perlu'; r.alasan = tr('Interval belum diatur'); return finish(r, sch, today); }
    if (!last) { r.status = 'perlu'; r.alasan = tr('Belum ada data servis terakhir'); return finish(r, sch, today); }

    const p = [];
    if (sch.intervalKm && last.km != null && v) {
      r.dueKm = last.km + sch.intervalKm;
      r.sisaKm = r.dueKm - v.odometer;
      p.push((v.odometer - last.km) / sch.intervalKm);
    }
    if (sch.intervalBulan && last.date) {
      r.dueDate = addMonths(last.date, sch.intervalBulan);
      r.sisaHari = daysBetween(today, r.dueDate);
      const total = daysBetween(last.date, r.dueDate) || 1;
      p.push(daysBetween(last.date, today) / total);
    }
    if (r.dueKm == null && r.dueDate == null) { r.status = 'perlu'; r.alasan = tr('Data servis terakhir belum lengkap'); return finish(r, sch, today); }

    r.progres = Math.max(0, Math.min(1, Math.max.apply(null, p)));
    const lewat = (r.sisaKm != null && r.sisaKm <= 0) || (r.sisaHari != null && r.sisaHari <= 0);
    const segera = (r.sisaKm != null && r.sisaKm <= (sch.ingatKm || 0)) || (r.sisaHari != null && r.sisaHari <= (sch.ingatHari || 0));
    r.status = lewat ? 'lewat' : segera ? 'segera' : 'aman';
    // Skor urutan: semakin kecil semakin mendesak. Km dikonversi kasar ke "hari" (asumsi 30 km/hari) hanya untuk mengurutkan.
    const kmScore = r.sisaKm != null ? r.sisaKm / 30 : Infinity;
    const dayScore = r.sisaHari != null ? r.sisaHari : Infinity;
    r.urut = Math.min(kmScore, dayScore);
    return finish(r, sch, today);
  }
  function finish(r, sch, today) {
    r.statusAsli = r.status;
    if (!sch.aktif) r.status = 'mati';
    else if (sch.tundaSampai && sch.tundaSampai > today && (r.status === 'lewat' || r.status === 'segera')) r.status = 'tunda';
    return r;
  }

  const STATUS = {
    lewat: { get label() { return tr('Sudah lewat'); }, ikon: 'alert', kelas: 'st-lewat' },
    segera: { get label() { return tr('Segera'); }, ikon: 'clock', kelas: 'st-segera' },
    aman: { get label() { return tr('Aman'); }, ikon: 'check', kelas: 'st-aman' },
    perlu: { get label() { return tr('Perlu dijadwalkan'); }, ikon: 'help', kelas: 'st-perlu' },
    tunda: { get label() { return tr('Ditunda'); }, ikon: 'pause', kelas: 'st-tunda' },
    mati: { get label() { return tr('Pengingat mati'); }, ikon: 'bellOff', kelas: 'st-mati' }
  };

  // ---------- CSV ----------
  function toCSV(rows) {
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n');
  }

  window.MCLogic = {
    uid, todayISO, toISO, parseISO, addDays, addMonths, daysBetween, relDays,
    nBulan, fmtDate, fmtNum, fmtRp, load, save, emptyState, drafts,
    toDisplay, fromDisplay, lastDone, scheduleStatus, STATUS, toCSV, KEY
  };
})();
