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
  const DEMO_SCH = [['oli_mesin', 26900, 2000], ['rem', 24000, 6000], ['busi', 22500, 8000]];
  const demoState = (km) => ({
    vehicles: [{ id: 'd', odometer: km }], services: [],
    schedules: DEMO_SCH.map((s) => ({ id: s[0], vehicleId: 'd', intervalKm: s[2], intervalBulan: null, lastKm: s[1], lastDate: null, ingatKm: 300, ingatHari: 7, aktif: true }))
  });
  const typeName = (id) => { const t = D.TYPES.find((x) => x.id === id); return t ? t.nama : id; };
  const reel = '0123456789'.split('').map((x) => '<b>' + x + '</b>').join('');
  const digits = (km) => String(km).padStart(6, '0').split('');

  function demoRows(km, icon) {
    const st = demoState(km);
    return st.schedules.map((s) => {
      const r = L.scheduleStatus(st, s), m = L.STATUS[r.status];
      const teks = tr(r.sisaKm >= 0 ? '{n} km lagi' : '{n} km melewati batas').replace('{n}', L.fmtNum(Math.abs(r.sisaKm)));
      return '<li><div><strong>' + typeName(s.id) + '</strong><span>' + teks + '</span></div>' +
        '<span class="status ' + m.kelas + '">' + icon(m.ikon) + m.label + '</span>' +
        '<div class="bar ' + m.kelas + '"><i style="transform:scaleX(' + r.progres.toFixed(3) + ')"></i></div></li>';
    }).join('');
  }

  function topbar(c) {
    const lang = ['id', 'en'].map((l) => '<label class="lp-lang"><input type="radio" name="bahasa" data-lang-pick value="' + l + '"' + (I.get() === l ? ' checked' : '') + '><span lang="' + l + '" title="' + (l === 'id' ? 'Bahasa Indonesia' : 'English') + '">' + l.toUpperCase() + '</span></label>').join('');
    const link = (id, t) => '<button type="button" data-action="jump" data-to="' + id + '">' + t + '</button>';
    return '<div class="lp-top"><a class="lp-brand" href="' + (c.hasVehicles ? '#/tentang' : '#/') + '">' + c.logo + '<span>Moto<span class="pit">Pit</span></span></a>' +
      '<div class="lp-links">' + link('lp-fitur', tr('Fitur')) + link('lp-cara', tr('Cara pakai')) + link('lp-data', tr('Keamanan data')) + link('lp-tanya', tr('Tanya jawab')) + '</div>' +
      '<div class="lp-langs" role="radiogroup" aria-label="' + tr('Bahasa') + '">' + lang + '</div>' + c.fullBtn +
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

    return '<div class="lp">' +
      // ---------- Pembuka ----------
      '<section class="lp-hero"><div class="lp-in"><div class="lp-say"><h1>' + tr('Catat servis motor, tahu kapan servis berikutnya.') + '</h1>' +
      '<p>' + tr('Simpan riwayat, biaya, dan odometer semua motor Anda. MotoPit menghitung mana yang sudah lewat, segera, atau masih aman.') + '</p>' +
      '<div class="btn-row">' + cta(c) + '</div>' +
      '<p class="lp-small">' + tr('Langsung dipakai tanpa akun. Data tersimpan di perangkat Anda.') + '</p></div>' +
      '<div class="lp-demo"><div class="lp-demo-head"><strong>' + tr('Coba geser odometernya') + '</strong>' + chip + '</div>' +
      '<div class="odo" id="lp-odo" aria-hidden="true">' + digits(DEMO.awal).map((d, i) => '<span class="d' + (i === 0 ? ' lead' : '') + '"><span class="win"><span class="reel" style="--n:' + d + '">' + reel + '</span></span></span>').join('') + '<span class="unit">km</span></div>' +
      '<input type="range" id="lp-range" min="' + DEMO.min + '" max="' + DEMO.max + '" step="50" value="' + DEMO.awal + '" aria-label="' + tr('Odometer contoh') + '">' +
      '<ul id="lp-rows">' + demoRows(DEMO.awal, icon) + '</ul>' +
      '<p class="lp-small">' + tr('Angka contoh, bukan anjuran pabrikan.') + '</p></div></div></section>' +

      // ---------- Fitur ----------
      '<section class="lp-sec" id="lp-fitur"><div class="lp-in lp-pair"><div class="lp-text"><h2>' + tr('Nota servis tidak perlu dicari lagi') + '</h2>' +
      '<p>' + tr('Setiap servis tersimpan dengan tanggal, odometer, bengkel, biaya, suku cadang, dan foto notanya.') + '</p><ul class="lp-list">' +
      li(tr('Cari dan saring menurut motor, bengkel, jenis servis, atau tanggal.')) + li(tr('Lihat total biaya per motor dan per bulan.')) + li(tr('Cetak ke PDF atau ekspor ke CSV, misalnya saat motor dijual.')) + '</ul></div>' +
      '<div class="lp-notas" role="img" aria-label="' + tr('Contoh tampilan riwayat servis') + '"><div class="lp-demo-head"><strong>' + tr('Riwayat servis') + '</strong>' + chip + '</div>' +
      nota(hari(12), typeName('oli_mesin'), L.fmtNum(28100) + ' km', L.fmtRp(65000)) + nota(hari(47), typeName('rem'), L.fmtNum(26900) + ' km', L.fmtRp(120000)) + nota(hari(96), typeName('busi'), L.fmtNum(24950) + ' km', L.fmtRp(35000)) +
      '<div class="lp-total"><span>' + tr('Total biaya tercatat') + '</span><b class="num">' + L.fmtRp(220000) + '</b></div></div></div></section>' +

      (c.sync ? '<section class="lp-sec lp-alt"><div class="lp-in lp-pair flip"><div class="lp-text"><h2>' + tr('Dicatat di HP, terbuka di laptop') + '</h2>' +
        '<p>' + tr('Aktifkan sinkronisasi bila Anda memakai lebih dari satu perangkat. Masuk dengan email yang sama, lalu motor, jadwal, dan riwayat ikut tersalin.') + '</p><ul class="lp-list">' +
        li(tr('Opsional: tanpa akun pun MotoPit berfungsi penuh di satu perangkat.')) + li(tr('Tetap bisa mencatat saat offline; perubahan dikirim setelah tersambung lagi.')) + '</ul></div>' +
        '<div class="lp-devices" aria-hidden="true"><div class="lp-laptop"><div><i></i><i></i><i></i><i></i><i></i></div><div><b class="num">' + L.fmtNum(DEMO.awal) + ' km</b><u></u><u></u><u></u></div></div><div class="lp-phone"><b class="num">' + L.fmtNum(DEMO.awal) + ' km</b><u></u><u></u><u></u></div></div></div></section>' : '') +

      '<section class="lp-sec"><div class="lp-in"><h2>' + tr('Dibuat untuk dipakai setiap hari') + '</h2><div class="lp-facts">' +
      fact('moto', tr('Beberapa motor sekaligus'), tr('Tiap motor punya odometer, jadwal, dan riwayat sendiri.')) +
      fact('bell', tr('Pengingat yang bisa diatur'), tr('Tentukan seberapa awal Anda diingatkan, atau tunda bila belum sempat.')) +
      fact('camera', tr('Foto motor otomatis'), tr('Isi merek dan model, lalu fotonya dicarikan dari Wikipedia bila Anda mengizinkan.')) +
      fact('book', tr('Panduan perawatan'), tr('Penjelasan singkat tentang yang diperiksa dan kapan sebaiknya ke bengkel.')) +
      '</div></div></section>' +

      // ---------- Cara pakai (memang berurutan) ----------
      '<section class="lp-sec lp-alt" id="lp-cara"><div class="lp-in"><h2>' + tr('Tiga langkah untuk mulai') + '</h2><ol class="lp-steps">' +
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
      '<section class="lp-end"><div class="lp-in"><img src="' + c.logoFull + '" alt="' + tr('Logo MotoPit') + '" width="120" height="120" loading="lazy"><div><h2>' + tr('Mulai dari angka odometer hari ini') + '</h2><div class="btn-row">' + cta(c) + '</div></div></div></section>' +
      '<footer class="lp-foot"><div class="lp-in"><span>MotoPit 1.4</span><a href="#/edukasi">' + tr('Panduan perawatan') + '</a><a href="#/pengaturan">' + tr('Pengaturan') + '</a></div></footer></div>';
  }

  function mount(c) {
    const range = document.getElementById('lp-range');
    if (!range) return;
    const reels = Array.from(document.querySelectorAll('#lp-odo .reel'));
    const rows = document.getElementById('lp-rows');
    const show = () => {
      const km = Number(range.value);
      digits(km).forEach((d, i) => reels[i].style.setProperty('--n', d));
      range.style.setProperty('--isi', (km - DEMO.min) / (DEMO.max - DEMO.min) * 100 + '%');
      range.setAttribute('aria-valuetext', L.fmtNum(km) + ' km');
      // Perbarui di tempat supaya batang bergerak halus.
      const tmp = document.createElement('ul');
      tmp.innerHTML = demoRows(km, c.icon);
      Array.from(rows.children).forEach((li, i) => {
        const n = tmp.children[i];
        li.children[0].lastChild.textContent = n.children[0].lastChild.textContent;
        if (li.children[1].className !== n.children[1].className) li.replaceChild(n.children[1], li.children[1]);
        const bar = n.lastElementChild;
        li.lastElementChild.className = bar.className;
        li.lastElementChild.firstChild.style.transform = bar.firstChild.style.transform;
      });
    };
    range.addEventListener('input', show);
    show();
  }

  window.MCLanding = { topbar, page, mount };
})();
