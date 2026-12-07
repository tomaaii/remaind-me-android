/* Hari libur nasional dan cuti bersama Indonesia menurut SKB 3 Menteri.
   Sumber: SKB 2026 (Setneg) dan SKB 2027 (Kemenko PMK). Tahun lain: hanya hari Minggu yang merah.
   Ubah/tambah baris di bawah bila pemerintah menetapkan perubahan atau tahun baru. */
(function () {
  'use strict';
  const NAS = {
    '2026-01-01': 'Tahun Baru 2026 Masehi', '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW', '2026-02-17': 'Tahun Baru Imlek 2577',
    '2026-03-19': 'Hari Suci Nyepi', '2026-03-21': 'Idulfitri 1447 H', '2026-03-22': 'Idulfitri 1447 H', '2026-04-03': 'Wafat Yesus Kristus',
    '2026-04-05': 'Paskah', '2026-05-01': 'Hari Buruh Internasional', '2026-05-14': 'Kenaikan Yesus Kristus', '2026-05-27': 'Iduladha 1447 H',
    '2026-05-31': 'Hari Raya Waisak 2570', '2026-06-01': 'Hari Lahir Pancasila', '2026-06-16': 'Tahun Baru Islam 1448 H',
    '2026-08-17': 'Hari Kemerdekaan RI', '2026-08-25': 'Maulid Nabi Muhammad SAW', '2026-12-25': 'Hari Raya Natal',
    '2027-01-01': 'Tahun Baru 2027 Masehi', '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW', '2027-02-06': 'Tahun Baru Imlek 2578',
    '2027-03-08': 'Hari Suci Nyepi', '2027-03-10': 'Idulfitri 1448 H', '2027-03-11': 'Idulfitri 1448 H', '2027-03-26': 'Wafat Yesus Kristus',
    '2027-03-28': 'Paskah', '2027-05-01': 'Hari Buruh Internasional', '2027-05-06': 'Kenaikan Yesus Kristus', '2027-05-17': 'Iduladha 1448 H',
    '2027-05-20': 'Hari Raya Waisak 2571', '2027-06-01': 'Hari Lahir Pancasila', '2027-06-06': 'Tahun Baru Islam 1449 H',
    '2027-08-15': 'Maulid Nabi Muhammad SAW', '2027-08-17': 'Hari Kemerdekaan RI', '2027-12-25': 'Hari Raya Natal', '2027-12-26': 'Isra Mikraj Nabi Muhammad SAW'
  };
  const CUTI = {
    '2026-02-16': 'Cuti Bersama Imlek', '2026-03-18': 'Cuti Bersama Nyepi', '2026-03-20': 'Cuti Bersama Idulfitri', '2026-03-23': 'Cuti Bersama Idulfitri',
    '2026-03-24': 'Cuti Bersama Idulfitri', '2026-05-15': 'Cuti Bersama Kenaikan Yesus Kristus', '2026-05-28': 'Cuti Bersama Iduladha', '2026-12-24': 'Cuti Bersama Natal',
    '2027-02-05': 'Cuti Bersama Imlek', '2027-03-09': 'Cuti Bersama Idulfitri', '2027-03-12': 'Cuti Bersama Idulfitri', '2027-03-15': 'Cuti Bersama Idulfitri',
    '2027-03-25': 'Cuti Bersama Wafat Yesus Kristus', '2027-05-18': 'Cuti Bersama Iduladha', '2027-05-19': 'Cuti Bersama Waisak', '2027-12-24': 'Cuti Bersama Natal'
  };
  const minggu = (tgl) => new Date(tgl + 'T00:00:00Z').getUTCDay() === 0;
  window.Libur = {
    nama: (tgl) => NAS[tgl] || '',
    cuti: (tgl) => CUTI[tgl] || '',
    /** angka merah: hari Minggu atau libur nasional (cuti bersama tidak ikut merah) */
    merah: (tgl) => minggu(tgl) || !!NAS[tgl]
  };
}());
