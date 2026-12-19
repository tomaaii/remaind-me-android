# Panduan: Remaind ME versi Android (alarm asli)

> Hak cipta (c) 2026 Tomaaii. Aplikasi ini dibuat hanya oleh Tomaaii.

Versi ini sama dengan aplikasi web Anda, tetapi dibungkus menjadi aplikasi Android (APK) supaya bisa memasang **alarm asli**: berbunyi di **volume alarm**, tampil di layar kunci, dan tetap jalan walau aplikasi ditutup atau HP restart.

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
2. Jika centang hijau, buka tab **Releases** (kolom kanan halaman utama repo) → rilis terbaru → unduh **Remind-me.apk**.
3. Jika merah, buka run tersebut, salin baris galat paling bawah ke saya.

## Tahap 4. Pasang di HP
1. Buka halaman Releases di HP (login GitHub jika repo Private), unduh `Remind-me.apk`.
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

## Cara memakai alarm (versi 1.8)
Setiap pengingat otomatis memunculkan **pop-up layar penuh** pada jam acara, ditambah pop-up sebelum mulai sesuai pilihan **Pop-up pengingat sebelum mulai** (H-1 hari, 1 jam, 30 menit, 10 menit, Tepat waktu).

- **Suara alarm** (saklar di form): hidup = berbunyi di volume alarm HP. Mati = pop-up layar penuh tetap muncul tanpa suara.
- Pop-up tidak hilang sendiri. Setelah suara berhenti (3 menit), pengingat tetap tampil sebagai notifikasi di bilah atas sampai Anda menekan **Matikan/Selesai** atau **Tunda 10 menit**.
- Acara berulang dijadwalkan 14 hari ke depan dan diperbarui setiap aplikasi dibuka. Buka aplikasi minimal seminggu sekali.
- Acara yang dicentang selesai tidak berbunyi lagi.
- Pengaturan suara per acara tersimpan di HP ini saja.

## Widget layar utama
Garis tiga (kanan atas) → **Widget layar utama** → **Tambahkan widget ke layar utama**, lalu setujui permintaan dari HP. Widget menampilkan **tiga pengingat berikutnya** (hari, jam, kategori). Ketuk widget atau tombol + untuk membuka aplikasi. Isinya diperbarui saat kamu menyimpan pengingat, saat alarm berbunyi, dan setiap 30 menit.

Kalau HP tidak menampilkan permintaan (beberapa peluncur layar utama tidak mendukung), pasang manual: tekan lama area kosong di layar utama → **Widget** → **Remaind ME** → tarik ke layar utama. Ukuran bisa diubah dengan menahan lalu menggeser pegangannya.

Jika muncul "Tidak dapat menambahkan widget", pastikan memakai versi 1.8 atau lebih baru (perbaikan tampilan widget).

Catatan: widget hanya memuat pengingat yang sudah dijadwalkan alarm (14 hari ke depan). Pada HP Xiaomi, bila widget tidak berubah, izinkan aplikasi berjalan di latar belakang (Hemat baterai → Tanpa batasan).

## Memilih tanggal dan jam
Tanggal mulai dipilih dari **kalender kecil** yang sama dengan menu Kalender. **Pekan dimulai hari Minggu (MG, SN, SL, RB, KM, JM, SB). Hari Minggu dan libur nasional tampil dengan angka merah** (juga di menu Kalender); nama hari libur muncul di bawah kalender. Data libur memakai SKB 3 Menteri tahun **2026 dan 2027**; cuti bersama tidak dimerahkan tetapi namanya ditampilkan. Untuk tahun lain, hanya hari Minggu yang merah. Bila pemerintah mengubah atau menambah libur, edit berkas `js/libur.js`.

Jam mulai dipilih dengan roda.

Jam mulai dipilih dengan **dua roda** (jam dan menit) seperti pemutar jam iPhone: geser ke atas atau bawah, atau ketuk angkanya. Roda berputar terus (setelah 23 kembali ke 00, setelah 59 kembali ke 00).

