# Panduan Instalasi Remaind ME

Remaind ME terdiri dari dua bagian:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | `Kode.gs` + `appsscript.json` (berkas terpisah, bukan di ZIP ini) | Google Apps Script |
| **Frontend** | Folder ini (`index.html`, `css/`, `js/`, dll) | GitHub Pages dan/atau Vercel |

Urutan pemasangan: **A. Backend → B. Telegram → C. Frontend ke GitHub → D. (opsional) Vercel → E. Pasang di HP**.

---

## A. Pasang backend (Google Apps Script)

1. Buka https://script.google.com → **Proyek baru**. Beri nama `Remaind ME`.
2. Ganti seluruh isi `Code.gs` dengan isi berkas **Kode.gs**. Ganti nama berkasnya menjadi `Kode`.
3. Klik ikon roda gigi (**Project Settings**) → centang **Show "appsscript.json" manifest file in editor**. Kembali ke Editor, buka `appsscript.json`, ganti isinya dengan berkas **appsscript.json** yang disediakan (zona waktu WIB).
4. Jalankan setup **satu kali saja**:
   - Pilih fungsi **setupAppEnvironment** di dropdown → klik **Run**.
   - Klik **Review permissions** dan izinkan akses (Drive, Sheets, pemicu waktu, koneksi eksternal). Jika muncul peringatan "Google belum memverifikasi aplikasi ini", pilih **Advanced → Go to Remaind ME (unsafe)**. Ini aman karena skripnya milikmu sendiri.
   - Buka **Execution log**. Catat dua hal: **KUNCI API** (32 karakter) dan URL spreadsheet.
   - Jangan jalankan setup dua kali. Jika lupa kunci, jalankan **tampilkanInfo**.
5. Deploy: **Deploy → New deployment → ikon roda gigi → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Klik **Deploy**, lalu **salin URL yang berakhiran `/exec`**.
6. Cek: buka URL `/exec` di browser. Harus tampil `{"success":true,"app":"Remaind ME","siap":true}`.

> Setiap kali kamu mengubah `Kode.gs`, buat **New deployment** baru (atau Manage deployments → Edit → Version: New) supaya perubahan berlaku. URL `/exec` tetap sama jika memakai Edit.

Pemicu waktu setiap 1 menit dipasang otomatis oleh setup. Cek di menu **Triggers** (ikon jam): harus ada `cekPengingat`, Time-driven, Every minute. Jika tidak ada, jalankan **pasangPemicu**.

---

## B. Buat bot Telegram (gratis)

1. Di Telegram, cari **@BotFather** → kirim `/newbot` → ikuti petunjuk → salin **token** (bentuknya `123456789:AA...`).
2. Buka aplikasi Remaind ME (langkah C/E), menu **Tema → Sambungan server**: tempel URL `/exec` dan KUNCI API → **Simpan dan sambungkan**.
3. Menu **Telegram**: tempel token → **Simpan token**.
4. Buka bot kamu di Telegram, kirim **/start**.
5. Kembali ke aplikasi, tekan **Cek koneksi**, lalu **Kirim pesan tes**. Pesan tes harus muncul di HP.

Tombol **Selesai** dan **Tunda 10 menit** di pesan Telegram akan memperbarui aplikasi. Server mengecek balasan tombol tiap menit, jadi responsnya bisa tertunda sampai 1 menit. Ketik `/hari` ke bot untuk melihat daftar tugas hari ini.

---

## C. Pasang frontend ke GitHub Pages

> **Folder yang di-`git init` adalah folder hasil ekstraksi ZIP ini** (yang berisi `index.html` di baris teratas), bukan folder di atasnya.

**Kunci API tidak perlu ditulis di berkas.** Biarkan `js/config.js` apa adanya, lalu isi sambungan lewat menu **Tema → Sambungan server** di aplikasi. Dengan begitu repo Public aman.

