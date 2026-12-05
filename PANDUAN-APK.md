# Panduan: Remaind ME versi Android (alarm asli)

Versi ini sama dengan aplikasi web Anda, tetapi dibungkus menjadi aplikasi Android (APK) supaya bisa memasang **alarm asli**: berbunyi di **volume alarm**, tampil di layar kunci, dan tetap jalan walau aplikasi ditutup atau HP restart. Telegram tetap bisa dipakai bersamaan.

APK dibangun otomatis oleh GitHub (gratis). Anda tidak perlu Android Studio.

> Catatan jujur: proyek ini sudah lolos pemeriksaan sintaks dan uji sisi web, tetapi belum pernah dibangun dan dijalankan di HP sungguhan. Jika langkah build gagal atau alarm tidak berbunyi, kirim saya tangkapan layar galatnya, biasanya cukup satu-dua perbaikan.

---

## Yang dibutuhkan
- Akun GitHub dan Git terpasang (sama seperti saat memasang aplikasi web).
- Backend Apps Script sudah berjalan (URL `/exec` dan kunci API Anda).
- HP Android (Xiaomi 13T).

## Tahap 1. Buat repository baru
1. Di github.com: **+ → New repository**.
2. Nama: `remaind-me-android`. Pilih **Private** (disarankan) atau Public. **Jangan** centang README/.gitignore/license.

## Tahap 2. Unggah proyek lewat terminal
1. Ekstrak ZIP. Anda akan mendapat folder `remaind-me-android`.
2. Buka PowerShell **di dalam folder itu** (buka folder di File Explorer, klik address bar, ketik `powershell`, Enter).
3. Pastikan perintah `dir` menampilkan: `.github`, `android`, `www`, `package.json`, `capacitor.config.json`. Jika yang terlihat hanya satu folder `remaind-me-android`, masuk dulu dengan `cd remaind-me-android`.
4. Jalankan satu per satu:
```
git init
git add .
git commit -m "Remaind ME Android"
git branch -M main
git remote add origin https://github.com/USERNAME/remaind-me-android.git
git push -u origin main
```
Ganti `USERNAME`. Saat diminta password, tempel **Personal Access Token** (layar tampak kosong saat paste, itu normal). Token: github.com/settings/tokens → Generate new token (classic) → centang **repo** dan **workflow**.

## Tahap 3. Tunggu APK dibangun
1. Buka repository → tab **Actions** → workflow **Bangun APK** akan berjalan sendiri (sekitar 5 sampai 10 menit pertama kali).
2. Jika centang hijau, buka tab **Releases** (kolom kanan halaman utama repo) → rilis terbaru → unduh **app-debug.apk**.
3. Jika merah, buka run tersebut, salin baris galat paling bawah ke saya.

## Tahap 4. Pasang di HP
1. Buka halaman Releases di HP (login GitHub jika repo Private), unduh `app-debug.apk`.
2. Ketuk file yang diunduh. Jika diminta, izinkan **Pasang aplikasi dari sumber ini** untuk Chrome atau File Manager.
3. Jika muncul peringatan Play Protect/keamanan, pilih **Tetap pasang**. Ini normal karena aplikasi dibuat sendiri, bukan dari Play Store.

## Tahap 5. Pengaturan pertama
1. Buka Remaind ME → garis tiga (kanan atas) → **Tampilan dan sambungan** → isi **URL Web App** dan **Kunci API** → Simpan dan sambungkan.
2. Garis tiga → **Notifikasi** → kartu **Alarm HP**:
   - **Izinkan notifikasi**
   - **Izin layar penuh** → aktifkan
   - **Bebaskan dari hemat baterai** → Izinkan
3. Tekan **Uji alarm (5 detik)** dan kunci layar. Alarm harus berbunyi keras di volume alarm dan layar menyala dengan tombol Matikan dan Tunda.