## Warna layar alarm dan pop-up
Garis tiga (kanan atas) → **Warna layar alarm**. Ada pratinjau langsung. Pilih tema siap pakai (Bold Pop, Aurora, Noir, Samudra, Senja, Putih), atau atur sendiri warna latar, gaya latar (satu warna atau gradasi), warna tulisan, tombol utama, dan tombol tunda. Jika kontras tulisan terlalu rendah, muncul peringatan. Tombol **Uji tampilan (5 detik)** menampilkan layar alarm sungguhan. Pop-up notifikasi memakai warna latar pertama, warna tulisan, dan warna tombol utama.

## Memilih nada alarm
**Nada per pengingat (baru di 1.4):** di form pengingat ada bagian **Nada pengingat ini**. Ketuk satu nada untuk mendengar contohnya, lalu simpan. **Ikut pengaturan** berarti memakai nada umum di bawah. Pengingat yang memakai nada khusus diberi label "Nada: ..." di daftar. Tunda 10 menit memakai nada yang sama.

**Nada umum:** Garis tiga (kanan atas) → **Alarm dan nada**. Ketuk satu nada untuk memilih sekaligus mendengar contohnya (di volume alarm): Bawaan HP, Marimba, Lonceng, Kristal, Sonar, Pagi, dan Digital. Tombol **Uji pop-up tanpa suara** mencoba pop-up senyap.

Nada-nada ini dibuat orisinal untuk aplikasi ini, bukan nada milik Apple (nada asli iPhone dilindungi hak cipta). Untuk suara sendiri, pilih **Bawaan HP** lalu ganti nada alarm di aplikasi Jam HP.

## Telegram dan WhatsApp
Menu Telegram dan WhatsApp sudah dihapus dari aplikasi. Pengingat kini sepenuhnya lewat alarm dan pop-up di HP.

## Memperbarui aplikasi
Ekstrak ZIP pembaruan, salin seluruh isinya ke folder proyek Anda dan pilih **Replace**. Folder tersembunyi `.git` tidak akan terhapus. Lalu dari folder proyek: `git add .`, `git commit -m "update"`, `git push`. GitHub membangun APK baru di Releases. Pasang di atas yang lama (tanpa uninstall); data dan pengaturan tetap ada karena APK memakai kunci tanda tangan yang sama.

## Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| Actions merah | Salin baris galat terakhir ke saya. |
| Pop-up muncul tapi tidak ada suara | Saklar **Suara alarm** di form acara mati, atau volume **alarm** HP nol. |
| Tidak muncul apa-apa pada jam acara | Buka Alarm dan nada: baris "alarm terjadwal" harus hijau. Jika merah, buka acara lalu Simpan ulang. |
| Uji alarm tidak berbunyi sama sekali | Cek kartu Alarm HP: semua status harus hijau. Pastikan volume **alarm** tidak nol dan mode senyap tidak memblokir. |
| Berbunyi tapi layar tidak menyala | Aktifkan Izin layar penuh dan izin tampil di layar kunci (Xiaomi). |
| Alarm tidak bunyi setelah beberapa jam | Hemat baterai belum "Tanpa batasan" atau Mulai otomatis mati. |
| Setelah restart tidak berbunyi | Buka aplikasi sekali setelah restart. Alarm biasanya dipasang ulang otomatis. |
| Data kosong setelah update | APK lama dan baru harus berasal dari repo ini; jangan campur dengan APK dari tempat lain. |

## Pengingat waktu sholat (v1.9)
- Menu ⚙ Pengaturan → **Waktu sholat**. Default **tampil** (bisa dimatikan).
- Jadwal 5 waktu (Subuh, Dzuhur, Ashar, Maghrib, Isya) muncul sebagai kartu di Hari ini dan Kalender.
- Pilih kota (28 kota Indonesia, WIB/WITA/WIT). Tidak memakai GPS.
- Saklar **Bunyi pengingat**: alarm/pop-up berbunyi tepat waktu sholat (hanya di APK), juga tampil di widget.
- Jadwal diambil dari data resmi Kemenag (lewat api.myquran.com) saat HP online: otomatis tiap aplikasi dibuka (maks. tiap 6 jam), bisa dipaksa dengan tombol **Perbarui jadwal Kemenag sekarang**. Kartu berlabel *Kemenag*; bila offline/gagal memakai hitungan di HP dan berlabel *Perkiraan*.
- Alarm dijadwalkan 7 hari ke depan; setelah jadwal Kemenag terambil, alarm otomatis memakai jam resmi.

