/* Tanggal Hijriah untuk kalender (Intl, Umm al-Qura; bisa dikoreksi -1/0/+1 hari agar sesuai Kalender Hijriah Indonesia/Kemenag) */
(function () {
  'use strict';
  const BLN = ['', 'Muh', 'Saf', 'Rab I', 'Rab II', 'Jum I', 'Jum II', 'Raj', 'Sya', 'Ram', 'Syw', 'Dzq', 'Dzh'];
  const NAMA = ['', 'Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syaban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  let f = null;
  try { f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch (e) { f = null; }
  const cache = {};
  function tgl(iso, off) {
    if (!f) return null;
    const k = iso + '|' + (off || 0);
    if (cache[k]) return cache[k];
    const t = new Date(iso + 'T12:00:00Z'); if (isNaN(t)) return null;
    if (off) t.setUTCDate(t.getUTCDate() + off);
    const o = {}; f.formatToParts(t).forEach((p) => { if (p.type === 'day' || p.type === 'month' || p.type === 'year') o[p.type] = parseInt(p.value, 10); });
    if (!o.day || !o.month) return null;
    return (cache[k] = { d: o.day, m: o.month, y: o.year });
  }
  /** teks kecil di sel kalender: "4", atau "1 Raj" pada awal bulan */
  function label(iso, off) { const h = tgl(iso, off); if (!h) return ''; return h.d === 1 ? h.d + ' ' + BLN[h.m] : String(h.d); }
  function panjang(iso, off) { const h = tgl(iso, off); return h ? h.d + ' ' + NAMA[h.m] + ' ' + h.y + ' H' : ''; }
  window.Hijri = { tgl, label, panjang };
}());
