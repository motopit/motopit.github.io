/* MotoPit — halaman perkenalan untuk pengunjung baru (juga di #/tentang).
   Panel contoh memakai perhitungan jadwal yang sama dengan aplikasi (MCLogic.scheduleStatus). */
(function () {
  'use strict';
  const I = window.MCI18n;
  const L = window.MCLogic;
  const D = window.MCData;
  const tr = I.tr;

  // Angka contoh untuk panel yang bisa digeser; bukan anjuran interval.
  const DEMO = { min: 27000, max: 31000, awal: 28650 };
  const DEMO_SCH = [['oli_mesin', 26900, 2000], ['rem', 24000, 6000], ['busi', 22500, 8000], ['ban', 23800, 9000], ['filter_udara', 20000, 12000], ['aki', 18000, 15000]];
  // Bagian yang disorot kamera saat halaman digulir.
  // Tanpa efek gerak tombol gas tidak ada, jadi ajakannya memakai penggeser odometer.
  const ajak = () => document.documentElement.dataset.gerak === 'tidak' ? tr('Geser odometer, lihat jadwalnya berubah') : tr('Tarik gas, lihat jadwalnya berubah');
  const CERITA = ['rem', 'oli_mesin', 'ban', 'filter_udara', 'aki'];
  const demoState = (km) => ({
    vehicles: [{ id: 'd', odometer: km }], services: [],
    schedules: DEMO_SCH.map((s) => ({ id: s[0], vehicleId: 'd', intervalKm: s[2], intervalBulan: null, lastKm: s[1], lastDate: null, ingatKm: 300, ingatHari: 7, aktif: true }))
  });
  const typeName = (id) => { const t = D.TYPES.find((x) => x.id === id); return t ? t.nama : id; };
  const reel = '0123456789'.split('').map((x) => '<b>' + x + '</b>').join('');
  const digits = (km) => String(km).padStart(6, '0').split('');

  function demoRows(km) {
    const st = demoState(km);
    return st.schedules.map((s) => {
      const r = L.scheduleStatus(st, s);
      return { id: s.id, nama: typeName(s.id), status: r.status, kelas: L.STATUS[r.status].kelas, progres: r.progres, teks: tr(r.sisaKm >= 0 ? '{n} km lagi' : '{n} km melewati batas').replace('{n}', L.fmtNum(Math.abs(r.sisaKm))) };
    });
  }
  // Motor contoh yang bisa diganti pengunjung.
  const CONTOH = { matic: '#B3163F', bebek: '#F2B01E', sport: '#98A1B1' };
  let jenis = 'matic', lepasGulir = null;

  function topbar(c) {
    const link = (id, t) => '<button type="button" data-action="jump" data-to="' + id + '">' + t + '</button>';
    return '<div class="lp-top"><a class="lp-brand" href="' + (c.hasVehicles ? '#/tentang' : '#/') + '">' + c.logo + '<span>Moto<span class="pit">Pit</span></span></a>' +
      '<div class="lp-links">' + link('lp-fitur', tr('Fitur')) + link('lp-cara', tr('Cara pakai')) + link('lp-data', tr('Keamanan data')) + link('lp-tanya', tr('Tanya jawab')) + '</div>' +
      c.fullBtn +
      (c.hasVehicles ? '<a class="btn small primary" href="#/">' + tr('Buka aplikasi') + '</a>'
        : c.sync ? '<button type="button" class="btn small" data-action="sync-start">' + tr('Masuk') + '</button>' : '') + '</div>';
  }

  function cta(c) {
    if (c.hasVehicles) return '<a class="btn primary" href="#/">' + c.icon('gauge') + tr('Buka aplikasi') + '</a><a class="btn" href="#/kendaraan/baru">' + c.icon('plus') + tr('Tambah motor') + '</a>';
    return '<a class="btn primary" href="#/kendaraan/baru">' + c.icon('plus') + tr('Tambah motor') + '</a>' +
      '<button type="button" class="btn" data-action="load-demo">' + tr('Mulai dengan contoh') + '</button>';
  }

  function page(c) {
    const icon = c.icon;
    const chip = '<span class="chip-demo">' + tr('Contoh') + '</span>';
    const li = (t) => '<li>' + icon('check') + '<span>' + t + '</span></li>';
    const fact = (ic, t, d) => '<div class="lp-fact">' + icon(ic) + '<div><h3>' + t + '</h3><p>' + d + '</p></div></div>';
    const faq = (q, a) => '<details><summary>' + q + icon('down') + '</summary><p>' + a + '</p></details>';
    const nota = (tgl, judul, km, rp) => '<div class="lp-nota"><time>' + tgl + '</time><div><strong>' + judul + '</strong><span>' + km + '</span></div><b class="num">' + rp + '</b></div>';
    const hari = (n) => L.fmtDate(L.addDays(L.todayISO(), -n), { day: 'numeric', month: 'short' });

    const bagian = (id, i) => { const t = D.TYPES.find((x) => x.id === id); return '<div class="lp-babak lp-bagian" data-babak="' + (i + 1) + '"><h2>' + t.nama + '</h2><p>' + t.ringkas + '</p><p class="lp-tanda"><strong>' + tr('Tandanya perlu dicek:') + '</strong> ' + t.tanda[0].charAt(0).toLowerCase() + t.tanda[0].slice(1) + '.</p></div>'; };

    return '<div class="lp">' +
      // ---------- Pembuka dan cerita per bagian: panggung menempel, kamera pindah mengikuti gulir ----------
      '<div class="lp-cerita" style="--n:' + CERITA.length + '"><section class="lp-hero stage" data-jenis="perkenalan" data-babak="0"><div class="lp-in"><div class="lp-kiri"><div class="lp-say lp-babak aktif" data-babak="0"><h1><span>' + (I.get() === 'en' ? 'Service' : 'Servis') + '</span> <span>' + tr('sebelum') + '</span> <span>' + tr('mogok.') + '</span></h1>' +
      '<p>' + tr('MotoPit mencatat setiap servis motor Anda dan menghitung mana yang sudah lewat, segera, atau masih aman.') + '</p>' +
      '<div class="btn-row">' + cta(c) + '</div>' +
      '<p class="lp-small">' + tr('Langsung dipakai tanpa akun. Data tersimpan di perangkat Anda.') + '</p></div>' + CERITA.map(bagian).join('') + '</div>' +
      '<div class="lp-motor"><div class="stage-bike" role="img" aria-label="' + tr('Ilustrasi 3D motor dengan tanda jadwal servis') + '">' + icon('moto').replace('<svg', '<svg class="stage-datar"') + '</div>' +
      '<div class="lp-geser"><div class="lp-demo-head"><strong><span id="lp-pesan" aria-live="polite">' + ajak() + '</span> ' + chip + '</strong><div class="lp-jenis" role="group" aria-label="' + tr('Jenis motor') + '">' +
      [['matic', tr('Matic')], ['bebek', tr('Bebek')], ['sport', tr('Sport')]].map((j) => '<button type="button" class="stage-btn" data-lp-jenis="' + j[0] + '" aria-pressed="' + (j[0] === jenis) + '">' + j[1] + '</button>').join('') + '</div></div>' +
      '<div class="odo" id="lp-odo" aria-hidden="true">' + digits(DEMO.awal).map((d, i) => '<span class="d' + (i === 0 ? ' lead' : '') + '"><span class="win"><span class="reel" style="--n:' + d + '">' + reel + '</span></span></span>').join('') + '<span class="unit">km</span></div>' +
      '<input type="range" id="lp-range" min="' + DEMO.min + '" max="' + DEMO.max + '" step="50" value="' + DEMO.awal + '" aria-label="' + tr('Odometer contoh') + '">' +
      '<p class="lp-small">' + tr('Angka contoh, bukan anjuran pabrikan.') + '</p></div></div></div>' + window.MCSuasana.alam() +
      '<div class="spots" aria-hidden="true">' + demoRows(DEMO.awal).map((r, i) => '<div class="spot ' + r.kelas + '" data-part="' + r.id + '" data-big="' + (i < 3 ? 1 : 0) + '"><i></i><span><b>' + r.nama + '</b><small>' + r.teks + '</small></span></div>').join('') + '</div>' +
      window.MCSuasana.tombol(c.petunjuk()) +
      '<div class="lp-rel" role="group" aria-label="' + tr('Bagian motor') + '">' + [['moto', tr('Pembuka')]].concat(CERITA.map((id) => ['p_' + id, typeName(id)])).map((x, i) => '<button type="button" data-ke="' + i + '" aria-label="' + x[1] + '" title="' + x[1] + '"' + (i ? '' : ' aria-current="true"') + '>' + icon(x[0]) + '</button>').join('') + '</div></section></div>' +

      // ---------- Fitur ----------
      '<section class="lp-sec lp-merah" id="lp-fitur"><div class="lp-in lp-pair"><div class="lp-text"><h2>' + tr('Nota servis tidak perlu dicari lagi') + '</h2>' +
      '<p>' + tr('Setiap servis tersimpan dengan tanggal, odometer, bengkel, biaya, suku cadang, dan foto notanya.') + '</p><ul class="lp-list">' +
      li(tr('Cari dan saring menurut motor, bengkel, jenis servis, atau tanggal.')) + li(tr('Lihat total biaya per motor dan per bulan.')) + li(tr('Cetak ke PDF atau ekspor ke CSV, misalnya saat motor dijual.')) + '</ul></div>' +
      '<div class="lp-notas" role="img" aria-label="' + tr('Contoh tampilan riwayat servis') + '"><div class="lp-demo-head"><strong>' + tr('Riwayat servis') + '</strong>' + chip + '</div>' +
      nota(hari(12), typeName('oli_mesin'), L.fmtNum(28100) + ' km', L.fmtRp(65000)) + nota(hari(47), typeName('rem'), L.fmtNum(26900) + ' km', L.fmtRp(120000)) + nota(hari(96), typeName('busi'), L.fmtNum(24950) + ' km', L.fmtRp(35000)) +
      '<div class="lp-total"><span>' + tr('Total biaya tercatat') + '</span><b class="num">' + L.fmtRp(220000) + '</b></div></div></div></section>' +

      (c.sync ? '<section class="lp-sec"><div class="lp-in lp-pair flip"><div class="lp-text"><h2>' + tr('Dicatat di HP, terbuka di laptop') + '</h2>' +
        '<p>' + tr('Aktifkan sinkronisasi bila Anda memakai lebih dari satu perangkat. Masuk dengan email yang sama, lalu motor, jadwal, dan riwayat ikut tersalin.') + '</p><ul class="lp-list">' +
        li(tr('Opsional: tanpa akun pun MotoPit berfungsi penuh di satu perangkat.')) + li(tr('Tetap bisa mencatat saat offline; perubahan dikirim setelah tersambung lagi.')) + '</ul><div class="btn-row" style="margin-top:22px"><a class="btn" href="#/sinkron">' + icon('phone') + tr('Lihat cara sinkron') + '</a></div></div>' +
        '<div class="lp-devices" aria-hidden="true"><div class="lp-laptop"><div><i></i><i></i><i></i><i></i><i></i></div><div><b class="num">' + L.fmtNum(DEMO.awal) + ' km</b><u></u><u></u></div></div><div class="lp-phone"><b class="num">' + L.fmtNum(DEMO.awal) + ' km</b><u></u><u></u><u></u></div></div></div></section>' : '') +

      '<section class="lp-sec lp-alt"><div class="lp-in"><h2>' + tr('Dibuat untuk dipakai setiap hari') + '</h2><div class="lp-facts">' +
      fact('moto', tr('Beberapa motor sekaligus'), tr('Tiap motor punya odometer, jadwal, dan riwayat sendiri.')) +
      fact('bell', tr('Pengingat yang bisa diatur'), tr('Tentukan seberapa awal Anda diingatkan, atau tunda bila belum sempat.')) +
      fact('camera', tr('Foto motor otomatis'), tr('Isi merek dan model, lalu fotonya dicarikan dari Wikipedia bila Anda mengizinkan.')) +
      fact('book', tr('Panduan perawatan'), tr('Penjelasan singkat tentang yang diperiksa dan kapan sebaiknya ke bengkel.')) +
      '</div></div></section>' +

      // ---------- Cara pakai (memang berurutan) ----------
      '<section class="lp-sec lp-jalan" id="lp-cara"><div class="lp-in"><h2>' + tr('Tiga langkah untuk mulai') + '</h2><ol class="lp-steps">' +
      '<li><h3>' + tr('Tambah motor') + '</h3><p>' + tr('Isi nama, jenis, dan angka odometer sekarang.') + '</p></li>' +
      '<li><h3>' + tr('Atur jadwal') + '</h3><p>' + tr('Sesuaikan interval dengan buku manual atau saran bengkel Anda.') + '</p></li>' +
      '<li><h3>' + tr('Catat sambil jalan') + '</h3><p>' + tr('Perbarui odometer sesekali dan catat tiap servis. Jadwal berikutnya dihitung ulang.') + '</p></li></ol></div></section>' +

      // ---------- Data ----------
      '<section class="lp-sec" id="lp-data"><div class="lp-in lp-pair"><div class="lp-text"><h2>' + tr('Anda yang menentukan ke mana data pergi') + '</h2><p>' + tr('Tidak ada iklan dan tidak ada pelacak di MotoPit.') + '</p></div>' +
      '<dl class="lp-dl"><dt>' + tr('Tanpa akun') + '</dt><dd>' + tr('Semua catatan disimpan hanya di browser perangkat ini.') + '</dd>' +
      (c.sync ? '<dt>' + tr('Dengan sinkronisasi') + '</dt><dd>' + tr('Salinan disimpan di database online (Supabase) yang dikelola pembuat MotoPit. Pengguna lain tidak bisa membukanya; pengelola secara teknis bisa.') + '</dd>' : '') +
      '<dt>' + tr('Ambil atau hapus') + '</dt><dd>' + tr('Unduh cadangan atau hapus semua data kapan saja dari Pengaturan.') + '</dd></dl></div></section>' +

      // ---------- Tanya jawab ----------
      '<section class="lp-sec lp-alt" id="lp-tanya"><div class="lp-in lp-pair top"><h2>' + tr('Yang sering ditanyakan') + '</h2><div class="lp-faq">' +
      faq(tr('Apakah MotoPit membaca odometer motor saya?'), tr('Tidak. MotoPit tidak terhubung ke motor, jadi angkanya Anda yang masukkan. Cukup sesekali, misalnya saat mengisi bensin.')) +
      faq(tr('Dari mana angka interval servisnya?'), tr('Dari Anda. MotoPit mengisi contoh awal supaya cepat mulai, tetapi angka yang tepat ada di buku manual motor atau dari bengkel Anda.')) +
      faq(tr('Bagaimana memindahkan data ke perangkat lain?'), c.sync ? tr('Aktifkan sinkronisasi di Pengaturan, atau unduh cadangan lalu impor di perangkat lain.') : tr('Unduh cadangan di Pengaturan, lalu impor di perangkat lain.')) +
      faq(tr('Apakah ini menggantikan pemeriksaan mekanik?'), tr('Tidak. MotoPit mencatat dan mengingatkan. Kondisi motor tetap perlu diperiksa langsung oleh mekanik.')) +
      '</div></div></section>' +

      // ---------- Penutup ----------
      '<section class="lp-end">' + window.MCSuasana.alam() + '<div class="lp-in"><img src="' + c.logoFull + '" alt="' + tr('Logo MotoPit') + '" width="120" height="120" loading="lazy"><div><h2>' + tr('Mulai dari angka odometer hari ini') + '</h2><div class="btn-row">' + cta(c) + '</div></div></div></section>' +
      '<footer class="lp-foot"><div class="lp-in"><span>MotoPit 2.3</span><a href="#/edukasi">' + tr('Panduan perawatan') + '</a><a href="#/pengaturan">' + tr('Pengaturan') + '</a></div></footer></div>';
  }

  function mount(c) {
    const range = document.getElementById('lp-range');
    if (!range) return;
    const reels = Array.from(document.querySelectorAll('#lp-odo .reel'));
    const tanda = Array.from(document.querySelectorAll('.lp-hero .spot'));
    const pilih = Array.from(document.querySelectorAll('[data-lp-jenis]'));
    let dulu = Number(range.value), km0 = dulu;
    const pesan = document.getElementById('lp-pesan');
    const show = () => {
      const km = Number(range.value), rows = demoRows(km);
      digits(km).forEach((d, i) => reels[i].style.setProperty('--n', d));
      range.style.setProperty('--isi', (km - DEMO.min) / (DEMO.max - DEMO.min) * 100 + '%');
      range.setAttribute('aria-valuetext', L.fmtNum(km) + ' km. ' + rows.map((r) => r.nama + ': ' + r.teks).join(', '));
      rows.forEach((r, i) => {
        ['st-lewat', 'st-segera', 'st-aman'].forEach((k) => tanda[i].classList.toggle(k, k === r.kelas));
        tanda[i].querySelector('small').textContent = r.teks;
      });
      c.show3D({ jenis: jenis === 'matic' ? 'aerox' : jenis, warna: CONTOH[jenis], plat: '', laju: window.MCLaju.profil({ jenis, model: { matic: 'Aerox Alpha', bebek: 'Supra X 125', sport: 'Ninja H2' }[jenis] }), seg: rows.map((r) => ({ c: c.warnaStatus[r.status], p: Math.max(0.04, Math.min(1, r.progres)) })) }, 'contoh:' + jenis);
      if (km !== dulu) c.gas((km - dulu) / 60);
      dulu = km;
      const lewat = rows.filter((r) => r.kelas === 'st-lewat').length, t = lewat ? tr('{n} servis sudah lewat').replace('{n}', lewat) : ajak();
      if (pesan.textContent !== t) pesan.textContent = t;
    };
    range.addEventListener('input', () => { km0 = Number(range.value); show(); });
    // Gas yang ditahan menambah odometer contoh, sehingga jadwal ikut berubah di depan mata.
    window.MCSuasana.saatJalan = (v, dt) => {
      if (!range.isConnected) { window.MCSuasana.saatJalan = null; return; }
      if (!v) { if (km0 >= DEMO.max) { km0 = DEMO.min; range.value = km0; c.rayakan(); show(); } return; }
      km0 = Math.min(DEMO.max, km0 + v * dt * 620);
      const bulat = Math.round(km0 / 50) * 50;
      if (bulat !== Number(range.value)) { range.value = bulat; show(); }
    };

    // Cerita per bagian: posisi gulir menentukan babak yang tampil dan bagian yang disorot kamera.
    const cerita = document.querySelector('.lp-cerita'), hero = document.querySelector('.lp-hero'), panel = Array.from(document.querySelectorAll('.lp-babak')), rel = Array.from(document.querySelectorAll('.lp-rel button'));
    let babak = 0;
    const jarak = () => (cerita.offsetHeight - hero.offsetHeight) / CERITA.length;
    const gulir = () => {
      if (!cerita.isConnected) { window.removeEventListener('scroll', gulir); return; }
      const j = jarak(), y = hero.getBoundingClientRect().top - cerita.getBoundingClientRect().top;
      const letak = y / j + 0.55, n = j > 40 ? Math.max(0, Math.min(CERITA.length, Math.floor(letak))) : 0;
      // Tepat di batas dua babak, guliran kecil tidak membolak-balik isinya.
      if (n === babak || (j > 40 && (n === babak + 1 && letak - n < 0.04 || n === babak - 1 && babak - letak < 0.04))) return;
      babak = n; hero.dataset.babak = n;
      panel.forEach((p) => p.classList.toggle('aktif', Number(p.dataset.babak) === n));
      rel.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      c.sorot(n ? CERITA[n - 1] : null);
    };
    if (lepasGulir) lepasGulir();
    window.addEventListener('scroll', gulir, { passive: true });
    lepasGulir = () => window.removeEventListener('scroll', gulir);
    rel.forEach((b, i) => b.addEventListener('click', () => window.scrollTo({ top: window.scrollY + cerita.getBoundingClientRect().top - parseFloat(getComputedStyle(hero).top || 0) + i * jarak() + (i ? 4 : 0), behavior: document.documentElement.dataset.gerak === 'tidak' ? 'auto' : 'smooth' })));
    window.MCSuasana.tata(hero);
    pilih.forEach((b) => b.addEventListener('click', () => { jenis = b.dataset.lpJenis; pilih.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); show(); }));
    show();
  }

  window.MCLanding = { topbar, page, mount };
})();
