# MotoPit

Aplikasi sederhana untuk mencatat perawatan motor dan melihat jadwal servis berikutnya.
Berjalan di browser ponsel, tablet, dan desktop, bisa dipasang ke layar utama (PWA), dan
bekerja tanpa akun: semua data tersimpan di perangkat pengguna.

## Fitur

- Beberapa motor, dengan penanda motor yang sedang dipilih.
- Jadwal perawatan berdasarkan **jarak tempuh, waktu, atau keduanya**, dengan interval yang bisa diubah.
- Status jelas dengan ikon dan teks: *Sudah lewat*, *Segera*, *Aman*, *Perlu dijadwalkan*, *Ditunda*, *Pengingat mati*.
- Catat servis: beberapa pekerjaan sekaligus, bengkel, biaya, suku cadang, catatan, foto (opsional).
- **Foto motor otomatis**: setelah merek dan model diisi, foto motor dicari di Wikipedia dan dipasang sendiri (dengan persetujuan sekali di awal). Bisa diganti foto sendiri atau dihapus.
- Odometer dengan validasi dan mode **koreksi salah input**, plus pengingat bila lama tidak diperbarui.
- Riwayat dalam daftar atau linimasa, pencarian, filter, total biaya per motor dan per bulan.
- Ekspor CSV, cetak/simpan PDF, bagikan ringkasan, ekspor/impor cadangan JSON.
- Data contoh berlabel **Contoh** yang dapat dihapus sekali ketuk.
- Tema terang/gelap/ikuti perangkat, satuan km atau mil.
- Penjelasan istilah dan panduan perawatan umum (bukan diagnosis, bukan anjuran pabrikan).
- Urungkan untuk aksi yang aman dibatalkan; konfirmasi sebelum menghapus.

## Menjalankan

Tidak ada langkah build. Folder ini sudah berisi aplikasi lengkap.

**Cara cepat:** buka `index.html` langsung di browser. Semua fitur berjalan, kecuali mode offline
dan notifikasi lewat service worker (keduanya butuh alamat `http://localhost` atau `https://`).

**Dengan server lokal (disarankan):** jalankan salah satu perintah ini dari folder `motocare`, lalu buka
`http://localhost:5173`.

```powershell
npx serve -l 5173 .
```

```powershell
python -m http.server 5173
```

**Mencoba di ponsel:** unggah isi folder ke hosting statis HTTPS mana pun (misalnya GitHub Pages,
Netlify, Cloudflare Pages). Buka alamatnya di Chrome Android, lalu menu ⋮ → *Instal aplikasi*.
Di iPhone: Safari → Bagikan → *Tambah ke Layar Utama*.

## Versi web siap publish

Jalankan build (tidak butuh Node.js atau Python, cukup PowerShell bawaan Windows):

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

Hasilnya di folder `dist/`:

| File | Untuk apa | Kelebihan |
|---|---|---|
| `motocare.html` | Satu file mandiri (±360 KB) berisi semua CSS, JS, dan ikon | Bisa dibuka langsung di browser apa pun, dikirim lewat WhatsApp/email, atau diunggah ke hosting mana pun. Tidak memuat apa pun dari internet. |
| `situs/` | Situs PWA lengkap | Bisa **dipasang** sebagai aplikasi dan dibuka **offline**. Butuh hosting HTTPS. |
| `motocare-situs.zip` | Isi `situs/` dalam zip | Untuk unggah drag-and-drop. |
| `github/` | Situs PWA yang sama tanpa subfolder | Untuk diunggah lewat halaman web GitHub (*Add file → Upload files*), yang tidak bisa membuat subfolder. |

### Memperbarui situs GitHub Pages

Versi yang sedang online: **https://motopit.github.io/** (repo `motopit/motopit.github.io`,
Pages dari branch `main`, folder root). Alamat lama https://zakymuzhaffar.github.io/MotoCare/ masih ada.
Data tersimpan per alamat, jadi untuk pindah alamat: *Ekspor cadangan* di alamat lama, lalu *Impor* di alamat baru.

1. Ubah kode, lalu jalankan `build.ps1`.
2. Buka repo di GitHub → *Add file → Upload files*.
3. Unggah file yang berubah dari `dist/github/`, lalu *Commit changes*. Tunggu sampai halaman
   "Processing your files…" selesai sebelum menutupnya.
