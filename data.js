/* MotoPit — data statis: jenis perawatan, edukasi, glosarium, dan pembuat data contoh.
 *
 * PENTING: angka `contohKm` dan `contohBulan` di bawah ini hanya CONTOH AWAL agar pengguna
 * tidak mulai dari kosong. Angka ini BUKAN aturan universal. Setiap motor punya interval
 * berbeda; pengguna diminta menyesuaikan dengan buku manual atau saran bengkel/pabrikan.
 */
(function () {
  'use strict';
  const tr = window.MCI18n.tr;
  /** Membungkus objek teks agar setiap dibaca mengikuti bahasa yang sedang dipilih. */
  const localized = (o) => {
    const out = {};
    Object.keys(o).forEach((k) => {
      const v = o[k];
      Object.defineProperty(out, k, { enumerable: true, get: () => typeof v === 'string' && k !== 'id' ? tr(v) : Array.isArray(v) ? v.map(tr) : v });
    });
    return out;
  };

  /** @typedef {'matic'|'bebek'|'sport'} JenisMotor */

  /**
   * Jenis perawatan bawaan.
   * `cocok(v)` menentukan apakah jenis ini relevan untuk motor v (dipakai saat menyarankan).
   */
  const TYPES_ID = [
    {
      id: 'oli_mesin', nama: 'Ganti oli mesin', contohKm: 3000, contohBulan: 3,
      cocok: () => true,
      ringkas: 'Oli melumasi dan mendinginkan komponen mesin. Oli yang sudah lama kehilangan kemampuan melindungi mesin.',
      diperiksa: ['Volume oli lewat jendela atau tongkat ukur', 'Warna dan kekentalan oli', 'Rembesan di sekitar mesin'],
      tanda: ['Suara mesin lebih kasar dari biasanya', 'Lampu indikator oli menyala (jika ada)', 'Oli terlihat sangat hitam atau berkurang cepat'],
      bengkel: 'Jika oli cepat berkurang, ada rembesan, atau lampu indikator menyala.'
    },
    {
      id: 'oli_gardan', nama: 'Oli gardan', contohKm: 8000, contohBulan: 8,
      cocok: (v) => v.jenis === 'matic',
      ringkas: 'Pada motor matic, oli gardan melumasi gigi di bagian roda belakang. Volumenya kecil tetapi tetap perlu diganti berkala.',
      diperiksa: ['Kondisi oli gardan saat diganti', 'Rembesan di sekitar baut gardan'],
      tanda: ['Bunyi dengung dari roda belakang', 'Rembesan oli di dekat roda belakang'],
      bengkel: 'Jika ada bunyi dengung atau rembesan di sekitar gardan.'
    },
    {
      id: 'filter_udara', nama: 'Filter udara', contohKm: 12000, contohBulan: 12,
      cocok: () => true,
      ringkas: 'Filter menyaring debu sebelum udara masuk ke mesin. Filter kotor bisa membuat tarikan berat dan boros.',
      diperiksa: ['Tingkat kotoran filter', 'Kerusakan atau sobek pada elemen filter'],
      tanda: ['Tarikan terasa berat', 'Konsumsi bensin terasa lebih boros'],
      bengkel: 'Jika sering melewati jalan berdebu, minta bengkel memeriksa lebih sering.'
    },
    {
      id: 'busi', nama: 'Busi', contohKm: 8000, contohBulan: 8,
      cocok: () => true,
      ringkas: 'Busi memercikkan api untuk membakar bahan bakar. Busi aus bisa membuat motor susah hidup.',
      diperiksa: ['Kondisi ujung elektroda', 'Celah busi', 'Kerak atau warna yang tidak wajar'],
      tanda: ['Motor susah dihidupkan', 'Mesin tersendat saat digas'],
      bengkel: 'Jika motor sering susah hidup atau tersendat walau busi baru.'
    },
    {
      id: 'rem', nama: 'Rem dan kampas rem', contohKm: 4000, contohBulan: 4,
      cocok: () => true,
      ringkas: 'Pemeriksaan ketebalan kampas, minyak rem, dan respons tuas atau pedal rem.',
      diperiksa: ['Ketebalan kampas rem depan dan belakang', 'Level dan warna minyak rem (rem cakram)', 'Jarak main tuas atau pedal'],
      tanda: ['Bunyi mencicit atau gesekan logam', 'Tuas rem terasa dalam atau lembek', 'Motor butuh jarak lebih jauh untuk berhenti'],
      bengkel: 'Segera ke bengkel bila rem terasa lembek, bunyi logam, atau kurang pakem. Rem menyangkut keselamatan.'
    },
    {
      id: 'ban', nama: 'Ban dan tekanan ban', contohKm: null, contohBulan: 1,
      cocok: () => true,
      ringkas: 'Tekanan ban yang tepat membuat motor stabil dan ban lebih awet. Tekanan yang disarankan biasanya tertera di stiker atau buku manual.',
      diperiksa: ['Tekanan angin saat ban dingin', 'Kedalaman alur dan indikator keausan', 'Retak, benjolan, atau benda tertancap'],
      tanda: ['Setang terasa berat atau oleng', 'Alur ban sudah tipis', 'Ban sering kempis'],
      bengkel: 'Jika ada benjolan, sobek di dinding ban, atau ban sering kempis.'
    },
    {
      id: 'aki', nama: 'Aki', contohKm: null, contohBulan: 6,
      cocok: () => true,
      ringkas: 'Aki memberi listrik untuk starter, lampu, dan klakson.',
      diperiksa: ['Tegangan aki', 'Kebersihan dan kekencangan terminal', 'Air aki (untuk aki basah)'],
      tanda: ['Starter lemah', 'Lampu atau klakson redup'],
      bengkel: 'Jika starter lemah walau aki baru diisi, mungkin ada masalah pengisian.'
    },
    {
      id: 'rantai', nama: 'Rantai dan pelumasan', contohKm: 500, contohBulan: 1,
      cocok: (v) => v.jenis !== 'matic',
      ringkas: 'Untuk motor yang memakai rantai. Rantai perlu dibersihkan, dilumasi, dan diatur kekencangannya.',
      diperiksa: ['Kekencangan (jarak main) rantai', 'Kebersihan dan pelumasan', 'Keausan gir depan dan belakang'],
      tanda: ['Bunyi berisik dari rantai', 'Rantai terlihat kendur atau kering berkarat'],
      bengkel: 'Jika gir terlihat runcing atau rantai cepat kendur lagi setelah disetel.'
    },
    {
      id: 'pendingin', nama: 'Sistem pendingin (radiator)', contohKm: 12000, contohBulan: 12,
      cocok: (v) => v.radiator === 'ya',
      ringkas: 'Untuk motor berpendingin cairan. Cairan pendingin menjaga suhu mesin tetap aman.',
      diperiksa: ['Level cairan di tabung cadangan', 'Kebocoran selang dan radiator', 'Kipas radiator'],
      tanda: ['Indikator suhu tinggi', 'Cairan pendingin cepat berkurang'],
      bengkel: 'Jika indikator suhu menyala atau cairan sering berkurang.'
    },
    {
      id: 'cvt', nama: 'Pemeriksaan CVT', contohKm: 8000, contohBulan: 8,
      cocok: (v) => v.jenis === 'matic',
      ringkas: 'CVT adalah sistem penggerak pada motor matic (sabuk/V-belt, roller, kampas kopling). Perlu dibersihkan dan dicek keausannya.',
      diperiksa: ['Kondisi V-belt (retak, aus)', 'Roller dan kampas kopling', 'Kebersihan ruang CVT'],
      tanda: ['Getaran saat mulai jalan', 'Tarikan awal terasa tertahan', 'Bunyi kasar dari bagian CVT'],
      bengkel: 'Jika muncul getaran atau bunyi kasar saat akselerasi.'
    },
    {
      id: 'throttle', nama: 'Throttle body / sistem bahan bakar', contohKm: 10000, contohBulan: 10,
      cocok: () => true,
      ringkas: 'Throttle body (motor injeksi) atau karburator mengatur campuran udara dan bensin. Kotoran bisa mengganggu stasioner.',
      diperiksa: ['Kebersihan throttle body atau karburator', 'Putaran stasioner', 'Saluran dan filter bensin'],
      tanda: ['Stasioner naik-turun', 'Mesin mati saat berhenti', 'Tarikan tersendat'],
      bengkel: 'Jika lampu indikator mesin (check engine) menyala, periksakan ke bengkel resmi.'
    },
    {
      id: 'servis_ringan', nama: 'Servis berkala ringan', contohKm: 4000, contohBulan: 4,
      cocok: () => true,
      ringkas: 'Pemeriksaan umum yang biasa dilakukan bengkel: penyetelan, pembersihan, dan pengecekan komponen utama.',
      diperiksa: ['Penyetelan rem, gas, dan kopling', 'Lampu dan kelistrikan', 'Kekencangan baut-baut penting'],
      tanda: ['Motor terasa kurang nyaman dibanding biasanya'],
      bengkel: 'Ikuti jadwal servis di buku servis motor Anda.'
    },
    {
      id: 'servis_besar', nama: 'Servis besar', contohKm: 16000, contohBulan: 12,
      cocok: () => true,
      ringkas: 'Pemeriksaan menyeluruh yang lebih dalam. Cakupannya berbeda antar pabrikan dan bengkel.',
      diperiksa: ['Sesuai paket bengkel atau buku servis'],
      tanda: ['Mendekati jarak tempuh servis besar di buku servis'],
      bengkel: 'Tanyakan cakupan pekerjaan dan perkiraan biaya sebelum servis.'
    }
  ];

  const TYPE_NAMES = TYPES_ID.map((t) => t.nama);   // nama asli (Indonesia), untuk menukar bahasa data tersimpan
  const TYPES = TYPES_ID.map(localized);

  const GLOSSARY = {
    odometer: { judul: 'Odometer', isi: 'Angka total jarak tempuh motor yang tampil di panel speedometer. MotoPit tidak membaca odometer otomatis; Anda perlu memasukkannya sendiri.' },
    interval: { judul: 'Interval servis', isi: 'Jarak tempuh atau lama waktu di antara dua servis. Contoh: setiap 3.000 km atau setiap 3 bulan, mana yang lebih dulu. Angka yang tepat berbeda untuk tiap motor; lihat buku manual.' },
    ambang: { judul: 'Ambang pengingat', isi: 'Seberapa awal Anda ingin diingatkan sebelum jatuh tempo, misalnya 300 km atau 7 hari sebelumnya.' },
    cvt: { judul: 'CVT', isi: 'Continuously Variable Transmission: sistem penggerak motor matic yang memakai sabuk (V-belt) dan puli, bukan gigi persneling.' },
    gardan: { judul: 'Oli gardan', isi: 'Oli khusus untuk gigi reduksi di dekat roda belakang motor matic. Berbeda dengan oli mesin.' },
    throttle: { judul: 'Throttle body', isi: 'Katup yang mengatur jumlah udara masuk ke mesin pada motor injeksi. Pada motor lama, fungsi serupa ada di karburator.' },
    kampas: { judul: 'Kampas rem', isi: 'Bantalan yang menjepit cakram atau tromol saat Anda mengerem. Menipis seiring pemakaian.' },
    radiator: { judul: 'Radiator', isi: 'Bagian sistem pendingin cairan. Jika motor Anda tidak memakai radiator (berpendingin udara), perawatan ini tidak diperlukan.' }
  };

  Object.keys(GLOSSARY).forEach((k) => { GLOSSARY[k] = localized(GLOSSARY[k]); });

  const JENIS_LABEL = localized({ matic: 'Matic', bebek: 'Bebek', sport: 'Sport / kopling' });

  // ---------- Data contoh (simulasi) ----------
  function makeDemo(uid, todayISO, addDays) {
    const d = (n) => addDays(todayISO, n);
    const v1 = { id: uid(), nama: 'Matic Harian', merek: 'Yamaha', model: 'Aerox 155', tahun: 2022, plat: 'AB 1234 XY', tglBeli: d(-1400), odometer: 28650, odometerAt: d(-3), jenis: 'matic', warna: '#B3163F', radiator: 'ya', isDemo: true, createdAt: d(-120) };
    const v2 = { id: uid(), nama: 'Motor Touring', merek: 'Yamaha', model: 'Vixion', tahun: 2018, plat: '', tglBeli: d(-2500), odometer: 51210, odometerAt: d(-26), jenis: 'sport', warna: '#1F6FE0', radiator: 'ya', isDemo: true, createdAt: d(-120) };

    const sch = (v, typeId, last, extra) => {
      const t = TYPES.find((x) => x.id === typeId);
      return Object.assign({
        id: uid(), vehicleId: v.id, typeId, nama: t.nama,
        intervalKm: t.contohKm, intervalBulan: t.contohBulan,
        lastKm: last ? last.km : null, lastDate: last ? last.date : null,
        ingatKm: 300, ingatHari: 7, aktif: true, tundaSampai: null,
        catatan: '', isDemo: true
      }, extra || {});
    };

    const schedules = [
      sch(v1, 'oli_mesin', { km: 25900, date: d(-80) }),
      sch(v1, 'oli_gardan', { km: 21000, date: d(-250) }),
      sch(v1, 'cvt', { km: 21000, date: d(-250) }),
      sch(v1, 'rem', { km: 25900, date: d(-80) }),
      sch(v1, 'ban', { km: 28100, date: d(-20) }),
      sch(v1, 'busi', null),
      sch(v1, 'pendingin', { km: 18000, date: d(-300) }),
      sch(v2, 'oli_mesin', { km: 49800, date: d(-40) }),
      sch(v2, 'rantai', { km: 50700, date: d(-26) }),
      sch(v2, 'rem', { km: 47000, date: d(-150) }),
      sch(v2, 'aki', { km: 44000, date: d(-200) }, { aktif: false, catatan: 'Pengingat dimatikan: aki baru diganti di bengkel lain.' })
    ];
    const s = (v, typeId) => schedules.find((x) => x.vehicleId === v.id && x.typeId === typeId);
    const item = (v, typeId) => ({ scheduleId: s(v, typeId).id, nama: s(v, typeId).nama });

    const services = [
      { id: uid(), vehicleId: v1.id, date: d(-80), odometer: 25900, items: [item(v1, 'oli_mesin'), item(v1, 'rem')], bengkel: 'Bengkel Maju Jaya (contoh)', biaya: 145000, suku: 'Oli 0,8 L', catatan: 'Kampas rem belakang masih 60%.', foto: [], isDemo: true },
      { id: uid(), vehicleId: v1.id, date: d(-170), odometer: 23050, items: [item(v1, 'oli_mesin')], bengkel: 'Bengkel Maju Jaya (contoh)', biaya: 65000, suku: 'Oli 0,8 L', catatan: '', foto: [], isDemo: true },
      { id: uid(), vehicleId: v1.id, date: d(-250), odometer: 21000, items: [item(v1, 'oli_gardan'), item(v1, 'cvt')], bengkel: 'Bengkel Resmi (contoh)', biaya: 210000, suku: 'Oli gardan, roller set', catatan: 'Roller diganti.', foto: [], isDemo: true },
      { id: uid(), vehicleId: v1.id, date: d(-20), odometer: 28100, items: [item(v1, 'ban')], bengkel: '', biaya: 0, suku: '', catatan: 'Tambah angin di SPBU.', foto: [], isDemo: true },
      { id: uid(), vehicleId: v2.id, date: d(-40), odometer: 49800, items: [item(v2, 'oli_mesin')], bengkel: 'Bengkel Sinar (contoh)', biaya: 90000, suku: 'Oli 1 L', catatan: '', foto: [], isDemo: true },
      { id: uid(), vehicleId: v2.id, date: d(-26), odometer: 50700, items: [item(v2, 'rantai')], bengkel: 'Bengkel Sinar (contoh)', biaya: 35000, suku: 'Chain lube', catatan: '', foto: [], isDemo: true },
      { id: uid(), vehicleId: v2.id, date: d(-150), odometer: 47000, items: [item(v2, 'rem')], bengkel: 'Bengkel Sinar (contoh)', biaya: 120000, suku: 'Kampas rem depan', catatan: '', foto: [], isDemo: true }
    ];

    const odo = (v, value, date) => ({ id: uid(), vehicleId: v.id, value, date, koreksi: false, isDemo: true });
    const odometerLogs = [
      odo(v1, 25900, d(-80)), odo(v1, 28100, d(-20)), odo(v1, 28650, d(-3)),
      odo(v2, 49800, d(-40)), odo(v2, 51210, d(-26))
    ];

    return { vehicles: [v1, v2], schedules, services, odometerLogs };
  }

  window.MCData = { TYPES, TYPE_NAMES, GLOSSARY, JENIS_LABEL, makeDemo };
})();
