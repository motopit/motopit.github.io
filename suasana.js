/* MotoPit — suasana: pemandangan senja di belakang motor, tombol "Tarik gas" beserta suaranya,
   dan peta perjalanan Nusantara. Semuanya hiasan: tidak pernah mengubah data pengguna. */
(function () {
  'use strict';
  const tr = window.MCI18n.tr;
  const $ = (s, r) => (r || document).querySelector(s);

  // ---------- Pemandangan ----------
  // Lapisan berulang ke samping; digeser hanya saat motor melaju. Bentuk dan warnanya ada di app.css.
  const LAPIS = [['jauh', 0.05, 1200], ['dekat', 0.2, 900], ['tepi', 1, 64], ['angin', 2.3, 700]];
  const geser = { x: 0, v: 0, tepi: 0 };
  const alam = () => '<div class="alam" aria-hidden="true"><i class="tanah"></i>' + LAPIS.map((l) => '<i class="' + l[0] + '"></i>').join('') + '</div>';
  function tata(host) {
    if (!host) return;
    // Lembah di antara dua gunung diletakkan tepat di belakang motor, supaya matahari terlihat.
    const lembah = 1110 - (parseFloat(host.style.getPropertyValue('--fx')) || 0);
    LAPIS.forEach(([n, k, lebar]) => {
      const el = host.querySelector('.alam .' + n), x = n === 'tepi' ? geser.tepi : geser.x * k + (n === 'jauh' ? lembah : 0);
      // Lapisan GPU sendiri hanya selama motor melaju; saat diam semuanya menyatu dengan halaman.
      if (el) { el.style.transform = 'translate(' + (-((x % lebar) + lebar) % lebar).toFixed(1) + 'px,0)'; el.style.willChange = geser.v ? 'transform' : ''; }
    });
    const a = host.querySelector('.alam .angin');
    if (a) a.style.opacity = (geser.v * 0.9).toFixed(2);
  }

  // ---------- Suara mesin (dibuat langsung di perangkat, tanpa berkas audio) ----------
  const KUNCI = 'motocare.suara';
  const suara = { ctx: null, node: null, nyala: true };
  try { suara.nyala = localStorage.getItem(KUNCI) !== 'mati'; } catch (_) { /* pakai bawaan */ }
  function hidupkan() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!suara.nyala || !AC) return;
    try {
      const c = suara.ctx || (suara.ctx = new AC());
      if (c.state === 'suspended') c.resume();
      if (suara.node) return;
      const out = c.createGain(), lp = c.createBiquadFilter(), a = c.createOscillator(), b = c.createOscillator(), gb = c.createGain(), lfo = c.createOscillator(), gl = c.createGain(), trem = c.createGain();
      out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 3;
      a.type = 'sawtooth'; b.type = 'square'; gb.gain.value = 0.5; lfo.type = 'sine'; gl.gain.value = 0.35; trem.gain.value = 0.65;
      a.connect(trem); b.connect(gb).connect(trem); lfo.connect(gl).connect(trem.gain); trem.connect(lp).connect(out).connect(c.destination);
      [a, b, lfo].forEach((o) => o.start());
      suara.node = { out, lp, a, b, lfo };
      nada(0.05);
    } catch (_) { suara.node = null; }
  }
  function nada(v) {
    const n = suara.node; if (!n) return;
    const t = suara.ctx.currentTime, set = (p, x) => p.setTargetAtTime(x, t, 0.06);
    // v = putaran mesin 0..1; perpindahan gigi sudah dihitung di laju.js.
    const gigi = v;
    set(n.a.frequency, 48 + gigi * 105); set(n.b.frequency, 24 + gigi * 52.5); set(n.lfo.frequency, 12 + gigi * 26);
    set(n.lp.frequency, 260 + gigi * 900); set(n.out.gain, 0.03 + Math.min(1, v * 1.6) * 0.07);
  }
  function matikan() {
    const n = suara.node; if (!n) return;
    suara.node = null;
    const t = suara.ctx.currentTime;
    n.out.gain.cancelScheduledValues(t); n.out.gain.setTargetAtTime(0, t, 0.08);
    [n.a, n.b, n.lfo].forEach((o) => o.stop(t + 0.6));
  }

  /** Klakson pendek dua kali; ikut tombol suara. */
  function klakson() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!suara.nyala || !AC) return;
    try {
      const c = suara.ctx || (suara.ctx = new AC());
      if (c.state === 'suspended') c.resume();
      [0, 0.17].forEach((d) => [620, 780].forEach((hz) => {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + 0.02 + d;
        o.type = 'triangle'; o.frequency.value = hz;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.012); g.gain.setValueAtTime(0.09, t + 0.09); g.gain.linearRampToValueAtTime(0, t + 0.13);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.15);
      }));
    } catch (_) { /* tanpa suara */ }
  }

  // ---------- Pengendara ----------
  const KUNCI_ORANG = 'motocare.pengendara';
  let orang = true;
  try { orang = localStorage.getItem(KUNCI_ORANG) !== 'sembunyi'; } catch (_) { /* pakai bawaan */ }
  const labelOrang = () => orang ? tr('Sembunyikan pengendara') : tr('Tampilkan pengendara');
  const ikonOrang = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7.5" r="3.7"/><path d="M4.500 20.500c.5-4.600 3.200-7 7.500-7s7 2.400 7.500 7"/>' + (orang ? '' : '<path d="M4 4l16 16"/>') + '</svg>';
  /** Pengendara hanya di panggung utama; di garasi dan formulir motornya tampil sendiri. */
  const adaOrang = (host) => orang && !host.matches('.mini, .pit-utama');

  // ---------- Tombol gas ----------
  const ikonSuara = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>' +
    (suara.nyala ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="m16 9.5 5 5M21 9.5l-5 5"/>') + '</svg>';
  const labelSuara = () => suara.nyala ? tr('Matikan suara mesin') : tr('Nyalakan suara mesin');
  const tombol = (hint) => '<div class="gas"><div class="gas-baris"><button type="button" class="gas-btn" data-gas><span class="gas-arc" aria-hidden="true"></span><b>' + tr('Tarik gas') + '</b><small aria-hidden="true">' + tr('tahan') + '</small></button>' +
    '<button type="button" class="gas-suara" data-suara aria-label="' + labelSuara() + '" title="' + labelSuara() + '">' + ikonSuara() + '</button>' +
    '<button type="button" class="gas-suara gas-orang" data-orang aria-pressed="' + orang + '" aria-label="' + labelOrang() + '" title="' + labelOrang() + '">' + ikonOrang() + '</button></div>' + (hint || '') + '</div>';

  let opsi = null, ditahan = null;
  function tarik(btn) {
    const m = opsi && opsi.mesin();
    if (!m || !opsi.gerak() || ditahan) return;
    ditahan = btn; btn.classList.add('tahan'); m.laju(true); hidupkan();
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) { /* tidak didukung */ }
  }
  function lepas() {
    if (!ditahan) return;
    ditahan.classList.remove('tahan'); ditahan = null;
    if (suara.ctx && suara.ctx.state === 'suspended') suara.ctx.resume();
    const m = opsi.mesin(); if (m) m.laju(false);
  }
  /** Dipanggil mesin 3D pada setiap gambar selama motor melaju. v = 0..1 dari kecepatan puncak, dx = pergeseran jalan dalam piksel, info = { km, rpm, kec, puncak }. */
  function jalan(v, dx, dt, info) {
    // Garis tepi jalan polanya rapat: langkah per gambar dibatasi supaya tidak tampak mundur.
    geser.x += dx; geser.tepi += Math.max(-27, Math.min(27, dx)); geser.v = info ? Math.min(1, info.kec / 14) : 0;
    const host = $('.stage'); tata(host);
    const b = host && $('.gas-btn', host);
    if (b) {
      b.style.setProperty('--v', v.toFixed(3));
      b.classList.toggle('jalan', !!info && info.km >= 1);
      $('small', b).textContent = info && info.km >= 1 ? (v > 0.996 ? tr('maks ') : '') + Math.round(info.km) + tr(' km/jam') : tr('tahan');
    }
    if (info && info.km >= 1) nada(info.rpm); else { matikan(); if (ditahan && !dt) lepas(); }
    if (api.saatJalan) api.saatJalan(v, dt);
  }
  function init(o) {
    opsi = o;
    document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-gas]'); if (b && !e.button) { tarik(b); try { b.setPointerCapture(e.pointerId); } catch (_) { /* penunjuk sudah lepas */ } } });
    ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, lepas));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { lepas(); matikan(); } });
    document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-gas]')) e.preventDefault(); });
    document.addEventListener('keydown', (e) => { const b = (e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('[data-gas]'); if (b) { e.preventDefault(); if (!e.repeat) tarik(b); } });
    document.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') lepas(); });
    document.addEventListener('focusout', (e) => { if (ditahan && e.target === ditahan) lepas(); });
    document.addEventListener('click', (e) => {
      const p = e.target.closest && e.target.closest('[data-orang]');
      if (p) {
        orang = !orang;
        try { localStorage.setItem(KUNCI_ORANG, orang ? 'tampil' : 'sembunyi'); } catch (_) { /* berlaku sampai halaman ditutup */ }
        p.innerHTML = ikonOrang(); p.title = labelOrang(); p.setAttribute('aria-label', labelOrang()); p.setAttribute('aria-pressed', orang);
        const m = opsi.mesin(); if (m) m.wake();
        return;
      }
      const b = e.target.closest && e.target.closest('[data-suara]'); if (!b) return;
      suara.nyala = !suara.nyala;
      try { localStorage.setItem(KUNCI, suara.nyala ? 'hidup' : 'mati'); } catch (_) { /* berlaku sampai halaman ditutup */ }
      if (!suara.nyala) matikan();
      b.innerHTML = ikonSuara(); b.title = labelSuara(); b.setAttribute('aria-label', labelSuara());
    });
  }

  // ---------- Keliling Nusantara ----------
  // Odometer digambarkan sebagai perjalanan Sabang–Merauke. Jaraknya garis lurus antar kota, dihitung dari koordinat.
  const PULAU = [
    [95.3, 5.6, 97.5, 5.2, 98.7, 3.8, 100.4, 2.2, 101.5, 1.9, 103, .5, 103.8, -1, 105, -2.2, 106, -3, 105.9, -4.5, 105.8, -5.8, 104.6, -5.8, 103.6, -4.9, 102.3, -3.9, 101, -2.5, 100.4, -1, 99.1, .3, 98.7, 1.7, 97.3, 3.2, 96, 4.3, 95.3, 5.2],
    [105.2, -6.8, 106.1, -5.9, 106.9, -6.1, 108.3, -6.3, 108.6, -6.8, 110.4, -6.9, 110.9, -6.4, 111.6, -6.7, 112.6, -6.9, 113, -7.6, 114.4, -7.8, 114.4, -8.7, 113, -8.3, 111, -8.3, 109, -7.7, 107.8, -7.7, 106.4, -7.4],
    [114.5, -8.2, 115.6, -8.2, 115.2, -8.8], [115.9, -8.3, 116.7, -8.3, 116.5, -8.9, 115.9, -8.9], [116.8, -8.5, 118, -8.2, 119.1, -8.4, 119, -8.8, 117, -9.1], [119.9, -8.4, 121.5, -8.5, 123, -8.3, 122.8, -8.7, 121, -8.9, 119.9, -8.8], [119, -9.5, 120.2, -9.4, 120.8, -10, 120.2, -10.3], [123.5, -10.3, 124.9, -9, 125.2, -9.4, 124.4, -10.1],
    [109.6, 2, 110, 1, 111.5, 1, 113, 1.4, 114.6, 1.5, 115.6, 3, 115.9, 4.3, 117.6, 4.2, 117.8, 3, 118, 2.2, 119, 1, 117.8, .7, 117.5, -.5, 116.5, -1.6, 116.3, -3, 116, -3.9, 114.6, -4.1, 113, -3.1, 111.8, -3.4, 111, -3, 110.2, -2.6, 110, -1.3, 109.2, -.5, 109, .5],
    [120, .8, 121, 1.2, 123, .95, 124.5, 1.4, 125.2, 1.6, 124.6, .5, 123, .35, 121, .45, 120.2, .3, 120.1, -.8, 120.8, -1.4, 121.5, -.9, 123.3, -.9, 121.9, -1.8, 121.5, -2, 122.3, -3.2, 122.6, -4.2, 121.6, -4.7, 121.5, -4, 120.9, -3, 120.4, -2.8, 120.3, -4, 120.4, -5.5, 119.6, -5.6, 119.5, -4.3, 119.5, -3.5, 118.8, -2.8, 119.2, -2, 119.8, -.6, 119.7, .2],
    [127.5, 1.5, 128, 2.1, 127.9, 1.2, 128.7, 1.4, 128.2, .6, 128.7, .3, 127.9, .2, 128.2, -.8, 127.7, -.3, 127.6, .8], [128, -3.2, 129.5, -2.8, 130.8, -3.3, 130.7, -3.8, 128.9, -3.4], [126.1, -3.2, 127.2, -3.3, 126.8, -3.8, 126.1, -3.6],
    [131.2, -.8, 132.5, -.35, 134, -.8, 134.2, -2.2, 134.9, -3.3, 135.9, -2.9, 137.2, -2.1, 137.9, -1.5, 139.5, -2.2, 141, -2.6, 141, -9.1, 140, -8.2, 139, -8.1, 138, -8.4, 138.9, -7.4, 138.6, -6.7, 138, -5.5, 136, -4.6, 134.7, -4.1, 133.4, -4.1, 132.8, -3.9, 132.9, -2.9, 133.9, -2.5, 132, -2.2, 132.3, -1.5]
  ];
  const KOTA = [['Sabang', 95.32, 5.89], ['Medan', 98.67, 3.59], ['Padang', 100.35, -0.95], ['Palembang', 104.76, -2.98], ['Jakarta', 106.85, -6.2], ['Surabaya', 112.75, -7.26], ['Denpasar', 115.22, -8.65], ['Makassar', 119.43, -5.14], ['Ambon', 128.18, -3.69], ['Sorong', 131.25, -0.87], ['Jayapura', 140.7, -2.53], ['Merauke', 140.4, -8.49]];
  const LABEL = [[4, -16, 'start'], [12, -10, 'start'], [-13, 20, 'end'], [-16, 22, 'end'], [-8, 36, 'middle'], [0, -14, 'middle'], [2, 32, 'middle'], [-4, 34, 'middle'], [0, 32, 'middle'], [0, -15, 'middle'], [6, -16, 'end'], [6, 32, 'end']];
  const R = Math.PI / 180;
  const jarak = (a, b) => { const h = Math.sin((b[2] - a[2]) * R / 2) ** 2 + Math.cos(a[2] * R) * Math.cos(b[2] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const TEMPUH = KOTA.reduce((o, k, i) => { o.push(i ? o[i - 1] + jarak(KOTA[i - 1], k) : 0); return o; }, []);
  const TOTAL = TEMPUH[TEMPUH.length - 1];
  const xy = (lon, lat) => [(lon - 94) * 20, (7.2 - lat) * 20];
  const f1 = (n) => n.toFixed(1);
  const daratan = PULAU.map((p) => { let d = ''; for (let i = 0; i < p.length; i += 2) { const q = xy(p[i], p[i + 1]); d += (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1]); } return d + 'Z'; }).join('');
  const titik = KOTA.map((k) => xy(k[1], k[2]));
  /** Posisi pada rute untuk sebuah angka odometer. */
  function posisi(km) {
    const sisa = ((km % TOTAL) + TOTAL) % TOTAL;
    let i = 0; while (i < KOTA.length - 2 && TEMPUH[i + 1] <= sisa) i++;
    const t = (sisa - TEMPUH[i]) / (TEMPUH[i + 1] - TEMPUH[i]), a = titik[i], b = titik[i + 1];
    return { putaran: Math.floor(km / TOTAL) + 1, i, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dari: KOTA[i][0], ke: KOTA[i + 1][0], lagi: Math.max(1, Math.ceil(TEMPUH[i + 1] - sisa)) };
  }
  function peta(km, warna, fmt) {
    const p = posisi(km), garis = (ps) => 'M' + ps.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L');
    const kalimat = tr('{a} km dari {b} ke {c}, putaran ke-{d}').replace('{a}', fmt(p.lagi)).replace('{b}', p.dari).replace('{c}', p.ke).replace('{d}', p.putaran);
    const nama = KOTA.map((k, i) => {
      const q = titik[i], dekat = i === p.i || i === p.i + 1, utama = [0, 4, 7, 11].includes(i);
      // Letak nama: [geser x, geser y, rata]; dipilih agar tidak saling menimpa.
      const [dx, dy, rata] = LABEL[i];
      return '<g class="kota' + (i <= p.i ? ' lewat' : '') + (dekat ? ' dekat' : '') + (utama || dekat ? '' : ' kecil') + '"><circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + (dekat ? 7 : 5) + '"/><text x="' + f1(q[0] + dx) + '" y="' + f1(q[1] + dy) + '" text-anchor="' + rata + '">' + k[0] + '</text></g>';
    }).join('');
    return '<section class="nusa" aria-labelledby="nusa-h"><div class="nusa-kata"><h2 id="nusa-h">' + tr('Kalau odometer motor ini dipakai keliling Nusantara') + '</h2>' +
      '<p class="nusa-km"><b class="num">' + fmt(p.lagi) + ' km</b> ' + tr('lagi sampai {k}').replace('{k}', p.ke) + '</p>' +
      '<p>' + (p.putaran > 1 ? tr('Sudah {n} kali Sabang–Merauke, sekarang di putaran ke-{m}.').replace('{n}', p.putaran - 1).replace('{m}', p.putaran) : tr('Perjalanan pertama dari Sabang ke Merauke.')) + ' ' +
      '<span class="muted">' + tr('Satu putaran {n} km, garis lurus antar kota.').replace('{n}', fmt(Math.round(TOTAL))) + '</span></p></div>' +
      '<svg class="nusa-peta" viewBox="0 -6 960 366" role="img" aria-label="' + kalimat + '"><path class="pulau" d="' + daratan + '"/><path class="rute" d="' + garis(titik) + '"/>' +
      '<path class="rute-isi" pathLength="1" d="' + garis(titik.slice(0, p.i + 1).concat([[p.x, p.y]])) + '"/>' + nama +
      '<g class="nusa-motor" transform="translate(' + f1(p.x) + ' ' + f1(p.y) + ')"><g><circle r="25" fill="' + warna + '"/><path transform="translate(-17 -18.5) scale(1.42)" d="M5.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M18.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M5.5 16.5 9 10h5l4.5 6.500M14 10l-2-4h3M9 10 7.5 7H5"/></g></g></svg></section>';
  }

  const api = { adaOrang, klakson, alam, tombol, init, jalan, tata, peta, posisi, matikan, saatJalan: null, get total() { return TOTAL; } };
  window.MCSuasana = api;
})();
