# Remaind ME

Pengingat pribadi berbasis web (PWA) dengan notifikasi Telegram. Frontend statis (HTML/CSS/JS), backend Google Apps Script sebagai REST API JSON, data di Google Sheets.

**Fitur:** pengingat bertahap (H-1 hari, 1 jam, 30 menit, 10 menit, tepat waktu) · ulang harian/mingguan/bulanan · kategori kerja/meeting/pribadi · link Zoom · foto bukti opsional · tombol Selesai/Tunda di Telegram · mode terang/gelap · 5 gradasi warna · layar sambut dengan tulisan yang bisa diubah · bisa di-install di layar depan · tetap berjalan offline (antrean sinkron otomatis).

```
index.html            halaman utama (SPA)
css/style.css         gaya
js/config.js          konfigurasi (opsional)
js/api.js             komunikasi ke GAS
js/app.js             logika aplikasi
sw.js                 service worker (cache offline)
manifest.webmanifest  data PWA
icons/                ikon aplikasi
vercel.json           pengaturan header untuk Vercel
```

Langkah pemasangan lengkap: lihat **PANDUAN-INSTALASI.md**. Berkas backend (`Kode.gs`, `appsscript.json`) disediakan terpisah dan tidak ikut di repo ini.