1. **Pasang Git**: Windows https://git-scm.com/download/win (pengaturan default). Mac: ketik `git --version` di Terminal. Cek dengan `git --version`.
2. **Akun GitHub**: daftar di https://github.com. Username jadi bagian alamat situsmu (`username.github.io`).
3. **Identitas Git** (sekali saja):
   ```bash
   git config --global user.name "Nama Kamu"
   git config --global user.email "email-akun-github@contoh.com"
   ```
4. **Buat repository** di github.com: tombol **+ → New repository**, nama `remaind-me`, pilih **Public**, **jangan** centang README/.gitignore/license → **Create repository**.
5. **Masuk ke folder ZIP yang sudah diekstrak**. Di Windows: buka folder di File Explorer, klik address bar, ketik `powershell`, Enter.
6. **Cek isi folder** (wajib):
   ```bash
   dir        # Windows PowerShell
   ls -la     # Mac / Linux / Git Bash
   ```
   Harus terlihat `index.html`, folder `css`, `js`, `icons`, dan `sw.js`. Jika yang terlihat malah folder lain (misalnya `remaind-me`), masuk dulu: `cd remaind-me`.
7. **Kirim ke GitHub** (jalankan satu per satu):
   ```bash
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/remaind-me.git
   git push -u origin main
   ```
   Ganti `USERNAME`. Saat diminta password, tempel **Personal Access Token** (bukan password akun). Layar tidak menampilkan karakter apa pun saat kamu paste, itu normal.
   - Membuat token: https://github.com/settings/tokens → **Generate new token (classic)** → centang **repo** → Generate → salin (hanya tampil sekali).
   - Alternatif tanpa terminal: aplikasi **GitHub Desktop** (Add Local Repository → Publish).
8. **Aktifkan Pages**: di repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch **main** / **(root)** → **Save**. Centang **Enforce HTTPS**.
9. Tunggu 1 sampai 2 menit. Alamat situs: `https://USERNAME.github.io/remaind-me/`

**Memperbarui** setelah ada perubahan file:
```bash
git add .
git commit -m "Perubahan"
git push
```
Jika tampilan lama masih muncul, tutup aplikasi lalu buka lagi (service worker menyegarkan di latar belakang), atau tekan Ctrl+Shift+R di komputer.

---

## D. (Opsional) Pasang juga di Vercel

1. Daftar di https://vercel.com dengan akun GitHub.
2. **Add New → Project** → pilih repo `remaind-me` → **Import**.
3. **Framework Preset: Other**. Kosongkan Build Command dan Output Directory. Klik **Deploy**.
4. Alamatnya `https://remaind-me.vercel.app` (atau mirip). Setiap `git push` otomatis ter-deploy ulang.

Vercel bisa memakai repo **Private**, jadi pilih itu jika kamu ingin berkas tidak terlihat publik.

---

## E. Pasang di layar depan HP

- **Android (Chrome)**: buka alamat situs → menu **Tema → Pasang aplikasi**, atau menu tiga titik → **Instal aplikasi**.
- **iPhone (Safari)**: tombol **Bagikan** → **Tambahkan ke Layar Utama**.

Pengingat tetap berbunyi walau aplikasi ditutup, karena dikirim dari server Google lewat Telegram. Pastikan notifikasi aplikasi **Telegram** di HP tidak dibisukan.

---

## Cara kerja singkat

- Buka aplikasi → data langsung tampil dari HP, lalu diperbarui dari server. Semua ketukan (tambah, centang, hapus) terasa instan dan dikirim ke server di latar belakang. Jika sedang offline, antrean terkirim otomatis saat online lagi.
- Setiap menit server mengecek jadwal. Pengingat dikirim ke Telegram sesuai pilihan (H-1 hari, 1 jam, 30 menit, 10 menit, tepat waktu). Tugas yang sudah dicentang tidak diingatkan lagi.
- Foto bukti opsional disimpan di folder Google Drive **Remaind ME → Uploads**.
- Semua data ada di spreadsheet **Database — Remaind ME** milikmu (sheet Tugas, Pengaturan, LogKirim).