### Khusus Xiaomi/HyperOS (penting agar alarm tidak dimatikan sistem)
Pengaturan → Aplikasi → Kelola aplikasi → **Remaind ME**:
- **Mulai otomatis**: aktif
- **Hemat baterai**: **Tanpa batasan**
- **Notifikasi**: izinkan semua, termasuk di layar kunci
- **Izin lainnya**: aktifkan **Tampilkan di layar kunci** dan **Tampilkan jendela pop-up saat berjalan di latar belakang** (jika ada)

Lalu di layar aplikasi terbaru, tekan lama kartu Remaind ME dan pilih **Kunci** (ikon gembok). Atur volume alarm di Pengaturan → Suara dan getaran → Volume → Alarm.

## Cara memakai alarm
Buat atau ubah acara → bagian **Alarm di HP ini** → pilih **Tepat waktu**, **10 menit**, **30 menit**, atau **1 jam** (sebelum mulai). Kartu acara akan menampilkan label **Alarm HP**. Pilihan ini tersimpan di HP ini saja, tidak di server.

- Acara berulang (harian/mingguan/bulanan) dijadwalkan 30 hari ke depan dan diperbarui setiap aplikasi dibuka. **Buka aplikasi minimal sebulan sekali.**
- Acara yang dicentang selesai tidak berbunyi. Jika Anda menyelesaikannya lewat tombol Telegram, jadwal alarm baru diperbarui saat aplikasi dibuka.
- Suara memakai nada alarm bawaan HP. Alarm bunyi sampai dimatikan atau maksimal 3 menit. **Tunda** menyalakan ulang 10 menit kemudian.

## Memilih nada alarm
Garis tiga (kanan atas) → **Notifikasi** → kartu **Alarm HP** → **Nada alarm**. Ketuk satu nada untuk memilih sekaligus mendengar contohnya (di volume alarm). Pilihannya: Bawaan HP, Marimba, Lonceng, Kristal, Sonar, Pagi, dan Digital. Tombol **Hentikan contoh suara** menghentikan contoh yang sedang diputar.

Nada-nada ini dibuat orisinal untuk aplikasi ini, bergaya lembut seperti nada iPhone, tetapi bukan nada milik Apple (nada asli iPhone dilindungi hak cipta dan tidak bisa disertakan). Jika ingin suara sendiri, pilih **Bawaan HP** lalu ganti nada alarm bawaan di aplikasi Jam HP.

## Memperbarui aplikasi
Ekstrak ZIP pembaruan, salin seluruh isinya ke folder proyek Anda dan pilih **Replace**. Folder tersembunyi `.git` tidak akan terhapus. Lalu dari folder proyek: `git add .`, `git commit -m "update"`, `git push`. GitHub membangun APK baru di Releases. Pasang di atas yang lama (tanpa uninstall); data dan pengaturan tetap ada karena APK memakai kunci tanda tangan yang sama.

## Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| Actions merah | Salin baris galat terakhir ke saya. |
| Alarm acara tidak berbunyi padahal Uji alarm berbunyi | Buka kartu Alarm HP: baris "alarm terjadwal" harus hijau. Jika merah, buka acara dan pilih Tepat waktu/10 menit pada "Alarm di HP ini", lalu simpan. Kartu acara harus berlabel Alarm HP. |
| Uji alarm tidak berbunyi sama sekali | Cek kartu Alarm HP: semua status harus hijau. Pastikan volume **alarm** tidak nol dan mode senyap tidak memblokir. |
| Berbunyi tapi layar tidak menyala | Aktifkan Izin layar penuh dan izin tampil di layar kunci (Xiaomi). |
| Alarm tidak bunyi setelah beberapa jam | Hemat baterai belum "Tanpa batasan" atau Mulai otomatis mati. |
| Setelah restart tidak berbunyi | Buka aplikasi sekali setelah restart. Alarm biasanya dipasang ulang otomatis. |
| Data kosong setelah update | APK lama dan baru harus berasal dari repo ini; jangan campur dengan APK dari tempat lain. |
