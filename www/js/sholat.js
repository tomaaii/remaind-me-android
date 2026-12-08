/* Jadwal sholat 5 waktu, dihitung di HP (tanpa internet).
   Metode mengikuti Kemenag RI: Subuh 20 derajat, Isya 18 derajat, Ashar mazhab Syafii, ditambah ihtiyath 2 menit.
   Hasilnya perkiraan; bisa selisih 1-3 menit dari jadwal masjid/Kemenag setempat. */
(function () {
  'use strict';
  const KOTA = {
    jakarta: ['Jakarta', -6.2088, 106.8456, 7], bandung: ['Bandung', -6.9175, 107.6191, 7], serang: ['Serang', -6.1201, 106.1503, 7],
    semarang: ['Semarang', -6.9667, 110.4167, 7], yogyakarta: ['Yogyakarta', -7.7956, 110.3695, 7], surabaya: ['Surabaya', -7.2575, 112.7521, 7],
    malang: ['Malang', -7.9839, 112.6214, 7], medan: ['Medan', 3.5952, 98.6722, 7], bandaaceh: ['Banda Aceh', 5.5483, 95.3238, 7],
    pekanbaru: ['Pekanbaru', 0.5071, 101.4478, 7], padang: ['Padang', -0.9471, 100.4172, 7], batam: ['Batam', 1.0456, 104.0305, 7],
    jambi: ['Jambi', -1.6101, 103.6131, 7], palembang: ['Palembang', -2.9761, 104.7754, 7], bandarlampung: ['Bandar Lampung', -5.4292, 105.261, 7],
    pontianak: ['Pontianak', -0.0263, 109.3425, 7], banjarmasin: ['Banjarmasin', -3.3194, 114.5908, 8], balikpapan: ['Balikpapan', -1.2379, 116.8529, 8],
    samarinda: ['Samarinda', -0.5022, 117.1536, 8], denpasar: ['Denpasar', -8.6705, 115.2126, 8], mataram: ['Mataram', -8.5833, 116.1167, 8],
    kupang: ['Kupang', -10.1772, 123.607, 8], makassar: ['Makassar', -5.1477, 119.4327, 8], palu: ['Palu', -0.9, 119.8707, 8],
    kendari: ['Kendari', -3.9985, 122.5129, 8], manado: ['Manado', 1.4748, 124.8421, 8], ambon: ['Ambon', -3.6954, 128.1814, 9], jayapura: ['Jayapura', -2.5337, 140.7181, 9]
  };
  const NAMA = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
  const R = Math.PI / 180;
  const sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), tan = (d) => Math.tan(d * R);
  const asin = (x) => Math.asin(x) / R, acos = (x) => Math.acos(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R, acot = (x) => Math.atan(1 / x) / R;
  const fix = (a, b) => { a -= b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function matahari(jd) {
    const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
    const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }
  const fmt = (h) => { let m = Math.round(fix(h, 24) * 60); m %= 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  /** tgl 'YYYY-MM-DD', kunci kota -> {subuh, dzuhur, ashar, maghrib, isya} (teks HH:MM waktu setempat kota) */
  function hitung(tgl, kunci) {
    const k = KOTA[kunci] || KOTA.jakarta, lat = k[1], lng = k[2], tz = k[3];
    const [y, m, d] = tgl.split('-').map(Number);
    const jd = julian(y, m, d) - lng / (15 * 24);
    const s = matahari(jd + 0.5), mid = fix(12 + tz - lng / 15 - s.eqt, 24);
    const t = (ang) => acos((-sin(ang) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15;
    const sudutAshar = -acot(1 + tan(Math.abs(lat - s.decl)));
    const IH = 2 / 60;
    return {
      subuh: fmt(mid - t(20) + IH), dzuhur: fmt(mid + IH), ashar: fmt(mid + t(sudutAshar) + IH),
      maghrib: fmt(mid + t(0.8333) + IH), isya: fmt(mid + t(18) + IH)
    };
  }
  /** epoch ms untuk jam 'HH:MM' pada tanggal tertentu di zona waktu kota */
  function epoch(tgl, jam, kunci) {
    const k = KOTA[kunci] || KOTA.jakarta; const [y, m, d] = tgl.split('-').map(Number); const [h, mi] = jam.split(':').map(Number);
    return Date.UTC(y, m - 1, d, h, mi) - k[3] * 3600000;
  }

  /* ---- Jadwal resmi Kemenag via internet (api.myquran.com, sumber Bimas Islam Kemenag) ----
     Disimpan di HP; bila offline / gagal, otomatis memakai hitungan lokal di atas. */
  const API = 'https://api.myquran.com/v3/sholat';
  const KEY = 'rm_sholat_online';
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cache = {}; }
  const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* penuh */ } };
  const NAMA_API = { bandaaceh: 'banda aceh', bandarlampung: 'bandar lampung' };
  async function ambil(url) {
    const cap = window.Capacitor, http = cap && cap.Plugins && cap.Plugins.CapacitorHttp;
    if (http && cap.isNativePlatform && cap.isNativePlatform()) { const r = await http.get({ url, connectTimeout: 15000, readTimeout: 15000 }); if (r.status >= 400) throw new Error('HTTP ' + r.status); return typeof r.data === 'string' ? JSON.parse(r.data) : r.data; }
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }
  /** cari semua objek bersarang yang memenuhi syarat */
  function telusur(x, fn, out, kunci) {
    if (x && typeof x === 'object') { if (!Array.isArray(x) && fn(x)) out.push([kunci, x]); Object.keys(x).forEach((k) => telusur(x[k], fn, out, k)); }
    return out;
  }
  const jam = (v) => { const m = /(\d{1,2})[:.](\d{2})/.exec(String(v || '')); return m ? String(m[1]).padStart(2, '0') + ':' + m[2] : ''; };
  function tglDari(kunci, o) {
    const cand = [kunci].concat(Object.keys(o).map((k) => o[k]));
    for (const c of cand) {
      const s = String(c || ''); let m = /(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return m[0];
      m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return m[3] + '-' + m[2] + '-' + m[1];
    }
    return '';
  }
  async function idKota(kunci) {
    cache.id = cache.id || {}; if (cache.id[kunci]) return cache.id[kunci];
    const nama = NAMA_API[kunci] || KOTA[kunci][0].toLowerCase();
    const j = await ambil(API + '/kabkota/cari/' + encodeURIComponent(nama));
    const hit = telusur(j, (o) => o.id !== undefined && typeof o.lokasi === 'string', [], '').map((p) => p[1]);
    if (!hit.length) throw new Error('kota tidak ditemukan');
    const mau = nama.toLowerCase();
    const pilih = hit.find((o) => o.lokasi.toLowerCase() === 'kota ' + mau) || hit.find((o) => o.lokasi.toLowerCase().indexOf('kota ' + mau) >= 0) || hit.find((o) => o.lokasi.toLowerCase().indexOf(mau) >= 0) || hit[0];
    cache.id[kunci] = String(pilih.id); simpan(); return cache.id[kunci];
  }
  /** ambil jadwal sebulan lalu simpan. true bila ada data baru. */
  async function bulan(kunci, ym) {
    const id = await idKota(kunci);
    const j = await ambil(API + '/jadwal/' + id + '/' + ym + '?tz=Asia/Jakarta');
    const baris = telusur(j, (o) => o.subuh !== undefined && o.maghrib !== undefined && o.isya !== undefined, [], '');
    cache.j = cache.j || {}; cache.j[kunci] = cache.j[kunci] || {}; let n = 0;
    baris.forEach(([k, o]) => {
      const t = tglDari(k, o); if (!t) return;
      const w = { subuh: jam(o.subuh), dzuhur: jam(o.dzuhur), ashar: jam(o.ashar), maghrib: jam(o.maghrib), isya: jam(o.isya) };
      if (Object.keys(w).every((x) => w[x])) { cache.j[kunci][t] = w; n++; }
    });
    return n;
  }
  /** perbarui bulan ini + bulan depan; hapus data lama. Mengembalikan jumlah hari tersimpan. */
  async function sinkron(kunci, hariIni) {
    const [y, m] = hariIni.split('-').map(Number); const ym = (yy, mm) => yy + '-' + String(mm).padStart(2, '0');
    const dep = m === 12 ? ym(y + 1, 1) : ym(y, m + 1);
    let n = await bulan(kunci, ym(y, m)); try { n += await bulan(kunci, dep); } catch (e) { /* bulan depan belum tersedia */ }
    Object.keys(cache.j[kunci] || {}).forEach((t) => { if (t < hariIni) delete cache.j[kunci][t]; });
    cache.upd = cache.upd || {}; cache.upd[kunci] = Date.now(); simpan(); return n;
  }
  const resmi = (tgl, kunci) => (cache.j && cache.j[kunci] && cache.j[kunci][tgl]) || null;
  const waktu = (tgl, kunci) => resmi(tgl, kunci) || hitung(tgl, kunci);
  const status = (tgl, kunci) => (resmi(tgl, kunci) ? 'kemenag' : 'hitung');
  const terakhir = (kunci) => (cache.upd && cache.upd[kunci]) || 0;
  window.Sholat = { KOTA, NAMA, hitung, epoch, waktu, status, sinkron, terakhir };
}());
