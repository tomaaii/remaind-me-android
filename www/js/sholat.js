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
  window.Sholat = { KOTA, NAMA, hitung, epoch };
}());