4. Situs diperbarui otomatis dalam 1–2 menit. Pengguna yang sudah memasang aplikasi mendapat versi
   baru saat membukanya lagi dengan internet.

### Cara menaruhnya online (gratis)

- **Netlify Drop:** buka app.netlify.com/drop, seret folder `dist/situs`. Langsung dapat alamat `https://….netlify.app`.
- **GitHub Pages:** buat repositori, unggah isi `dist/situs` (termasuk `.nojekyll`), lalu Settings → Pages → *Deploy from branch*.
- **Cloudflare Pages / Vercel:** buat proyek baru, unggah isi `dist/situs` (tanpa langkah build).
- **Hosting biasa (cPanel):** unggah isi `dist/situs` ke `public_html`.

Setiap orang yang membuka alamat itu punya data sendiri di perangkatnya masing-masing; tidak ada
data yang terkirim antar-pengguna.

### Aksesibilitas untuk semua kalangan

- Ukuran teks **Normal / Besar / Sangat besar** di Pengaturan; tata letak tetap rapi di layar 320 px.
- Tombol minimal 44–52 px, label teks di setiap ikon, status tidak hanya dibedakan dengan warna.
- Bisa dipakai dengan keyboard (fokus terlihat, tautan "Lewati ke konten") dan pembaca layar (label ARIA).
- Hormati pengaturan "kurangi animasi" dan mode gelap perangkat.
- Fallback CSS untuk browser lama (misalnya Chrome Android versi lama yang belum mendukung `color-mix`).
- Tanpa akun, tanpa iklan, tanpa pelacak, tanpa font atau skrip dari luar, jadi tetap ringan di
  koneksi lambat.

## Membuat file APK Android

MotoPit adalah PWA, jadi dapat dibungkus menjadi APK tanpa menulis ulang kode. Pilih salah satu:

1. **PWABuilder (paling mudah, tanpa instalasi)**: unggah MotoPit ke hosting HTTPS, buka
   pwabuilder.com, masukkan URL-nya, pilih *Android* → *Generate*. Hasilnya paket APK/AAB
   (Trusted Web Activity) yang dapat dipasang langsung atau diunggah ke Play Store.
2. **Capacitor (bisa dikembangkan ke Android dan iOS)**. Butuh Node.js 18+, Android Studio, dan JDK 17:

   ```powershell
   npm init -y
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init MotoPit id.motopit.app --web-dir .
   npx cap add android
   npx cap open android
   ```

   Di Android Studio: *Build → Build Bundle(s) / APK(s) → Build APK(s)*. Untuk iOS, tambahkan
   `@capacitor/ios` dan `npx cap add ios` (butuh macOS + Xcode). Notifikasi terjadwal saat aplikasi
   tertutup bisa ditambahkan dengan plugin `@capacitor/local-notifications`.

## Pilihan teknologi

| Bagian | Pilihan | Alasan |
|---|---|---|
| Antarmuka | HTML, CSS, JavaScript murni (tanpa framework, tanpa build) | Bisa langsung dibuka di perangkat apa pun; mudah dibungkus jadi APK; tidak ada dependensi yang perlu dipasang |
| Tipe data | Skema tertulis di `docs/skema-data.md` (notasi TypeScript) | Memudahkan migrasi ke React/Next.js + TypeScript bila proyek membesar |
| Penyimpanan | `localStorage` | Mode lokal tanpa akun, bekerja offline |
| Offline & pemasangan | Service worker + Web App Manifest | Dapat dipasang dari browser dan dibuka tanpa internet |
| Notifikasi | Notification API / `showNotification` | Hanya saat aplikasi dibuka atau berjalan; dijelaskan ke pengguna |

Permintaan awal menyebut React/Next.js + TypeScript bila tidak ada batasan. Lingkungan pembuatan
versi ini tidak memiliki Node.js, sehingga dipilih versi tanpa build. Struktur modulnya sudah dipisah
agar mudah dipindahkan:

```
motocare/
├── index.html              kerangka halaman
├── manifest.webmanifest    data pemasangan PWA
├── sw.js                   service worker (cache offline, klik notifikasi)
├── css/app.css             token desain, tata letak responsif, tema terang/gelap
├── js/data.js              jenis perawatan, edukasi, glosarium, pembuat data contoh
├── js/logic.js             penyimpanan, utilitas tanggal, perhitungan status jadwal, CSV
├── js/app.js               router, halaman, form, dialog, notifikasi
├── icons/                  ikon aplikasi (SVG, PNG 192/512)
├── build.ps1               membuat dist/ (satu file HTML + folder situs + zip)
└── docs/                   skema data, peta halaman dan alur
```

