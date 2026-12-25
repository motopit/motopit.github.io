/* MotoPit — suara mesin. Dihitung di perangkat dari cara kerja mesinnya (tanpa berkas audio):
   tiap ledakan di silinder menjadi satu denyut tekanan, lalu memantul di pipa knalpot dan diredam peredamnya.
   Tiap tipe mesin punya jumlah silinder, urutan ledakan, putaran, dan ukuran knalpot sendiri. */
(function () {
  'use strict';
  /* sudut  : saat ledakan tiap silinder dalam satu siklus (derajat, 0..720)
     langsam, puncak : putaran mesin (rpm)
     pipa   : panjang pipa knalpot (m); pantul : kuat pantulannya
     denyut : lama denyut buang (milidetik); redam : batas atas peredam (Hz); badan : [Hz, kuat] gema tabung knalpot
     desis  : bunyi gas buang; klep : bunyi ketukan klep; acak : ketidakteraturan antarledakan
     cvt    : dengung sabuk matic; kompresor : siulan supercharger; letup : letupan saat gas dilepas; lantai : putaran terendah saat gas ditarik */
  const S = [0], K180 = [0, 180], K4 = [0, 180, 360, 540];
  const TIPE = {
    matic110:  { sudut: S, langsam: 1700, puncak: 8300, pipa: 0.62, pantul: 0.42, denyut: 1.5, redam: 1500, badan: [230, 0.8], desis: 0.22, klep: 0.10, acak: 0.10, cvt: 0.55, lantai: 0.34, keras: 0.80 },
    matic155:  { sudut: S, langsam: 1600, puncak: 8800, pipa: 0.80, pantul: 0.55, denyut: 1.9, redam: 1900, badan: [165, 1.2], desis: 0.26, klep: 0.05, acak: 0.09, cvt: 0.42, lantai: 0.33, keras: 1.00 },
    matic250:  { sudut: S, langsam: 1500, puncak: 8300, pipa: 0.95, pantul: 0.55, denyut: 2.4, redam: 1600, badan: [125, 1.5], desis: 0.22, klep: 0.04, acak: 0.08, cvt: 0.34, lantai: 0.33, keras: 1.05 },
    vespa:     { sudut: S, langsam: 1700, puncak: 8000, pipa: 0.50, pantul: 0.48, denyut: 1.8, redam: 2100, badan: [205, 1.1], desis: 0.30, klep: 0.09, acak: 0.13, cvt: 0.40, lantai: 0.34, keras: 0.95 },
    bebek110:  { sudut: S, langsam: 1400, puncak: 8600, pipa: 1.12, pantul: 0.62, denyut: 1.4, redam: 2300, badan: [285, 1.0], desis: 0.20, klep: 0.24, acak: 0.12, lantai: 0.26, keras: 0.90 },
    bebek125:  { sudut: S, langsam: 1400, puncak: 8600, pipa: 1.15, pantul: 0.60, denyut: 1.6, redam: 2100, badan: [240, 1.1], desis: 0.20, klep: 0.18, acak: 0.11, lantai: 0.26, keras: 0.92 },
    bebek150:  { sudut: S, langsam: 1500, puncak: 10800, pipa: 1.00, pantul: 0.60, denyut: 1.6, redam: 2800, badan: [210, 1.1], desis: 0.26, klep: 0.10, acak: 0.09, lantai: 0.24, keras: 1.00 },
    tunggal150:{ sudut: S, langsam: 1500, puncak: 11000, pipa: 0.90, pantul: 0.60, denyut: 1.7, redam: 3000, badan: [185, 1.2], desis: 0.28, klep: 0.07, acak: 0.08, lantai: 0.24, keras: 1.00 },
    trail:     { sudut: S, langsam: 1350, puncak: 8600, pipa: 1.05, pantul: 0.66, denyut: 2.2, redam: 2700, badan: [150, 1.4], desis: 0.30, klep: 0.10, acak: 0.12, lantai: 0.24, keras: 1.05 },
    kembar250: { sudut: K180, langsam: 1400, puncak: 12800, pipa: 0.85, pantul: 0.58, denyut: 1.5, redam: 3300, badan: [170, 1.2], desis: 0.28, klep: 0.04, acak: 0.07, letup: 0.35, lantai: 0.22, keras: 1.00 },
    kembar650: { sudut: K180, langsam: 1300, puncak: 10200, pipa: 0.90, pantul: 0.60, denyut: 2.1, redam: 3000, badan: [130, 1.5], desis: 0.28, klep: 0.03, acak: 0.07, letup: 0.5, lantai: 0.22, keras: 1.08 },
    empat250:  { sudut: K4, langsam: 1500, puncak: 16500, pipa: 0.62, pantul: 0.50, denyut: 0.9, redam: 5200, badan: [260, 0.9], desis: 0.30, klep: 0.02, acak: 0.06, letup: 0.35, lantai: 0.2, keras: 0.95 },
    empat1000: { sudut: K4, langsam: 1200, puncak: 13200, pipa: 0.72, pantul: 0.56, denyut: 1.3, redam: 4200, badan: [175, 1.3], desis: 0.30, klep: 0.02, acak: 0.08, letup: 0.6, lantai: 0.2, keras: 1.08 },
    h2:        { sudut: K4, langsam: 1200, puncak: 14000, pipa: 0.70, pantul: 0.58, denyut: 1.4, redam: 3900, badan: [150, 1.5], desis: 0.34, klep: 0.02, acak: 0.10, letup: 0.8, kompresor: 1, lantai: 0.2, keras: 1.12 }
  };
  const HZ = 32000;

  // ---------- Membentuk bunyi satu putaran mesin ----------
  function acakan(benih) { let a = benih >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /** Saringan orde dua (RBJ), dijalankan dua putaran supaya sambungan ulangannya mulus. */
  function saring(x, jenis, f, q, db) {
    const w = 2 * Math.PI * Math.min(f, HZ * 0.45) / HZ, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (db || 0) / 40);
    let b0, b1, b2, a0, a1, a2;
    if (jenis === 'rendah') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (jenis === 'tinggi') { b1 = -1 - c; b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; }
    const n = x.length, y = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  function gelombang(p, rpm, benih) {
    const r = acakan(benih), siklus = 120 / rpm, n = Math.max(6, Math.round(1.1 / siklus)), len = Math.round(n * siklus * HZ);
    const buang = new Float32Array(len), ketuk = new Float32Array(len), tambah = (a, i, v) => { a[((i % len) + len) % len] += v; };
    // Denyut buang memendek saat putaran naik, tetapi tidak sebanding: itu sebabnya warna bunyinya berubah.
    const lama = p.denyut / 1000 * Math.pow(3000 / rpm, 0.35), beda = p.sudut.map((_, i) => 1 + (i % 2 ? -0.09 : 0.07) + (i === 2 ? 0.06 : 0)), tidakRata = p.acak * Math.pow(3000 / Math.max(rpm, 1000), 0.5);
    for (let c = 0; c < n; c++) p.sudut.forEach((sd, i) => {
      const kuat = beda[i] * (1 + (r() - 0.5) * 2 * tidakRata), t0 = (c + sd / 720 + (r() - 0.5) * tidakRata * 0.05) * siklus * HZ, a = Math.round(t0), m = Math.ceil(lama * 6 * HZ), naik = lama * 0.28;
      let hs = 0;
      for (let j = 0; j < m; j++) {
        const t = j / HZ, tekan = t < naik ? 0.5 - 0.5 * Math.cos(Math.PI * t / naik) : Math.exp(-(t - naik) / (lama * 0.55)), isap = -0.32 * Math.exp(-Math.pow((t - lama * 2.6) / (lama * 0.9), 2));
        hs += ((r() * 2 - 1) - hs) * 0.55;
        tambah(buang, a + j, kuat * (tekan + isap) + hs * p.desis * kuat * Math.exp(-t / (lama * 1.5)) * Math.min(1, t / naik));
      }
      // Ketukan klep masuk dan buang, sekitar seperempat dan tiga perempat siklus.
      if (p.klep) [0.27, 0.71].forEach((q, w) => { const b = Math.round(t0 + q * siklus * HZ + (r() - 0.5) * 6), g = p.klep * (0.7 + r() * 0.6) * (w ? 0.75 : 1); for (let j = 0; j < 110; j++) tambah(ketuk, b + j, g * Math.exp(-j / 20) * Math.sin(j * 2 * Math.PI * (w ? 2900 : 3500) / HZ)); });
    });
    // Pipa: gelombang berbalik di ujung terbuka dan kembali terbalik arahnya, sedikit lebih tumpul tiap kali.
    const D = Math.round(2 * p.pipa / 480 * HZ), y = new Float32Array(len); let lp = 0;
    for (let k = 0; k < 3; k++) for (let i = 0; i < len; i++) { lp += (y[(i - D + len * 4) % len] - lp) * 0.42; y[i] = buang[i] - p.pantul * lp; }
    let h = saring(y, 'puncak', p.badan[0], 1.6, 5 * p.badan[1]);
    h = saring(saring(h, 'rendah', p.redam, 0.75), 'tinggi', 45, 0.7);
    let j2 = 0; for (let i = 0; i < len; i++) { h[i] += ketuk[i]; j2 += h[i] * h[i]; }
    const g = 0.2 / Math.sqrt(j2 / len + 1e-9); for (let i = 0; i < len; i++) h[i] = Math.tanh(h[i] * g * 1.25);
    return h;
  }
  const siapan = {};
  /** Beberapa rekaman pada putaran berbeda; saat dimainkan dipadukan menurut putaran mesin. */
  function lapisan(tipe) {
    if (siapan[tipe]) return siapan[tipe];
    const p = TIPE[tipe], n = Math.max(3, Math.ceil(Math.log(p.puncak / p.langsam) / Math.log(1.75)) + 1), hasil = [];
    for (let i = 0; i < n; i++) {
      const rpm = p.langsam * Math.pow(p.puncak / p.langsam, i / (n - 1)), data = gelombang(p, rpm, 77 + i * 13 + tipe.length * 101), b = new AudioBuffer({ length: data.length, sampleRate: HZ, numberOfChannels: 1 });
      b.copyToChannel(data, 0); hasil.push({ rpm, b });
    }
    return (siapan[tipe] = hasil);
  }
  let derau = null;
  function bunyiDerau() {
    if (derau) return derau;
    const r = acakan(9), d = new Float32Array(HZ); for (let i = 0; i < HZ; i++) d[i] = r() * 2 - 1;
    derau = new AudioBuffer({ length: HZ, sampleRate: HZ, numberOfChannels: 1 }); derau.copyToChannel(d, 0); return derau;
  }

  // ---------- Memainkan ----------
  let ctx = null, tipe = 'matic155', main = null, tidur = 0;
  function konteks() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !window.AudioBuffer) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (_) { ctx = null; }
    return ctx;
  }
  const bangun = () => { const c = konteks(); if (c && c.state !== 'running' && c.state !== 'closed') { const j = c.resume(); if (j && j.catch) j.catch(() => { /* menunggu sentuhan berikutnya */ }); } return c; };

  /** Rangkaian satu mesin: lapisan putaran, saringan beban, dengung CVT, siulan supercharger. */
  function rakit(c, nama, tujuan) {
    const p = TIPE[nama], t = c.currentTime, m = { p, r: p.langsam, mau: p.langsam, beban: 0, mauBeban: 0, sumber: [], lapis: [] };
    m.keluar = c.createGain(); m.keluar.gain.value = 0; m.saring = c.createBiquadFilter(); m.saring.type = 'lowpass'; m.saring.frequency.value = 900; m.saring.Q.value = 0.5;
    m.saring.connect(m.keluar).connect(tujuan || c.destination);
    lapisan(nama).forEach((l) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = l.b; s.loop = true; g.gain.value = 0; s.connect(g).connect(m.saring); s.start(t, l.b.duration * 0.37 * m.lapis.length % l.b.duration); m.sumber.push(s); m.lapis.push({ s, g, rpm: l.rpm }); });
    const nada = (jenis, kuatAwal) => { const o = c.createOscillator(), g = c.createGain(); o.type = jenis; g.gain.value = kuatAwal; o.connect(g).connect(m.keluar); o.start(t); m.sumber.push(o); return { o, g }; };
    if (p.cvt || p.kompresor) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = bunyiDerau(); s.loop = true; f.type = 'bandpass'; f.Q.value = p.kompresor ? 6 : 2.2; g.gain.value = 0; s.connect(f).connect(g).connect(m.keluar); s.start(t); m.sumber.push(s); m.angin = { f, g }; }
    if (p.cvt) m.sabuk = nada('triangle', 0);
    if (p.kompresor) { m.siul = nada('sine', 0); m.siul2 = nada('triangle', 0); }
    return m;
  }
  /** Satu langkah: putaran mengejar tujuannya, lalu semua bagian disetel. */
  function setel(m, t, dt) {
    const p = m.p, naik = m.mau > m.r;
    m.r += (m.mau - m.r) * (1 - Math.exp(-dt / (naik ? 0.05 : 0.09))); m.beban += (m.mauBeban - m.beban) * (1 - Math.exp(-dt / 0.03));
    m.goyang = (m.goyang || 0) * 0.94 + (Math.random() - 0.5) * 0.004;
    const r = m.r * (1 + m.goyang * (m.r < p.langsam * 1.5 ? 2 : 0.7)), f = (m.r - p.langsam) / (p.puncak - p.langsam), ke = (par, v, tau) => par.setTargetAtTime(v, t, tau || 0.012);
    m.lapis.forEach((l, i) => {
      const a = m.lapis[i - 1], b = m.lapis[i + 1]; let g = 0;
      if (m.r <= l.rpm) g = !a ? 1 : m.r <= a.rpm ? 0 : Math.sin(Math.PI / 2 * Math.log(m.r / a.rpm) / Math.log(l.rpm / a.rpm)); else g = !b ? 1 : m.r >= b.rpm ? 0 : Math.cos(Math.PI / 2 * Math.log(m.r / l.rpm) / Math.log(b.rpm / l.rpm));
      ke(l.g.gain, g); ke(l.s.playbackRate, r / l.rpm);
    });
    // Gas terbuka: bunyi lebih terang dan keras. Gas ditutup: tertahan dan lebih dalam.
    ke(m.saring.frequency, 700 + p.redam * (0.35 + 1.5 * m.beban) * (0.45 + 0.75 * f));
    ke(m.keluar.gain, m.tutup ? 0 : p.keras * (0.30 + 0.34 * m.beban + 0.22 * Math.max(0, f)), m.tutup ? 0.09 : 0.012);
    if (m.sabuk) { const fs = 210 + 620 * f; ke(m.sabuk.o.frequency, fs * 1.5); ke(m.sabuk.g.gain, 0.045 * p.cvt * f * (0.4 + 0.6 * m.beban)); ke(m.angin.f.frequency, 900 + 2100 * f); ke(m.angin.g.gain, 0.10 * p.cvt * f); }
    if (m.siul) { const fs = r / 60 * 9.2, tekan = f * f * (0.25 + 0.75 * m.beban); ke(m.siul.o.frequency, fs); ke(m.siul.g.gain, 0.11 * tekan); ke(m.siul2.o.frequency, fs * 2); ke(m.siul2.g.gain, 0.022 * tekan); ke(m.angin.f.frequency, fs * 1.25); ke(m.angin.g.gain, 0.16 * tekan); }
  }
  /** Bunyi pendek dari derau: letupan knalpot atau kicau angin supercharger. */
  function semburan(c, tujuan, t, f, q, kuat, lama) {
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = bunyiDerau(); b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * 0.72, t + lama); b.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + lama);
    s.connect(b).connect(g).connect(tujuan); s.start(t, Math.random() * 0.8); s.stop(t + lama + 0.02);
  }
  function gasDitutup(c, m, tujuan) {
    const f = (m.r - m.p.langsam) / (m.p.puncak - m.p.langsam); if (f < 0.35) return;
    const t = c.currentTime;
    if (m.p.kompresor) for (let i = 0; i < 7; i++) semburan(c, tujuan, t + 0.03 + i * 0.052 * (1 + i * 0.05), 2500 - i * 150, 7, 0.55 * f * Math.pow(0.8, i), 0.045);
    if (m.p.letup) for (let i = 0, n = 2 + Math.round(4 * f * m.p.letup); i < n; i++) semburan(c, tujuan, t + 0.16 + Math.random() * 0.75, 240 + Math.random() * 420, 1.1, (0.25 + Math.random() * 0.4) * m.p.letup * f, 0.05 + Math.random() * 0.04);
  }

  function detak() {
    if (!main) return;
    const k = performance.now(), dt = Math.min(0.12, (k - main.k) / 1000); main.k = k;
    if (main.selesai && k > main.selesai) { if (!main.tutup) { main.tutup = true; main.selesai = k + 420; } else { buang(); return; } }
    if (!main.gas && !main.selesai && k - main.kabar > 300) api.langsam();
    setel(main, ctx.currentTime, dt);
  }
  function buang() {
    if (!main) return;
    clearInterval(main.jam); main.sumber.forEach((s) => { try { s.stop(); } catch (_) { /* sudah berhenti */ } }); main.keluar.disconnect(); main = null;
    // Mesin audio dibiarkan siaga sebentar supaya tarikan berikutnya langsung berbunyi.
    clearTimeout(tidur); tidur = setTimeout(() => { if (!main && ctx && ctx.state === 'running') ctx.suspend(); }, 60000);
  }
  const api = {
    TIPE, lapisan, rakit, setel, konteks, bangun,
    get aktif() { return main; },
    /** Memilih tipe mesin; bunyinya disiapkan saat halaman senggang. */
    pilih(nama) {
      const n = TIPE[nama] ? nama : 'matic155'; if (n === tipe && siapan[n]) return;
      if (n !== tipe && main) buang();
      tipe = n; const kerja = () => { try { lapisan(n); bunyiDerau(); konteks(); } catch (_) { /* tanpa suara */ } };
      if (window.requestIdleCallback) window.requestIdleCallback(kerja, { timeout: 1500 }); else setTimeout(kerja, 300);
    },
    /** Gas ditarik: mesin berbunyi saat itu juga, tidak menunggu motornya bergerak. */
    mulai() {
      const c = bangun(); if (!c) return;
      clearTimeout(tidur);
      try {
        if (!main || main.tutup) { buang(); clearTimeout(tidur); main = rakit(c, tipe); main.k = performance.now(); main.jam = setInterval(detak, 16); }
        const p = main.p; main.selesai = 0; main.gas = true; main.mauBeban = 1; main.mau = Math.max(main.mau, p.langsam + (p.puncak - p.langsam) * p.lantai); main.r = Math.max(main.r, p.langsam * 1.25);
        main.beban = Math.max(main.beban, 0.7); setel(main, c.currentTime, 0.016);
      } catch (_) { main = null; }
    },
    /** f: putaran 0..1 dari laju.js; gas: sedang ditarik; jeda: sedang pindah gigi. */
    nada(f, gas, jeda) {
      if (!main) return;
      const p = main.p; if (main.gas && !gas) gasDitutup(ctx, main, main.keluar);
      main.gas = gas; main.selesai = 0; main.kabar = performance.now(); main.tutup = false; main.mau = p.langsam + (p.puncak - p.langsam) * (gas ? Math.max(p.lantai, f) : f); main.mauBeban = gas && !jeda ? 1 : 0;
    },
    /** Gas dilepas. Bila motornya memang belum bergerak, mesin kembali langsam lalu padam. */
    lepas() { if (!main || !main.gas) return; gasDitutup(ctx, main, main.keluar); main.gas = false; main.mauBeban = 0; main.kabar = performance.now(); },
    /** Motor berhenti: langsam sebentar lalu padam. */
    langsam() { if (!main || main.selesai) return; main.gas = false; main.mau = main.p.langsam; main.mauBeban = 0; main.selesai = performance.now() + 900; },
    padam() { if (!main) return; main.gas = false; main.tutup = true; main.selesai = performance.now() + 250; }
  };
  window.MCKnalpot = api;
})();