## Notifikasi khusus sholat & nada per waktu (v1.10)
- Saat masuk waktu sholat muncul notifikasi tersendiri (saluran "Waktu sholat", warna hijau) dan pop-up layar penuh bertuliskan **WAKTU SHOLAT** (tanpa tombol tunda).
- Di Pengaturan → Waktu sholat, tiap waktu (Subuh–Isya) punya pilihan nada sendiri; ketuk untuk mendengar contoh.
- Tombol **Back**: dari halaman mana pun kembali ke halaman awal; di halaman awal keluar dari aplikasi.
- Catatan: pada Android tertentu, pop-up layar penuh saat HP sedang dipakai tampil sebagai notifikasi besar di atas; izinkan "Notifikasi layar penuh" bila diminta.

## Baca Al-Qur'an (v1.11)
- Tab **Al-Qur'an** di menu bawah (kanan Kalender). Isi: teks Arab Utsmani + terjemahan Indonesia Kemenag RI, tersimpan di HP (tanpa internet).
- Tab **Surat** (114 surat, pencarian nama/nomor/kata terjemahan), **Juz** (30 juz), **Penanda** (ayat yang ditandai).
- Kartu **Lanjutkan membaca** tersimpan otomatis dari posisi terakhir.
- Saat membaca: tombol **A− / A+** atau **cubit dua jari** untuk zoom huruf; tombol **Terjemahan** untuk menampilkan/menyembunyikan terjemahan; ikon penanda di samping nomor ayat.
- Tombol **Buat pengingat baca Al-Qur'an** membuka form pengingat dengan judul terisi.
- Tombol Back: dari bacaan kembali ke daftar surat, lalu ke halaman awal.
- **Warna tajwid** (default aktif): mad 2 / 4–5 / 6 harakat, ghunnah, ikhfa, idgham, iqlab, qalqalah. Tombol **Tajwid** untuk menyalakan/mematikan, tombol **?** untuk keterangan warna. Izhar dan tafkhim/tarqiq tidak diwarnai. Penandaan otomatis, tetap belajar bersama guru.
- Sumber: terjemahan quran-json (CC BY-SA 4.0), teks Arab @quran.ws/text (CC BY 4.0), tajwid Quranpedia (CC BY 4.0), font Amiri Quran (SIL OFL).

## Tombol / gestur Back (v1.12)
- Geser/tekan Back selalu kembali ke **halaman sebelumnya** (mis. Bacaan → Daftar surat → Pengaturan → halaman asal).
- Di halaman awal, Back pertama menampilkan "Tekan sekali lagi untuk keluar"; Back kedua (dalam 2 detik) baru keluar aplikasi.

## Tampilan baru (v1.13)
- Menu bawah kini 4 tab: Hari ini, Tambah, Kalender, **Al-Qur'an**.
- Di halaman awal, kartu pilih-tanggal diganti kartu **Terakhir dibaca** (nama surat + ayat). Ketuk kartu untuk langsung ke ayat terakhir yang dibaca. Memilih tanggal lain tetap lewat tab Kalender.
- Kalender (dan pemilih tanggal di form) menampilkan tanggal **Hijriah** kecil di bawah angka; tanggal 1 diberi singkatan bulan (mis. "1 Raj").
- Tanggal Hijriah memakai perhitungan Umm al-Qura (cocok dengan Kemenag untuk 1 Rajab 1448 = 10 Des 2026) dan bisa berbeda 1 hari di bulan lain. Atur di Pengaturan → Waktu sholat → **Koreksi tanggal Hijriah** (mundur/maju 1 hari).

