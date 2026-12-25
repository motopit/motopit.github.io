/* MotoPit — kecepatan "Tarik gas" menurut model motor.
   puncak  : angka tertinggi di spidometer (km/jam) pada motor standar.
   waktu   : [[kecepatan, detik dari diam], ...] hasil uji jalan.
   gigi    : jumlah percepatan; 0 = matic (CVT).
   Pabrikan umumnya tidak menerbitkan kecepatan puncak, jadi angkanya memakai hasil uji GridOto, Otomotif, TMCBlog,
   Motorplus, dan Cycle World. Baris bertanda "~" dan model yang tidak dikenali memakai perkiraan. */
(function () {
  'use strict';
  const MODEL = [
    // Matic
    [/aerox.*(alpha|turbo)/, 123, [[60, 4.51], [100, 15.95]], 0],
    [/aerox/, 120, [[100, 15.3]], 0],
    [/n-?max/, 121, [[100, 15.87]], 0],
    [/x-?max/, 132, [[100, 13.8]], 0],
    [/lexi/, 122, [[60, 5.17]], 0],
    [/freego/, 106, [[60, 6.7]], 0],
    [/\bgear\b/, 110, [[60, 6.1], [100, 22.7]], 0],
    [/fazzio/, 111, [[60, 7.22]], 0],
    [/\bmio\b/, 105, [[60, 7.1], [80, 13.5]], 0],
    [/vario.*evo/, 127, [[60, 4.69], [100, 14.54]], 0],
    [/vario.*160/, 128, [[60, 4.69], [100, 14.54]], 0],
    [/vario.*125/, 105, [[60, 5.95]], 0],                 // ~ puncak: 98 km/jam menurut GPS
    [/\badv\b.*160|adv160/, 124, [[100, 17.4]], 0],
    [/pcx/, 119, [[60, 5.2]], 0],                          // ~ waktu
    [/stylo/, 120, [[100, 14.73]], 0],
    [/forza/, 139, [[100, 13.9]], 0],
    [/\bbeat\b/, 105, [[60, 6.5], [80, 12.2]], 0],
    [/scoopy/, 104, [[60, 8.6]], 0],
    [/genio/, 109, [[60, 7], [100, 28]], 0],
    [/vespa|primavera|sprint/, 112, [[60, 6.6]], 0],
    // Bebek
    [/supra.*gtr/, 136, [[60, 4.2], [100, 12.1]], 6],
    [/mx.?king/, 128, [[60, 4.7], [100, 13.8]], 5],
    [/satria/, 131, [[60, 4.3], [100, 12.8]], 6],
    [/supra/, 105, [[60, 8.1], [80, 14]], 4],
    [/jupiter.*z/, 115, [[60, 8], [100, 20]], 4],          // ~ waktu
    [/revo/, 110, [[60, 8.2]], 4],                         // ~
    [/vega/, 112, [[60, 8]], 4],                           // ~
    // Sport
    [/\bh2\b/, 299, [[100, 2.7], [245, 9.62]], 6],         // dibatasi pabrik; 245 km/jam pada seperempat mil
    [/zx-?25/, 192, [[100, 5.4]], 6],
    [/ninja.*250/, 174, [[100, 6.7]], 6],
    [/cbr ?250/, 179, [[100, 6.2]], 6],
    [/\br-?25\b/, 170, [[100, 7]], 6],
    [/mt-?25/, 162, [[100, 7.2]], 6],                      // ~
    [/\br-?15/, 143, [[100, 11.5]], 6],                    // ~ waktu
    [/cbr ?150/, 142, [[100, 11.9]], 6],
    [/cb ?150/, 134, [[100, 13.5]], 6],
    [/mt-?15/, 132, [[100, 12]], 6],                       // ~ waktu
    [/vi?-?xion/, 137, [[100, 12]], 5],                    // ~ waktu
    [/w ?175/, 110, [[100, 16.3]], 5],
    [/crf ?150/, 113, [[60, 5.6]], 5],
    [/klx ?150/, 110, [[60, 6]], 5],                       // ~
    [/zx-?10|\br1m?\b|s ?1000|panigale|hayabusa|fireblade/, 299, [[100, 3]], 6],   // ~ waktu
    [/zx-?6|\br6\b|cbr ?600/, 262, [[100, 3.4]], 6]        // ~
  ];
  // Perkiraan menurut jenis dan kapasitas mesin: [cc paling besar, puncak, waktu, gigi]
  const KELAS = {
    matic: [[116, 105, [[60, 7]], 0], [135, 108, [[60, 6.5]], 0], [170, 121, [[60, 5.2]], 0], [320, 135, [[100, 13.9]], 0], [9999, 160, [[100, 7.5]], 0]],
    bebek: [[116, 110, [[60, 8]], 4], [135, 108, [[60, 7.6]], 4], [9999, 130, [[60, 4.7]], 5]],
    sport: [[170, 135, [[100, 12.5]], 6], [230, 135, [[100, 12.5]], 6], [320, 168, [[100, 7.2]], 6], [500, 190, [[100, 5.2]], 6], [750, 225, [[100, 3.8]], 6], [950, 240, [[100, 3.4]], 6], [9999, 280, [[100, 3.1]], 6]]
  };
  const BAWAAN = { aerox: 155, matic: 110, bebek: 110, sport: 150 };

  // Waktu berjalan dua kali lebih cepat dari aslinya, supaya puncaknya sempat terlihat; urutan dan selisih antarmotor tetap.
  const TEMPO = 2, JEDA = 0.13;   // JEDA: detik di layar tiap pindah gigi

  /** Percepatan (km/jam per detik) = A * (1 - v/V)^q, dicocokkan dengan waktu uji. */
  function cocokkan(p) {
    const V = p.puncak * 1.04, luas = (k, q) => { let j = 0; const n = 160; for (let i = 0; i < n; i++) j += k / n / Math.pow(1 - (i + 0.5) * k / n / V, q); return j; };
    // Batas atas tiap gigi, sebagai bagian dari kecepatan puncak.
    p.batas = { 4: [0.36, 0.6, 0.82, 1], 5: [0.33, 0.52, 0.7, 0.86, 1], 6: [0.38, 0.53, 0.67, 0.79, 0.9, 1] }[p.gigi] || [1];
    // Waktu uji sudah termasuk jeda pindah gigi, jadi jeda itu dikeluarkan dulu.
    let q = 1.55; const [a, b] = p.waktu.map(([k, t]) => [k, t - JEDA * TEMPO * p.batas.filter((x) => x < 1 && x * p.puncak < k).length]);
    if (b) { let lo = 0, hi = 4; for (let i = 0; i < 30; i++) { q = (lo + hi) / 2; if (luas(b[0], q) / luas(a[0], q) > b[1] / a[1]) hi = q; else lo = q; } }
    p.V = V; p.q = q; p.A = luas(a[0], q) / a[1]; p.teruji = p.waktu[p.waktu.length - 1][0];
    return p;
  }
  /** Tipe mesin untuk suaranya (lihat knalpot.js). */
  function mesin(teks, jenis, cc) {
    if (jenis === 'bebek') return /king|gtr|satria|sonic/.test(teks) || cc > 135 ? 'bebek150' : cc > 116 ? 'bebek125' : 'bebek110';
    if (jenis !== 'sport') return /x-?max|t-?max|forza|downtown/.test(teks) || cc > 200 ? 'matic250' : /vespa|primavera|sprint/.test(teks) ? 'vespa' : /aerox|n-?max|lexi|pcx|\badv|stylo/.test(teks) || cc > 135 ? 'matic155' : 'matic110';
    if (/\bh2\b/.test(teks)) return 'h2';
    if (/zx-?25/.test(teks)) return 'empat250';
    if (/zx-?(6|10)|\br(1m?|6)\b|s ?1000|hayabusa|fireblade/.test(teks) || cc > 950) return 'empat1000';
    if (/w ?175|crf|klx|wr ?1|xsr ?1|estrella/.test(teks)) return 'trail';
    if (/r-?25|mt-?25/.test(teks) || (cc > 200 && cc < 320)) return 'kembar250';
    return cc >= 320 ? 'kembar650' : 'tunggal150';
  }
  const simpan = {};
  /** v: { jenis, bentuk, merek, model } */
  function profil(v) {
    const teks = ((v.merek || '') + ' ' + (v.model || '')).toLowerCase(), kunci = teks + '|' + v.jenis + '|' + v.bentuk;
    if (simpan[kunci]) return simpan[kunci];
    const tertulis = (teks.match(/\d{2,4}/g) || []).map(Number).find((n) => n >= 90 && n <= 1900), cc = tertulis || BAWAAN[v.bentuk] || BAWAAN[v.jenis] || 125;
    const m = MODEL.find((x) => x[0].test(teks)), k = m || (KELAS[v.jenis] || KELAS.matic).find((x) => cc <= x[0]);
    // Model yang dikenali tanpa angka cc (BeAT, Scoopy, Revo) dihitung sebagai mesin kecil.
    return (simpan[kunci] = cocokkan({ puncak: k[1], waktu: k[2], gigi: k[3], mesin: mesin(teks, v.jenis, tertulis || (m ? 110 : cc)) }));
  }

  /** Satu langkah gas. st: { k: km/jam, g: gigi, jeda: detik }. Mengubah st, mengembalikan putaran mesin 0..1. */
  function langkah(st, p, dt, tarik) {
    const n = p.batas.length;
    if (!st.g) st.g = 1;
    if (tarik) {
      if (st.jeda > 0) st.jeda -= dt;
      else {
        // Di atas kecepatan yang diukur waktunya, sisa menuju puncak dipersingkat.
        const a = Math.max(p.A * (st.k > p.teruji ? 0.13 : 0.03), p.A * Math.pow(Math.max(0, 1 - st.k / p.V), p.q));
        st.k = Math.min(p.puncak, st.k + a * TEMPO * dt);
      }
      if (st.g < n && st.k >= p.puncak * p.batas[st.g - 1]) { st.g++; st.jeda = JEDA; }
    } else {
      st.jeda = 0; st.k -= (st.k * 1.15 + 16) * dt;
      if (st.k < 1) { st.k = 0; st.g = 1; return 0; }
      while (st.g > 1 && st.k < p.puncak * p.batas[st.g - 2] * 0.8) st.g--;
    }
    const f = st.k / p.puncak;
    // Matic: putaran cepat naik lalu tertahan CVT. Bergigi: naik penuh di tiap gigi, turun saat pindah.
    return n > 1 ? Math.min(1, f / p.batas[st.g - 1]) : Math.min(1, 0.62 * (1 - Math.exp(-f * 9)) + 0.38 * f * f);
  }
  window.MCLaju = { profil, langkah, TEMPO };
})();