### Rencana backend dan sinkronisasi (belum dibuat)

Untuk sinkronisasi antarperangkat, rekomendasi berikutnya: backend dengan autentikasi dan basis
data per pengguna (misalnya Supabase/PostgreSQL dengan Row Level Security, atau Firebase dengan
aturan per `uid`), penyimpanan foto di bucket privat, dan antrean sinkronisasi dari `localStorage`
saat koneksi kembali. Kunci rahasia tidak boleh ditaruh di frontend; hanya kunci publik/anon yang
dibatasi aturan akses.

## Contoh isi awal jadwal

Angka di bawah hanya **contoh awal** agar pengguna tidak mulai dari kosong. Ini **bukan** interval
resmi dan **tidak berlaku untuk semua motor**. Aplikasi meminta pengguna mengikuti buku manual atau
saran bengkel/pabrikan, dan semua angka bisa diubah.

| Perawatan | Contoh jarak | Contoh waktu | Disarankan untuk |
|---|---|---|---|
| Ganti oli mesin | 3.000 km | 3 bulan | semua |
| Oli gardan | 8.000 km | 8 bulan | matic |
| Filter udara | 12.000 km | 12 bulan | semua |
| Busi | 8.000 km | 8 bulan | semua |
| Rem dan kampas rem | 4.000 km | 4 bulan | semua |
| Ban dan tekanan ban | — | 1 bulan | semua |
| Aki | — | 6 bulan | semua |
| Rantai dan pelumasan | 500 km | 1 bulan | bebek, sport |
| Sistem pendingin (radiator) | 12.000 km | 12 bulan | motor berradiator |
| Pemeriksaan CVT | 8.000 km | 8 bulan | matic |
| Throttle body / sistem bahan bakar | 10.000 km | 10 bulan | semua |
| Servis berkala ringan | 4.000 km | 4 bulan | semua |
| Servis besar | 16.000 km | 12 bulan | semua |

Ubah daftar ini di `js/data.js` (`TYPES`).

## Data contoh

"Mulai dengan contoh" membuat dua motor simulasi beserta jadwal, riwayat servis, dan odometer.
Semua bertanda `isDemo: true` dan berlabel **Contoh** di layar. Hapus lewat banner di Beranda atau
*Pengaturan → Hapus data contoh*; data milik pengguna tidak ikut terhapus.

## Privasi

- Tanpa akun; data hanya di `localStorage` perangkat. Tidak ada permintaan jaringan selain memuat file aplikasi, kecuali fitur foto otomatis di bawah.
- Foto motor otomatis hanya berjalan setelah pengguna menyetujuinya (bisa dimatikan di Pengaturan). Yang dikirim ke Wikipedia (`id.wikipedia.org`, lalu `en.wikipedia.org`) hanya teks merek dan model; nomor polisi dan data lain tidak dikirim. Foto yang ditemukan diperkecil lalu disimpan di perangkat, dengan tautan sumbernya.
- Nomor polisi dan foto bersifat opsional. Foto diperkecil (maks 900 px) sebelum disimpan.
- Pengguna dapat mengekspor (JSON/CSV) dan menghapus semua data dari Pengaturan.
- Menghapus data situs di browser juga menghapus data MotoPit; ingatkan pengguna untuk mengekspor cadangan.

## Batasan versi ini

- **Belum ada akun dan sinkronisasi.** Pindah perangkat lewat ekspor/impor cadangan.
- **Notifikasi perangkat** hanya muncul ketika aplikasi dibuka atau masih berjalan di latar.
  Tanpa server push, browser tidak bisa mengirim pengingat terjadwal saat aplikasi tertutup penuh.
  Di iPhone/iPad, notifikasi web hanya tersedia untuk PWA yang dipasang ke Layar Utama (iOS 16.4+).
- **Odometer tidak terbaca otomatis**; pengguna memasukkannya sendiri.
- `localStorage` biasanya dibatasi sekitar 5 MB, cukup untuk ribuan catatan tetapi terbatas untuk
  foto. Bila penuh, aplikasi menampilkan cara mengatasinya.
- PDF dibuat lewat dialog cetak browser (*Simpan sebagai PDF*).
- Edukasi bersifat umum, bukan diagnosis dan bukan pengganti pemeriksaan mekanik.
