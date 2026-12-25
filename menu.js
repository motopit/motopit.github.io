/* Menu MotoPit: rel samping di laptop, bilah bawah di ponsel.
   Lima menu adalah lima tempat di satu jalan. Berpindah menu = pengendara kecil di kaki menu melaju ke tempat itu. */
(function () {
  'use strict';
  const tr = window.MCI18n ? window.MCI18n.tr : (s) => s;

  const svg = (isi) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + isi + '</svg>';
  // Ikon dua nada; bagian yang diberi kelas bergerak sendiri saat disorot atau dipilih.
  const IKON = {
    beranda: svg('<path class="isi" d="M5.500 10.500 12 5l6.500 5.500V20h-13z"/><path class="atap" d="M3 11.300 12 4l9 7.300"/><path d="M5.500 10.500V20h13v-9.500"/><path class="pintu" d="M10 20v-5.500h4V20"/>'),
    jadwal: svg('<rect class="isi" x="3.500" y="5" width="17" height="15.500" rx="3"/><rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17"/><path class="cincin-kal" d="M8 3v4M16 3v4"/><path class="centang" pathLength="1" d="m8.800 15.200 2.300 2.200 4.200-4.300"/>'),
    riwayat: svg('<circle class="isi" cx="12.500" cy="12" r="8.500"/><path d="M4.600 9A8.500 8.500 0 1 1 4 12.500"/><path d="M3.500 4.500V9H8"/><path class="jarum" d="M12.500 12V7.500"/><path d="M12.500 12l3 2"/>'),
    kendaraan: svg('<g class="motor"><path class="isi" d="M5.500 16.500 9 10h5l4.500 6.500z"/><g class="roda"><circle cx="5.500" cy="16.500" r="3.500"/><path d="M5.500 14.800v3.400" stroke-width="1.300"/></g><g class="roda"><circle cx="18.500" cy="16.500" r="3.500"/><path d="M18.500 14.800v3.400" stroke-width="1.300"/></g><path d="M5.500 16.500 9 10h5l4.500 6.500M14 10l-2-4h3M9 10 7.500 7H5"/></g>'),
    pengaturan: svg('<path d="M3.500 6h17M3.500 12h17M3.500 18h17"/><circle class="tuas t1" cx="15.500" cy="6" r="2.500"/><circle class="tuas t2" cx="8.500" cy="12" r="2.500"/><circle class="tuas t3" cx="14" cy="18" r="2.500"/>')
  };
  const MENU = [
    ['beranda', '#/', 'Beranda'], ['jadwal', '#/jadwal', 'Jadwal'], ['riwayat', '#/riwayat', 'Riwayat'],
    ['kendaraan', '#/kendaraan', 'Kendaraan'], ['pengaturan', '#/pengaturan', 'Pengaturan']
  ];
  const nama = { beranda: () => tr('Beranda'), jadwal: () => tr('Jadwal'), riwayat: () => tr('Riwayat'), kendaraan: () => tr('Kendaraan'), pengaturan: () => tr('Pengaturan') };

  const pohon = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0c1-9 1-15-1-22" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M-1-22c-4-5-10-5-14-1 5-1 9 0 14 1zm0 0c-2-6 1-10 6-12-1 4-2 8-6 12zm0 0c4-5 10-5 14-1-5-1-9 0-14 1zm0 0c-6-3-8 1-9 6 3-3 5-5 9-6zm0 0c6-2 8 2 8 6-2-3-4-5-8-6z"/></g>';
  const rumah = (x, y) => '<path d="M' + x + ' ' + y + 'v-10l9-7 9 7v10z"/>';

  /** Pemandangan di kaki menu. Lapisannya digeser oleh CSS memakai --i (urutan menu yang aktif). */
  const pemandangan = () => '<div class="nl" aria-hidden="true"><i class="nl-surya"></i><i class="nl-bintang"></i>' +
    '<svg class="nl-jauh" viewBox="0 0 420 90" width="420" height="90"><path d="M0 90V58c22-6 34-30 52-34l9 5 8-4c18 12 28 36 52 40 24-2 34-22 52-24 22 2 34 20 58 22 26-6 40-44 62-50l9 6 9-5c20 14 32 46 56 50 20 0 34-14 53-16v42z"/></svg>' +
    '<svg class="nl-dekat" viewBox="0 0 560 60" width="560" height="60"><path d="M0 60V42c50-14 90-6 140-2s92-14 150-8 96 14 150 4 84-6 120 2v22z"/>' + pohon(38, 41, 0.9) + rumah(92, 42) + pohon(158, 42, 0.75) + rumah(226, 40) + pohon(262, 36, 1) + pohon(338, 39, 0.8) + rumah(392, 44) + pohon(438, 42, 0.95) + rumah(500, 40) + pohon(536, 40, 0.8) + '</svg><i class="nl-jalan"></i></div>';

  /** Pengendara kecil; warna bodinya mengikuti motor yang dipilih (--cm). */
  const pengendara = () => '<button type="button" class="nl-motor" data-klakson aria-label="' + tr('Bunyikan klakson') + '" title="' + tr('Bunyikan klakson') + '"><span class="nl-tin" aria-hidden="true">' + tr('Tin tin!') + '</span>' +
    '<svg viewBox="0 0 72 62" aria-hidden="true"><g class="nl-angin"><path d="M-2 34h-12M-4 44h-16M0 52h-9"/></g><g class="nl-bodi">' +
    '<path class="lengan" d="M33 17l13 7"/><path class="badan" d="M27 33c-1-9 0-15 5-18"/><circle class="helm" cx="35" cy="9" r="7.500"/><path class="kaca" d="M37 6.500h5.200a7.600 7.600 0 0 1-.3 5H37z"/>' +
    '<path class="bodi" d="M9 42c0-7 4-11 11-11h15l4 10h7l3-17 5-1c5 5 8 11 9 18-6-1-11 2-12 8H29c-1-6-5-9-11-9-3 0-6 1-9 2z"/><path class="jok" d="M12 31.500c5-3 16-3 23-1l1 3.500H11z"/><path class="stang" d="M50 24l-5-3"/><path class="kaki" d="M28 33l10 3 2 9"/><circle class="lampu" cx="56" cy="29" r="2.200"/></g>' +
    '<g class="nl-roda"><circle cx="18" cy="50" r="8"/><path d="M18 45v10M13 50h10"/></g><g class="nl-roda"><circle cx="57" cy="50" r="8"/><path d="M57 45v10M52 50h10"/></g></svg></button>';

  function salam() {
    const j = new Date().getHours();
    return j >= 4 && j < 11 ? tr('Selamat pagi') : j >= 11 && j < 15 ? tr('Selamat siang') : j >= 15 && j < 18 ? tr('Selamat sore') : tr('Selamat malam');
  }

  function bangun(nav, c) {
    nav.innerHTML = pemandangan() + '<div class="nav-brand">' + c.logo + '<span>Moto<span class="pit">Pit</span></span></div><div class="nav-sapa"></div>' +
      '<div class="nav-items"><i class="nav-raba" aria-hidden="true"></i><i class="nav-ind" aria-hidden="true"></i>' + MENU.map((m) =>
        '<a href="' + m[1] + '" data-nav="' + m[0] + '"><i class="nav-ik">' + IKON[m[0]] + '</i><span class="nav-nm">' + nama[m[0]]() + '</span><b class="nav-jml" hidden></b></a>').join('') + '</div>' +
      '<div class="nav-kaki">' + (c.sinkron ? '<a class="nav-about" href="#/sinkron">' + c.icon('phone') + tr('Sinkron perangkat') + '</a>' : '') + '<a class="nav-about" href="#/tentang">' + c.icon('info') + tr('Tentang MotoPit') + '</a></div>' + pengendara();
    const items = nav.querySelector('.nav-items');
    if (!nav.dataset.siap) {
      nav.dataset.siap = '1';
      // Sorotan mengikuti penunjuk dari satu menu ke menu berikutnya.
      nav.addEventListener('pointerover', (e) => {
        const a = e.pointerType === 'mouse' && e.target.closest('[data-nav]'), box = nav.querySelector('.nav-items');
        if (!a) { if (!e.target.closest('.nav-items')) box.classList.remove('raba'); return; }
        const i = MENU.findIndex((m) => m[0] === a.dataset.nav);
        box.style.setProperty('--h', i); box.dataset.raba = a.dataset.nav; box.classList.add('raba');
      });
      nav.addEventListener('pointerleave', () => nav.querySelector('.nav-items').classList.remove('raba'));
      nav.addEventListener('click', (e) => {
        const b = e.target.closest('[data-klakson]'); if (!b) return;
        window.MCSuasana.klakson();
        b.classList.remove('tin'); void b.offsetWidth; b.classList.add('tin');
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('tin'), 900);
      });
    }
    return items;
  }

  let lalu = null, henti = 0;
  /** c: { bahasa, aktif, logo, icon, sinkron, esc, dist, motor, warna, lewat, segera, aman, jumlah: {riwayat, kendaraan} } */
  function gambar(nav, c) {
    if (nav.dataset.bahasa !== c.bahasa) { nav.dataset.bahasa = c.bahasa; bangun(nav, c); }
    const i = Math.max(0, MENU.findIndex((m) => m[0] === c.aktif));
    nav.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === c.aktif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      a.classList.remove('pop');
      const b = a.querySelector('.nav-jml'), k = a.dataset.nav;
      const perlu = c.lewat + c.segera, n = k === 'jadwal' ? perlu : c.jumlah[k] || 0;
      const teks = n > 99 ? '99+' : String(n);
      const baca = k === 'jadwal' ? tr(' perlu perhatian') : k === 'riwayat' ? tr(' catatan') : tr(' motor');
      b.hidden = !n; b.className = 'nav-jml' + (k === 'jadwal' ? (c.lewat ? ' lewat' : ' segera') : '');
      const isi = teks + '<span class="sr">' + baca + '</span>';
      if (b.innerHTML !== isi) b.innerHTML = isi;
    });
    nav.style.setProperty('--i', i); nav.dataset.aktif = c.aktif; nav.style.setProperty('--cm', c.warna);
    document.documentElement.dataset.bagian = c.aktif;

    const sapa = nav.querySelector('.nav-sapa');
    let h = '';
    if (c.motor) {
      const total = c.lewat + c.segera + c.aman, kls = c.lewat ? 'lewat' : c.segera ? 'segera' : total ? 'aman' : 'kosong';
      const ket = c.lewat ? tr('{n} servis lewat').replace('{n}', c.lewat) : c.segera ? tr('{n} servis segera').replace('{n}', c.segera) : total ? tr('Semua servis aman') : tr('Belum ada jadwal');
      h = '<button type="button" class="sapa ' + kls + '" data-action="pick-vehicle" aria-label="' + tr('Ganti motor. Motor dipilih: ') + c.esc(c.motor.nama) + '. ' + ket + '" style="--isi:' + (total ? (c.aman / total).toFixed(3) : 0) + '">' +
        '<span class="sapa-cincin"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" pathLength="1"/><circle class="terisi" cx="24" cy="24" r="21" pathLength="1"/></svg><i>' + IKON.kendaraan + '</i></span>' +
        '<span class="sapa-teks"><small>' + salam() + '</small><strong>' + c.esc(c.motor.nama) + '</strong><em>' + ket + '</em></span>' + c.icon('down') + '</button>';
    }
    if (sapa.dataset.isi !== h) { sapa.dataset.isi = h; sapa.innerHTML = h; }

    // Berangkat ke menu berikutnya.
    if (lalu !== null && lalu !== i) {
      nav.dataset.arah = i > lalu ? 'maju' : 'mundur';
      nav.classList.remove('jalan'); void nav.offsetWidth; nav.classList.add('jalan');
      clearTimeout(henti); henti = setTimeout(() => nav.classList.remove('jalan'), 1000);
    }
    lalu = i;
  }

  window.MCMenu = { gambar, ikon: (n) => IKON[n] || '' };
})();