---

## Masalah umum

| Gejala | Penyebab | Solusi |
|---|---|---|
| Situs 404 di GitHub Pages | `index.html` tidak ada di root repo (folder induk yang di-push) | Lihat repo di browser; jika `index.html` tidak terlihat di root, ulangi dari folder yang benar dengan `git push -u origin main --force` |
| Halaman tanpa warna/gaya | Folder `css/` dan `js/` tidak ikut ke repo | Pastikan upload lewat terminal, bukan "Upload files" di web GitHub |
| Banner "Mode lokal" | Sambungan server belum diisi | Menu Tema → Sambungan server |
| "Kunci API salah" | Kunci salah ketik | Jalankan `tampilkanInfo` di Apps Script, salin ulang |
| "Respons server bukan JSON" | Deployment bukan "Anyone", atau URL bukan `/exec` | Deploy ulang dengan akses **Anyone**, pakai URL `/exec` |
| Pesan tes tidak muncul | Belum `/start`, atau token salah | Kirim `/start` ke bot, tekan Cek koneksi, ulangi Kirim pesan tes |
| Pengingat tidak terkirim | Pemicu belum ada | Apps Script → Triggers → harus ada `cekPengingat` tiap 1 menit; jika tidak, jalankan `pasangPemicu` |
| Pengingat telat 1 sampai 2 menit | Pemicu Google berjalan per menit | Normal. Toleransi keterlambatan 30 menit |
| Kunci API bocor | Terlanjur ditulis di repo publik | Jalankan `buatKunciBaru` di Apps Script, isi ulang di menu Tema |
| Tampilan lama setelah update | Cache service worker | Tutup dan buka lagi aplikasi; naikkan `VERSI` di `sw.js` untuk perubahan besar |

## Batas penting

- **GitHub Pages gratis hanya untuk repo Public.** Karena itu kunci API sengaja tidak disimpan di berkas.
- Pemicu Google Apps Script akun gratis dibatasi waktu eksekusi harian. Pemakaian pribadi seperti ini jauh di bawah batas.
- Siapa pun yang punya URL `/exec` **dan** kunci API bisa mengakses datamu. Jangan bagikan kunci.


## Pembaruan: Kalender, tombol Tambah, layar penuh

- **Kalender**: menu kedua di bawah. Titik kecil pada tanggal = ada acara (titik hijau = semua selesai). Ketuk tanggal untuk melihat acaranya, geser kiri/kanan untuk ganti bulan.
- **Tombol Tambah** bulat besar di tengah menu bawah.
- **Layar penuh**: aplikasi kini memenuhi layar di semua HP. Browser biasa tidak bisa disembunyikan bilah alamatnya; pasang ke layar depan (Tambahkan ke Layar Utama) untuk tampilan layar penuh sebenarnya.
- Setelah update ke GitHub (`git add .`, `git commit -m "kalender"`, `git push`), tutup lalu buka ulang aplikasi 1-2 kali agar versi baru (service worker v2) aktif.

## Tambahan: Alarm HP (volume alarm)

Alarm yang berbunyi di volume alarm tidak bisa dibuat dari aplikasi web biasa. Untuk itu tersedia versi aplikasi Android (APK) yang dibangun gratis lewat GitHub, lihat berkas `PANDUAN-APK.md` dan `remaind-me-android.zip`. Versi web ini tetap dipakai seperti biasa.

> **Catatan versi 1.3:** menu Telegram dan WhatsApp sudah dihapus dari aplikasi karena API-nya sulit didapat. Pengingat kini lewat alarm dan pop-up layar penuh di aplikasi Android (lihat PANDUAN-APK.md). Backend lama tetap berjalan dan tidak perlu diubah; bagian Telegram di atas boleh dilewati.