## Nama file unduhan (v1.13)
Hasil build di GitHub kini bernama **Remind-me.apk** (artefak **Remind-me**, rilis "Remind me APK <nomor>"). Ganti berkas `.github/workflows/build-apk.yml` di repo dengan yang baru.

## Perbaikan font Al-Qur'an (v1.14)
Font bacaan diganti ke Amiri Quran supaya harakat kasrah bertasydid (mis. ٱلذِّكْر) tampil di bawah huruf seperti mushaf, bukan di atas.

## Nada Adzan & Hanya getar (v1.15)
- Pilihan nada kini ada **Adzan** dan **Hanya getar** (tanpa suara). Berlaku untuk nada umum, per pengingat, dan per waktu sholat.
- File adzan TIDAK disertakan (hak cipta rekaman). Letakkan file milik/berlisensi bebas Anda dengan nama `nada_adzan.mp3` di folder `android/app/src/main/res/raw/` pada repo GitHub, lalu push. Tanpa file itu, "Adzan" memakai nada bawaan HP.
- Adzan diputar sekali sampai selesai (tidak diulang).

## Perbaikan gagal build (v1.15)
Penyebab: server Maven menolak unduhan dependensi (HTTP 429 "Too Many Requests"), bukan kesalahan kode. Perbaikan: cermin Maven Google, cache Gradle, dan build otomatis diulang hingga 4x. Bila masih gagal, klik **Re-run all jobs**.

## Yang baru di v1.16
1. **Font mushaf**: teks Al-Qur'an memakai font KFGQPC Uthmanic Hafs (gaya Mushaf Madinah). Tanda baca (kasrah di bawah syaddah dst.) tampil sesuai mushaf. Font ini milik Kompleks Percetakan Mushaf Raja Fahd; dikemas bersama paket data teks yang dipakai. Amiri Quran tetap sebagai cadangan.
2. **Nada Bedug**: pilihan nada baru "Bedug" (suara bedug buatan sintetis dari kode, bebas hak cipta). Tersedia untuk nada umum, per pengingat, dan per waktu sholat.
3. **Pop-up gaya Dynamic Island**: Pengaturan > Warna layar alarm > "Gaya pop-up pengingat" (default: Pulau). Kapsul hitam di atas layar membesar dengan animasi memantul, ada tombol Tunda dan Matikan. Saat HP sedang dipakai, notifikasi juga berbentuk kapsul hitam. Waktu sholat tetap layar penuh. Pesan di dalam aplikasi (mis. "Pengingat tersimpan") juga tampil berupa kapsul di atas.
4. **Widget Al-Qur'an**: widget baru "Remaind ME Al-Qur'an" menampilkan surat dan ayat terakhir dibaca. Tambahkan lewat Pengaturan > Widget Layar Utama > "Tambahkan widget Al-Qur'an". Saat aplikasi sudah berjalan, mengetuk widget langsung lanjut ke bacaan terakhir; dari kondisi tertutup, aplikasi dibuka ke beranda (kartu Terakhir dibaca ada di atas).

## Perbaikan build v1.16
Gagal build disebabkan tanda petik di strings.xml (Al-Qur'an) yang belum di-escape; sudah diperbaiki.

## v1.17 — Bacaan Latin per ayat
- Di pembaca Al-Qur'an ada tombol **Latin** (aktif secara bawaan) yang menampilkan bacaan Latin Indonesia di bawah tiap ayat, untuk pemula.
- Teks Latin dibuat otomatis oleh aplikasi dari teks Arab (data/latin.json). Ini alat bantu, bukan teks resmi Kemenag, jadi bisa ada salah kecil. Belajarlah bersama guru.
- Keterangan simbol ada di tombol "?" : ā ī ū = panjang, ' = ain/hamzah, - = pemisah al-/ar-.
- v1.17.1: huruf ص ط ق berharakat fathah kini ditulis **sho, to, qo** (bukan sha, ta, qa).
- v1.17.2: ض ظ berfathah ditulis dho, zho.
- v1.17.3: nama aplikasi menjadi **INGATKAN AKU** (nama di layar HP, widget, APK: INGATKAN-AKU.apk).
