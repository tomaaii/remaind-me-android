/**
 * REMAIND ME — logika aplikasi (SPA vanilla JS)
 * Prinsip gas-instant-ux:
 *  1) Navigasi antar menu 100% di sisi klien (tanpa muat ulang) dengan transisi halus
 *  2) Optimistic UI: tampilan & localStorage diperbarui seketika, sinkron ke server di latar belakang
 *  3) Antrean operasi (queue) dikirim sekaligus dalam satu panggilan batch, aman dicoba ulang
 *  4) Data terakhir langsung tampil dari localStorage, lalu diperbarui dari server (cache server di sisi GAS)
 */
(() => {
  'use strict';

  // ============================================
  // KONSTANTA & UTIL
  // ============================================
  const TZ = CONFIG.TZ || 'Asia/Jakarta';
  const KAT = ['Kerja', 'Meeting', 'Pribadi'];
  const ULANG = ['Tidak', 'Harian', 'Mingguan', 'Bulanan'];
  const REMIND = ['H-1 hari', '1 jam', '30 menit', '10 menit', 'Tepat waktu'];
  const PRESET = [
    { n: 'Pop',     a: '#FF7A59', b: '#FFD23F', c: '#B9A7FF' },
    { n: 'Laut',    a: '#4C8DFF', b: '#FDE047', c: '#7FD6FF' },
    { n: 'Hutan',   a: '#2FB67C', b: '#FFD23F', c: '#9BE8A5' },
    { n: 'Magenta', a: '#EC5AA6', b: '#FFD23F', c: '#B9A7FF' },
    { n: 'Jingga',  a: '#FB8C2E', b: '#FDE047', c: '#7DD3FC' }
  ];
  const ORDER = ['hari', 'form', 'kal', 'quran', 'baca', 'set', 'alarm', 'sholat', 'widget', 'warna', 'tema'];
  const GRUP_SET = ['set', 'alarm', 'sholat', 'widget', 'warna', 'tema'];
  const POS_NAV = { hari: '12.5%', form: '37.5%', kal: '62.5%', quran: '87.5%', baca: '87.5%' };
  const TITLES = { hari: 'Hari ini', kal: 'Kalender', set: 'Pengaturan', quran: 'Al-Qur\'an', baca: 'Al-Qur\'an', form: 'Pengingat baru', alarm: 'Alarm', widget: 'Widget', sholat: 'Waktu sholat', warna: 'Warna alarm', tema: 'Tampilan' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* penyimpanan penuh/diblok */ } };
  const uid = () => 'T' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- tanggal (selalu string yyyy-MM-dd di zona waktu TZ) ----------
  const hariIni = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });
  const jamSekarang = () => new Date().toLocaleTimeString('sv-SE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const addDays = (tgl, n) => { const d = new Date(tgl + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const hariMinggu = (tgl) => new Date(tgl + 'T00:00:00Z').getUTCDay();
  const fmt = (tgl, opt) => new Date(tgl + 'T00:00:00Z').toLocaleDateString('id-ID', { timeZone: 'UTC', ...opt });
  const labelTgl = (tgl) => {
    const h = hariIni();
    if (tgl === h) return 'Hari ini';
    if (tgl === addDays(h, 1)) return 'Besok';
    return fmt(tgl, { weekday: 'short', day: 'numeric', month: 'short' });
  };

  function terjadiPada(t, tgl) {
    if (tgl < t.tanggal) return false;
    switch (t.ulang) {
      case 'Harian': return true;
      case 'Mingguan': return hariMinggu(tgl) === hariMinggu(t.tanggal);
      case 'Bulanan': return tgl.slice(8) === t.tanggal.slice(8);
      default: return tgl === t.tanggal;
    }
  }
  function nextOcc(t, dari, maks) {
    for (let i = 0; i <= maks; i++) { const d = addDays(dari, i); if (terjadiPada(t, d)) return d; }
    return '';
  }

  // ============================================
  // STATE
  // ============================================
  const S = {
    tugas: load('rm_tugas', []),
    set: Object.assign({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', preset: 0, wTitle: CONFIG.APP_NAME, wMsg: 'Jangan lewatkan hal penting. Alarm HP siap mengingatkan.' }, load('rm_set', {})),
    setDirty: !!load('rm_setdirty', false),
    screen: 'hari', from: 'hari', tab: 'hari', sd: '', sdCenter: true, fk: 'Semua', editId: null, cal: null,
    F: null, installEvt: null
  };
  S.set.preset = Number(S.set.preset) || 0;
  if (S.set.wMsg === 'Jangan lewatkan hal penting. Kami kabari lewat Telegram.') S.set.wMsg = 'Jangan lewatkan hal penting. Alarm HP siap mengingatkan.';
  S.sd = new Date().toLocaleDateString('sv-SE', { timeZone: TZ });

  // ============================================
  // TEMA (mode terang/gelap + gradasi)
  // ============================================
  function temaVars() {
    const p = PRESET[S.set.preset] || PRESET[0];
    const dark = S.set.theme === 'dark';
    const v = { '--a': p.a, '--b': p.b, '--c': p.c };
    if (dark) Object.assign(v, { '--bg': '#16141C', '--card': '#232029', '--ink': '#F6F1E3', '--sub': '#CFC9B8', '--bd': '#F6F1E3', '--sh': '#000', '--mute': '#8F8A7A', '--done': '#A39E8D', '--danger': '#FF8A80', '--ok': '#4ADE80', '--red': '#FF7B7B' });
    else Object.assign(v, { '--bg': '#FFF6D6', '--card': '#fff', '--ink': '#111', '--sub': '#4A4636', '--bd': '#111', '--sh': '#111', '--mute': '#7A745E', '--done': '#6B6650', '--danger': '#C62828', '--ok': '#1E9E5A' });
    return { v, p, dark };
  }
  function applyTheme() {
    const { v, p, dark } = temaVars();
    const root = document.documentElement;
    Object.keys(v).forEach((k) => root.style.setProperty(k, v[k]));
    root.style.colorScheme = dark ? 'dark' : 'light';
    const m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', p.a);
    $('#btnTheme').innerHTML = dark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';
    $('#btnTheme').setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  }

  // ============================================
  // SINKRONISASI (antrean + batch)
  // ============================================
  const SYNC_TXT = { ok: 'Tersinkron', sync: 'Menyimpan…', off: 'Offline', err: 'Gagal sync', local: 'Lokal' };
  function setSync(s, detail) {
    const el = $('#sync'); el.dataset.s = s; $('b', el).textContent = SYNC_TXT[s] || s; el.title = detail || '';
  }
  const antrian = () => load('rm_queue', []);
  let flushing = false, retryT = null, flushT = null, authGagal = false;

  function antri(op) {
    const q = antrian(); q.push(op); save('rm_queue', q);
    if (!Api.enabled()) { setSync('local', 'Isi Sambungan server di Pengaturan'); return; }
    setSync('sync');
    clearTimeout(flushT); flushT = setTimeout(flush, 350);      // gabungkan ketukan beruntun jadi 1 panggilan
  }

  async function flush() {
    if (flushing || !Api.enabled() || authGagal) return;
    const kirim = antrian();
    if (!kirim.length) return;
    if (!navigator.onLine) { setSync('off'); return; }
    flushing = true; setSync('sync');
    try {
      const r = await Api.post('batch', { ops: kirim });
      const sisa = antrian().slice(kirim.length);
      save('rm_queue', sisa);
      if (!sisa.length && r.data && r.data.tugas) { S.tugas = r.data.tugas; save('rm_tugas', S.tugas); renderList(); }
      setSync(sisa.length ? 'sync' : 'ok');
      if (sisa.length) { flushing = false; setTimeout(flush, 50); }
    } catch (e) {
      if (e.code === 'AUTH') { authGagal = true; setSync('err', e.message); toast('Kunci API salah. Periksa Sambungan server di Pengaturan (garis tiga).', true); }
      else { setSync(navigator.onLine ? 'err' : 'off', e.message); clearTimeout(retryT); retryT = setTimeout(flush, 15000); }
    } finally { flushing = false; }
  }

  async function refresh() {
    if (!Api.enabled()) { setSync('local', 'Isi Sambungan server di Pengaturan'); return; }
    if (authGagal) return;
    if (antrian().length) { await flush(); if (antrian().length) return; }
    if (!navigator.onLine) { setSync('off'); return; }
    try {
      const r = await Api.get('getAll');
      if (!antrian().length) { S.tugas = r.data.tugas || []; save('rm_tugas', S.tugas); }
      adoptSet(r.data.pengaturan);
      renderList(); renderTema();
      setSync('ok');
    } catch (e) {
      if (e.code === 'AUTH') { authGagal = true; setSync('err', e.message); toast('Kunci API salah. Periksa Sambungan server di Pengaturan (garis tiga).', true); }
      else setSync(navigator.onLine ? 'err' : 'off', e.message);
    }
  }

  function adoptSet(srv) {
    if (S.setDirty || !srv || !Object.keys(srv).length) return;
    S.set = { theme: srv.theme === 'dark' ? 'dark' : 'light', preset: Number(srv.preset) || 0, wTitle: srv.wTitle || S.set.wTitle, wMsg: srv.wMsg !== undefined ? srv.wMsg : S.set.wMsg };
    save('rm_set', S.set); applyTheme();
  }

  let setT = null;
  function simpanSet() {
    save('rm_set', S.set); S.setDirty = true; save('rm_setdirty', true);
    clearTimeout(setT);
    setT = setTimeout(async () => {
      if (!Api.enabled() || authGagal) return;
      try { await Api.post('savePengaturan', { data: S.set }); S.setDirty = false; save('rm_setdirty', false); }
      catch (e) { /* tetap dirty, dicoba lagi pada penyimpanan berikutnya */ }
    }, 800);
  }

  // ============================================
  // DAFTAR (hari ini / mendatang / semua)
  // ============================================
  function itemsHari() {
    const h = hariIni(), d = S.sd || h; const out = [];
    S.tugas.forEach((t) => {
      if (terjadiPada(t, d)) out.push({ t, key: d, late: false });
      else if (d === h && t.ulang === 'Tidak' && t.tanggal < h && t.doneKey !== t.tanggal) out.push({ t, key: t.tanggal, late: true });
    });
    return out.sort((a, b) => (b.late - a.late) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || (a.t.jam < b.t.jam ? -1 : 1));
  }
  function itemsMendatang() {
    const dari = addDays(hariIni(), 1); const out = [];
    S.tugas.forEach((t) => { const d = nextOcc(t, dari, 60); if (d) out.push({ t, key: d, late: false }); });
    return out.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || (a.t.jam < b.t.jam ? -1 : 1));
  }
  function itemsSemua() {
    const h = hariIni();
    return S.tugas.map((t) => ({ t, key: nextOcc(t, h, 400) || t.tanggal, late: false }))
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || (a.t.jam < b.t.jam ? -1 : 1));
  }

  function kartuHtml(it, tab, idx = 0) {
    const { t, key, late } = it; const done = t.doneKey === key;
    const rem = t.remind.length ? t.remind.join(', ') : 'tepat waktu';
    const meta = (t.ulang === 'Tidak' ? 'Sekali' : esc(t.ulang)) + (tab !== 'hari' ? ' · ' + esc(labelTgl(key)) : '');
    const tags = [
      late ? `<span class="tag warn">Terlambat · ${esc(labelTgl(key))}</span>` : '',
      t.zoom ? '<span class="tag">Link Zoom</span>' : '',
      NATIVE && S.suara[t.id] === false ? '<span class="tag">Tanpa suara</span>' : '',
      NATIVE && S.suara[t.id] !== false && S.nadaT[t.id] ? `<span class="tag">Nada: ${esc(namaNada(S.nadaT[t.id]))}</span>` : '',
      ''
    ].join('');
    return `<div class="card k-${esc(String(t.kategori).toLowerCase())}${done ? ' done' : ''}${late ? ' late' : ''}" data-card="${esc(t.id)}" style="--i:${Math.min(idx, 8)}">
      <button type="button" class="card-body" data-act="edit" data-id="${esc(t.id)}" aria-label="Ubah: ${esc(t.judul)}">
        <span class="card-top"><span class="tm">${esc(t.jam)}</span><span class="kt">${esc(t.kategori)}</span></span>
        <span class="card-title">${esc(t.judul)}</span>
        <span class="card-meta">${meta} · Pop-up: ${esc(rem)}</span>
        ${tags ? `<span class="tags">${tags}</span>` : ''}
      </button>
      <button type="button" class="chk" data-act="toggle" data-id="${esc(t.id)}" data-key="${key}" aria-pressed="${done}" aria-label="${done ? 'Batalkan selesai' : 'Tandai selesai'}: ${esc(t.judul)}"><span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></button></div>`;
  }

  function chipsHtml(daftar, aktif, act) {
    return daftar.map((l) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(l)}" aria-pressed="${Array.isArray(aktif) ? aktif.includes(l) : aktif === l}">${esc(l)}</button>`).join('');
  }

  const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  function renderStrip() {
    const el = $('#strip'); if (!el) return;
    el.hidden = S.tab !== 'hari'; if (el.hidden) return;
    const h = hariIni(), awal = addDays(h, -3), prev = el.scrollLeft; let html = '';
    for (let i = 0; i < 28; i++) {
      const d = addDays(awal, i), has = S.tugas.some((t) => terjadiPada(t, d));
      html += `<button type="button" class="sd${d === S.sd ? ' sel' : ''}${d === h ? ' now' : ''}" data-act="sd" data-v="${d}" aria-pressed="${d === S.sd}" aria-label="${esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))}"><small>${NAMA_HARI[hariMinggu(d)]}</small><b>${+d.slice(8)}</b><i class="${has ? 'on' : ''}"></i></button>`;
    }
    el.innerHTML = html;
    const sel = $('.sd.sel', el);
    if (S.sdCenter && sel) { el.scrollLeft = sel.offsetLeft - (el.clientWidth - sel.offsetWidth) / 2; S.sdCenter = false; } else el.scrollLeft = prev;
  }

  function renderList() {
    const h = hariIni(); if (!S.sd) S.sd = h;
    // ringkasan hari terpilih
    const hh = itemsHari(); const sel = hh.filter((i) => i.t.doneKey === i.key).length; const sisa = hh.length - sel;
    $('#hero').hidden = S.tab !== 'hari';
    $('#heroDate').textContent = (S.sd === h ? 'Hari ini · ' : '') + fmt(S.sd, { weekday: 'long', day: 'numeric', month: 'long' });
    $('#heroTxt').textContent = !hh.length ? 'Belum ada tugas' : sisa === 0 ? 'Semua selesai' : sisa + ' tugas tersisa';
    $('#heroNum').textContent = sel + '/' + hh.length;
    $('#heroRing').style.setProperty('--pct', (hh.length ? Math.round(sel * 100 / hh.length) : 0) + '%');
    renderStrip();
    // tab
    $$('.seg button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === S.tab)));
    $('#filterKat').innerHTML = chipsHtml(['Semua', ...KAT], S.fk, 'fk');

    let items = S.tab === 'hari' ? hh : S.tab === 'mendatang' ? itemsMendatang() : itemsSemua();
    if (S.fk !== 'Semua') items = items.filter((i) => i.t.kategori === S.fk);
    if (!items.length) {
      const msg = {
        hari: [S.sd === h ? 'Tidak ada tugas hari ini' : 'Tidak ada tugas di tanggal ini', 'Tekan Tambah untuk membuat pengingat baru.'],
        mendatang: ['Belum ada jadwal mendatang', 'Pengingat yang dijadwalkan nanti akan muncul di sini.'],
        semua: ['Belum ada pengingat', 'Mulai dengan menekan Tambah di menu bawah.']
      }[S.tab];
      $('#list').innerHTML = (S.tab === 'hari' ? sholatHtml(S.sd) : '') + `<div class="empty"><b>${msg[0]}</b>${msg[1]}</div>`;
    } else {
      $('#list').innerHTML = (S.tab === 'hari' ? sholatHtml(S.sd) : '') + items.map((i, n) => kartuHtml(i, S.tab, n)).join('');
    }
    renderKal();
    jadwalAlarm();
  }

  // ============================================
  // AKSI TUGAS (optimistic)
  // ============================================
  const cari = (id) => S.tugas.find((t) => t.id === id);

  function toggle(id, key) {
    const t = cari(id); if (!t) return;
    const baru = t.doneKey !== key;
    t.doneKey = baru ? key : (t.doneKey === key ? '' : t.doneKey);
    save('rm_tugas', S.tugas); renderList();                    // UI instan
    antri({ op: 'done', id, key, value: baru });                // sinkron di latar belakang
  }

  // ============================================
  // FORM TAMBAH / UBAH
  // ============================================
  // ---------- nada per pengingat + roda jam ----------
  const NADA = [['bawaan', 'Bawaan HP'], ['marimba', 'Marimba'], ['lonceng', 'Lonceng'], ['kristal', 'Kristal'], ['sonar', 'Sonar'], ['pagi', 'Pagi'], ['digital', 'Digital'], ['adzan', 'Adzan'], ['bedug', 'Bedug'], ['getar', 'Hanya getar']];
  const namaNada = (id) => (NADA.find((n) => n[0] === id) || [0, id])[1];
  function renderNadaForm() {
    const el = $('#f-nada'); if (!el) return;
    const cur = S.F.nada || '';
    el.innerHTML = [['', 'Ikut pengaturan']].concat(NADA).map(([id, nama]) => `<button type="button" class="chip" data-act="fnada" data-v="${id}" aria-pressed="${cur === id}">${nama}</button>`).join('');
  }
  const RH = 44;
  const roda = { jam: { el: null, n: 24 }, men: { el: null, n: 60 } };
  const pad2 = (n) => String(n).padStart(2, '0');
  function bangunRoda(r, el) {
    r.el = el; let h = '';
    for (let c = 0; c < 3; c++) for (let i = 0; i < r.n; i++) h += `<div class="wi" data-i="${i}">${pad2(i)}</div>`;
    el.innerHTML = h;
  }
  function nilaiRoda(r) { return ((Math.round(r.el.scrollTop / RH) % r.n) + r.n) % r.n; }
  function tandaiRoda(r) {
    const k = Math.round(r.el.scrollTop / RH); const it = r.el.children;
    const lama = r.el.querySelector('.sel'); if (lama && lama !== it[k]) lama.classList.remove('sel');
    if (it[k]) it[k].classList.add('sel');
    r.el.setAttribute('aria-valuenow', String(k % r.n)); r.el.setAttribute('aria-valuetext', pad2(k % r.n));
  }
  function simpanJam() { $('#f-jam').value = pad2(nilaiRoda(roda.jam)) + ':' + pad2(nilaiRoda(roda.men)); }
  function setJam(str) {
    $('#f-jam').value = /^\d{2}:\d{2}$/.test(str) ? str : '09:00';
    const [h, m] = $('#f-jam').value.split(':').map(Number);
    const taruh = () => {
      [[roda.jam, h], [roda.men, m]].forEach(([r, v]) => { if (r.el) { r.el.scrollTop = (r.n + v) * RH; tandaiRoda(r); } });
    };
    taruh(); requestAnimationFrame(taruh); setTimeout(taruh, 120); setTimeout(taruh, 350);
  }
  function pasangRoda() {
    const ej = $('#wJam'), em = $('#wMen'); if (!ej || !em) return;
    bangunRoda(roda.jam, ej); bangunRoda(roda.men, em);
    [roda.jam, roda.men].forEach((r) => {
      let t = null, raf = 0;
      r.el.addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; tandaiRoda(r); });
        clearTimeout(t);
        t = setTimeout(() => {
          const k = Math.round(r.el.scrollTop / RH);
          if (k < r.n || k >= 2 * r.n) r.el.scrollTop = (r.n + (k % r.n)) * RH;
          tandaiRoda(r); simpanJam();
        }, 110);
      }, { passive: true });
      r.el.addEventListener('click', (e) => { const it = e.target.closest('.wi'); if (it) r.el.scrollTo({ top: Array.prototype.indexOf.call(r.el.children, it) * RH, behavior: 'smooth' }); });
      r.el.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return;
        e.preventDefault(); r.el.scrollTo({ top: Math.round(r.el.scrollTop / RH + d) * RH, behavior: 'smooth' });
      });
    });
  }
  function defaultForm() {
    let tgl = hariIni(); let jam = jamSekarang();
    let h = parseInt(jam.slice(0, 2), 10) + 1;
    if (h > 23) { tgl = addDays(tgl, 1); h = 7; }
    return { id: null, judul: '', kategori: 'Kerja', tanggal: tgl, jam: String(h).padStart(2, '0') + ':00', remind: ['10 menit', 'Tepat waktu'], ulang: 'Tidak', zoom: '', butuhFoto: false, suara: true, nada: '' };
  }

  function isiForm() {
    const F = S.F;
    $('#f-judul').value = F.judul; setTglForm(F.tanggal); setJam(F.jam);
    $('#f-zoom').value = F.zoom;
    $('#f-kat').innerHTML = chipsHtml(KAT, F.kategori, 'fkat');
    $('#f-remind').innerHTML = chipsHtml(REMIND, F.remind, 'fremind');
    $('#f-suara').checked = F.suara !== false;
    renderNadaForm();
    $('#f-ulang').innerHTML = chipsHtml(ULANG, F.ulang, 'fulang');
    $('#btnHapus').hidden = !F.id; $('#btnHapus').textContent = 'Hapus pengingat';
    $('#formErr').hidden = true;
    $('#btnSimpan').textContent = F.id ? 'Simpan perubahan' : 'Simpan pengingat';
  }

  function bukaForm(id, tgl, judulAwal) {
    const t = id ? cari(id) : null;
    if (S.screen !== 'form') S.from = S.screen;
    S.editId = t ? t.id : null;
    S.F = t ? { id: t.id, judul: t.judul, kategori: t.kategori, tanggal: t.tanggal, jam: t.jam, remind: t.remind.slice(), ulang: t.ulang, zoom: t.zoom, butuhFoto: false, suara: S.suara[t.id] !== false, nada: S.nadaT[t.id] || '' } : defaultForm();
    if (!t && tgl) { S.F.tanggal = tgl; if (tgl !== hariIni()) S.F.jam = '09:00'; }
    else if (!t && S.screen === 'hari' && S.sd > hariIni()) { S.F.tanggal = S.sd; S.F.jam = '09:00'; }
    if (!t && judulAwal) S.F.judul = judulAwal;
    isiForm();
    go('form');
  }

  function simpanForm(e) {
    e.preventDefault();
    const F = S.F;
    F.judul = $('#f-judul').value.trim(); F.tanggal = $('#f-tgl').value; F.jam = $('#f-jam').value; F.zoom = $('#f-zoom').value.trim();
    const err = !F.judul ? 'Judul pengingat wajib diisi.' : !F.tanggal ? 'Tanggal mulai wajib diisi.' : !F.jam ? 'Jam mulai wajib diisi.' : '';
    if (err) { const el = $('#formErr'); el.textContent = err; el.hidden = false; (!F.judul ? $('#f-judul') : !F.tanggal ? $('#f-tgl') : $('#wJam')).focus(); return; }

    const lama = F.id ? cari(F.id) : null;
    const t = {
      id: F.id || uid(), judul: F.judul, kategori: F.kategori, tanggal: F.tanggal, jam: F.jam, ulang: F.ulang,
      remind: F.remind.slice(), zoom: F.zoom, butuhFoto: false,
      doneKey: lama ? lama.doneKey : '', fotoUrl: lama ? lama.fotoUrl : '',
      createdAt: lama ? lama.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    if (lama) Object.assign(lama, t); else S.tugas.push(t);
    save('rm_tugas', S.tugas);
    if (NATIVE) {
      S.suara[t.id] = $('#f-suara').checked; save('rm_suara', S.suara);
      if (F.nada) S.nadaT[t.id] = F.nada; else delete S.nadaT[t.id];
      save('rm_nadat', S.nadaT);
    }
    antri({ op: 'upsert', task: t });
    S.tab = terjadiPada(t, hariIni()) ? 'hari' : 'mendatang';
    renderList();
    if (S.from === 'kal') { setKal(t.tanggal); renderKal(); go('kal'); } else go('hari');
    toast(lama ? 'Perubahan tersimpan.' : 'Pengingat tersimpan.');
  }

  let hapusT = null;
  function hapusForm() {
    const b = $('#btnHapus');
    if (!b.dataset.sure) {
      b.dataset.sure = '1'; b.textContent = 'Yakin hapus? Ketuk sekali lagi';
      hapusT = setTimeout(() => { delete b.dataset.sure; b.textContent = 'Hapus pengingat'; }, 3500); return;
    }
    clearTimeout(hapusT); delete b.dataset.sure;
    const id = S.F.id; if (!id) return;
    S.tugas = S.tugas.filter((t) => t.id !== id); save('rm_tugas', S.tugas);
    if (S.suara[id] !== undefined) { delete S.suara[id]; save('rm_suara', S.suara); }
    if (S.nadaT[id] !== undefined) { delete S.nadaT[id]; save('rm_nadat', S.nadaT); }
    antri({ op: 'delete', id });
    renderList(); go(S.from === 'kal' ? 'kal' : 'hari'); toast('Pengingat dihapus.');
  }

  // ============================================
  // TEMA & LAYAR SAMBUT
  // ============================================
  function renderTema() {
    const dark = S.set.theme === 'dark';
    $('#t-mode').innerHTML = `<button type="button" class="chip" data-act="mode" data-v="light" aria-pressed="${!dark}">Terang</button><button type="button" class="chip" data-act="mode" data-v="dark" aria-pressed="${dark}">Gelap</button>`;
    $('#t-preset').innerHTML = PRESET.map((p, i) =>
      `<button type="button" class="preset" data-act="preset" data-v="${i}" aria-pressed="${S.set.preset === i}"><span><i style="background:${p.a}"></i><i style="background:${p.b}"></i><i style="background:${p.c}"></i></span>${p.n}${S.set.preset === i ? ' · Dipakai' : ''}</button>`).join('');
    if (!$('#c-url').value) $('#c-url').value = (load('rm_conn', {}).url) || '';
    if (document.activeElement !== $('#w-title')) $('#w-title').value = S.set.wTitle;
    if (document.activeElement !== $('#w-msg')) $('#w-msg').value = S.set.wMsg;
  }

  let wTimer = null;
  function tampilSambut() {
    const w = $('#welcome');
    $('#wTitle').textContent = S.set.wTitle || CONFIG.APP_NAME; $('#wMsg').textContent = S.set.wMsg || '';
    w.hidden = true; void w.offsetWidth; w.classList.remove('out'); w.hidden = false;   // memulai ulang animasi
    clearTimeout(wTimer); wTimer = setTimeout(tutupSambut, 3200);
  }
  function tutupSambut() {
    clearTimeout(wTimer); const w = $('#welcome'); if (w.hidden) return;
    w.classList.add('out'); setTimeout(() => { w.hidden = true; }, 500);
  }

  // ============================================
  // SAMBUNGAN SERVER (disimpan di HP ini)
  // ============================================
  function simpanConn() {
    const url = $('#c-url').value.trim(), key = $('#c-key').value.trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(url)) { toast('URL harus berakhiran /exec (URL Web App GAS).', true); $('#c-url').focus(); return; }
    if (!key) { toast('Kunci API wajib diisi.', true); $('#c-key').focus(); return; }
    save('rm_conn', { url, key });
    CONFIG.GAS_URL = url; CONFIG.API_KEY = key; authGagal = false;
    $('#c-key').value = '';
    toast('Tersimpan. Menyambungkan…'); renderList(); refresh();
  }

  // ============================================
  // INSTALL PWA
  // ============================================
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function renderInstall() {
    const b = $('#btnInstall'), h = $('#installHint');
    if (NATIVE) { const kotak = b.closest('.card-box'); if (kotak) kotak.hidden = true; return; }
    if (standalone()) { b.hidden = true; h.textContent = 'Aplikasi sudah terpasang di layar depan.'; return; }
    b.hidden = false;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    h.textContent = S.installEvt ? 'Pasang seperti aplikasi biasa agar terbuka cepat dan layar penuh.'
      : ios ? 'Di iPhone: ketuk tombol Bagikan di Safari, lalu pilih "Tambahkan ke Layar Utama".'
        : 'Buka menu browser (tiga titik), lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".';
  }
  async function pasang() {
    if (S.installEvt) { S.installEvt.prompt(); try { await S.installEvt.userChoice; } catch (e) { /* abaikan */ } S.installEvt = null; renderInstall(); }
    else toast($('#installHint').textContent);
  }

  // ============================================
  // ALARM HP (aplikasi Android): jadwal dikirim ke plugin native
  // Berbunyi di volume ALARM, tampil di layar kunci, tahan restart.
  // Setiap pengingat selalu memunculkan pop-up layar penuh; suara bisa dimatikan per acara.
  // ============================================
  const NATIVE = !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform());
  const Alarm = NATIVE ? Capacitor.registerPlugin('RemaindAlarm') : null;
  const OFFS = { 'H-1 hari': 1440, '1 jam': 60, '30 menit': 30, '10 menit': 10, 'Tepat waktu': 0 };
  const lblM = (m) => (m >= 1440 ? Math.round(m / 1440) + ' hari' : m >= 60 ? (m / 60) + ' jam' : m + ' menit');
  S.suara = load('rm_suara', {});
  S.nadaT = load('rm_nadat', {});

  // ---------- waktu sholat ----------
  S.sh = Object.assign({ on: true, suara: true, kota: 'jakarta', nada: {}, hj: 0 }, load('rm_sholat', {}));
  if (![-1, 0, 1].includes(S.sh.hj)) S.sh.hj = 0;
  if (!S.sh.nada || typeof S.sh.nada !== 'object') S.sh.nada = {};
  if (!Sholat.KOTA[S.sh.kota]) S.sh.kota = 'jakarta';
  const simpanSh = () => save('rm_sholat', S.sh);
  function sholatHtml(tgl) {
    if (!S.sh.on) return '';
    const w = Sholat.waktu(tgl, S.sh.kota), now = Date.now(), hariIniTgl = tgl === hariIni();
    const nextIdx = hariIniTgl ? Sholat.NAMA.findIndex(([k]) => Sholat.epoch(tgl, w[k], S.sh.kota) > now) : -1;
    const sel = Sholat.NAMA.map(([k, n], i) => {
      const cls = ['sh-c', i === nextIdx ? 'next' : '', hariIniTgl && (nextIdx === -1 || i < nextIdx) ? 'lewat' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}"><span>${n}</span><b>${w[k]}</b></div>`;
    }).join('');
    const zona = Sholat.KOTA[S.sh.kota][3] === 7 ? 'WIB' : Sholat.KOTA[S.sh.kota][3] === 8 ? 'WITA' : 'WIT';
    return `<div class="sholat-card" aria-label="Waktu sholat"><div class="sh-top"><b>Waktu sholat</b><small>${esc(Sholat.KOTA[S.sh.kota][0])} · ${zona} · ${Sholat.status(tgl, S.sh.kota) === 'kemenag' ? 'Kemenag' : 'Perkiraan'}</small></div><div class="sh-row">${sel}</div></div>`;
  }
  let shBusy = false;
  async function sinkronSholat(paksa) {
    if (!S.sh.on || shBusy || !navigator.onLine) return;
    if (!paksa && Sholat.terakhir(S.sh.kota) > Date.now() - 6 * 3600e3 && Sholat.status(addDays(hariIni(), 3), S.sh.kota) === 'kemenag') return;
    shBusy = true;
    try { const n = await Sholat.sinkron(S.sh.kota, hariIni()); if (n) { renderSholatSet(); renderList(); refresh(); } if (paksa) toast(n ? 'Jadwal Kemenag diperbarui' : 'Data jadwal tidak ditemukan'); }
    catch (e) { if (paksa) toast('Gagal mengambil jadwal, memakai perkiraan'); }
    shBusy = false;
  }
  function renderSholatSet() {
    const k = $('#sh-kota'); if (!k) return;
    if (!k.options.length) k.innerHTML = Object.keys(Sholat.KOTA).map((id) => `<option value="${id}">${Sholat.KOTA[id][0]}</option>`).join('');
    k.value = S.sh.kota; $('#sh-on').checked = S.sh.on; $('#sh-suara').checked = S.sh.suara;
    const hj = $('#sh-hj'); if (hj) hj.value = String(S.sh.hj);
    const nb = $('#shNada');
    if (nb) nb.innerHTML = Sholat.NAMA.map(([id, n]) => `<div class="sh-nrow"><b>${n}</b><select class="sh-nada" data-k="${id}" aria-label="Nada ${n}">${[['', 'Ikut pengaturan']].concat(NADA).map(([v, t]) => `<option value="${v}"${(S.sh.nada[id] || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('');
    const inf = $('#shInfo'), tt = Sholat.terakhir(S.sh.kota);
    if (inf) inf.textContent = tt ? 'Terakhir diperbarui dari Kemenag: ' + new Date(tt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum pernah diambil dari Kemenag (memakai perkiraan). Sambungkan internet lalu tekan Perbarui.';
    $('#shPrev').innerHTML = (() => { const on = S.sh.on; S.sh.on = true; const h = sholatHtml(hariIni()); S.sh.on = on; return h; })();
  }
  function ubahSholat(e) {
    if (e && e.target && e.target.id === 'sh-hj') { S.sh.hj = parseInt(e.target.value, 10) || 0; simpanSh(); if (S.screen === 'kal') renderKal(); return; }
    const sel = e && e.target && e.target.closest ? e.target.closest('.sh-nada') : null;
    if (sel) { S.sh.nada[sel.dataset.k] = sel.value; simpanSh(); if (NATIVE) Alarm.contoh({ nama: sel.value || S.nada }).catch(() => { /* abaikan */ }); refresh(); return; }
    S.sh.on = $('#sh-on').checked; S.sh.suara = $('#sh-suara').checked; S.sh.kota = $('#sh-kota').value; simpanSh();
    renderSholatSet(); renderList(); sinkronSholat(true);
  }

  function hitungAlarm() {
    const out = [], now = Date.now(), hari = hariIni();
    S.tugas.forEach((t) => {
      const ms = new Set([0]);
      (t.remind || []).forEach((r) => { if (OFFS[r] !== undefined) ms.add(OFFS[r]); });
      const suara = S.suara[t.id] !== false;
      for (let i = 0; i <= 14; i++) {
        const d = addDays(hari, i); if (!terjadiPada(t, d) || t.doneKey === d) continue;
        ms.forEach((m) => {
          const at = Date.parse(d + 'T' + t.jam + ':00+07:00') - m * 60000;
          if (at > now + 3000) out.push({ id: t.id + '|' + d + '|' + m, at, suara, nada: S.nadaT[t.id] || '', judul: t.judul, isi: t.jam + ' · ' + t.kategori + (m ? ' (' + lblM(m) + ' lagi)' : '') });
        });
      }
    });
    if (S.sh.on) {
      for (let i = 0; i <= 7; i++) {
        const d = addDays(hari, i), w = Sholat.waktu(d, S.sh.kota);
        Sholat.NAMA.forEach(([k, n]) => {
          const at = Sholat.epoch(d, w[k], S.sh.kota);
          if (at > now + 3000) out.push({ id: 'sholat-' + k + '|' + d + '|0', at, suara: S.sh.suara, nada: S.sh.nada[k] || '', judul: 'Waktu sholat ' + n, isi: w[k] + ' · ' + Sholat.KOTA[S.sh.kota][0] });
        });
      }
    }
    return out.sort((a, b) => a.at - b.at).slice(0, 200);
  }
  S.nada = load('rm_nada', 'bawaan');
  function renderNada() {
    const el = $('#nadaList'); if (!el) return;
    el.innerHTML = NADA.map(([id, nama]) => `<button type="button" class="chip" data-act="nada" data-v="${id}" aria-pressed="${S.nada === id}">${nama}</button>`).join('');
  }
  async function pilihNada(id) {
    S.nada = id; save('rm_nada', id); renderNada();
    try { await Alarm.setNada({ nama: id }); await Alarm.contoh({ nama: id }); } catch (e) { toast(e.message || 'Gagal memutar contoh.', true); }
  }
  let alarmT = null;
  function jadwalAlarm() {
    if (!NATIVE) return;
    clearTimeout(alarmT);
    alarmT = setTimeout(() => {
      const items = hitungAlarm();
      Alarm.sinkron({ items }).then((r) => {
        if (r && r.jumlah < items.length) toast('Sebagian alarm gagal dijadwalkan. Cek izin aplikasi.', true);
        if (S.screen === 'alarm') renderAlarmStatus();
      }).catch((e) => { toast('Alarm gagal dijadwalkan: ' + ((e && e.message) || 'izin ditolak'), true); });
    }, 600);
  }
  async function renderWidgetStatus() {
    if (!NATIVE) return;
    const el = $('#widgetStat'), cara = $('#widgetCara'); if (!el) return;
    try {
      const s = await Alarm.statusWidget();
      el.textContent = (s.terpasang + (s.terpasangQuran || 0)) > 0 ? `Widget terpasang di layar utama: jadwal ${s.terpasang}, Al-Qur'an ${s.terpasangQuran || 0}.` : 'Belum ada widget di layar utama.';
      cara.hidden = !!s.dukung && (s.terpasang + (s.terpasangQuran || 0)) === 0 ? true : false;
    } catch (e) { el.textContent = ''; cara.hidden = false; }
  }
  async function pasangWidget(jenis) {
    try {
      const r = await Alarm.pasangWidget({ jenis: jenis || 'jadwal' });
      if (r.diminta) toast('Ikuti petunjuk di layar HP untuk menaruh widget.');
      else { $('#widgetCara').hidden = false; toast('HP ini belum mendukung pemasangan otomatis. Ikuti cara manual di bawah.', true); }
    } catch (e) { $('#widgetCara').hidden = false; toast('Tidak bisa memasang widget otomatis. Ikuti cara manual.', true); }
    setTimeout(renderWidgetStatus, 2500);
  }

  async function renderAlarmStatus() {
    if (!NATIVE) return;
    renderNada();
    try {
      const g = await Alarm.getNada(); if (g && g.nama) { S.nada = g.nama; save('rm_nada', S.nada); renderNada(); }
    } catch (e) { /* abaikan */ }
    try {
      const s = await Alarm.status();
      $('#alarmStat').innerHTML = [
        [s.notifikasi, 'Notifikasi diizinkan', 'Notifikasi belum diizinkan'],
        [s.layarPenuh, 'Layar penuh di layar kunci diizinkan', 'Layar penuh belum diizinkan'],
        [s.baterai, 'Bebas dari hemat baterai', 'Masih dibatasi hemat baterai'],
        [s.jumlah > 0, s.jumlah + ' alarm terjadwal, berikutnya ' + (s.berikut ? new Date(s.berikut).toLocaleString('id-ID', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'),
          'Belum ada alarm terjadwal. Buat pengingat dulu.']
      ].map((x) => `<li class="${x[0] ? 'ok' : ''}">${x[0] ? x[1] : x[2]}</li>`).join('');
    } catch (e) { /* abaikan */ }
  }
  async function aksiAlarm(nama, el) {
    if (!NATIVE) return;
    try {
      if (nama === 'alarmUji' || nama === 'alarmUjiSenyap') {
        await Alarm.mintaIzin(); await Alarm.setTema(S.at); await Alarm.uji({ suara: nama === 'alarmUji' });
        toast('Berbunyi 5 detik lagi. Kunci layar untuk uji.');
      } else if (nama === 'alarmIzin') await Alarm.mintaIzin();
      else await Alarm.bukaPengaturan({ jenis: el.dataset.v });
    } catch (e) { toast(e.message || 'Gagal.', true); }
    setTimeout(renderAlarmStatus, 1500);
  }

  // ---------- warna layar penuh & pop-up alarm ----------
  const AT_DEF = { bgA: '#FFF6D6', bgB: '#FFD23F', teks: '#111111', tb1: '#FF7A59', tb2: '#7FD6FF', gaya: 'solid', tampil: 'pulau' };
  const AT_PRESET = [
    ['Bold Pop', AT_DEF],
    ['Aurora', { bgA: '#241A5E', bgB: '#0A6A86', teks: '#FFFFFF', tb1: '#A78BFA', tb2: '#2DD4BF', gaya: 'gradasi' }],
    ['Noir', { bgA: '#0B0F0E', bgB: '#0F2F26', teks: '#F1F5F3', tb1: '#34D399', tb2: '#3A4642', gaya: 'gradasi' }],
    ['Samudra', { bgA: '#0B2E3A', bgB: '#0B2E3A', teks: '#FFFFFF', tb1: '#FF5A5F', tb2: '#1F5666', gaya: 'solid' }],
    ['Senja', { bgA: '#7C2D12', bgB: '#BE185D', teks: '#FFFFFF', tb1: '#FDBA74', tb2: '#4C1D95', gaya: 'gradasi' }],
    ['Putih', { bgA: '#FFFFFF', bgB: '#E5E7EB', teks: '#111111', tb1: '#16A34A', tb2: '#D1D5DB', gaya: 'solid' }]
  ];
  const HEX = /^#[0-9a-fA-F]{6}$/;
  S.at = Object.assign({}, AT_DEF, load('rm_atema', {}));
  Object.keys(AT_DEF).forEach((k) => { if (k !== 'gaya' && k !== 'tampil' && !HEX.test(S.at[k])) S.at[k] = AT_DEF[k]; });
  if (S.at.gaya !== 'gradasi') S.at.gaya = 'solid';
  S.at.tampil = S.at.tampil === 'penuh' ? 'penuh' : 'pulau';
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const rasio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const teksDi = (hex) => (lum(hex) > 0.4 ? '#111111' : '#FFFFFF');

  function pratinjauAt() {
    const a = S.at, bg = a.gaya === 'gradasi' ? `linear-gradient(160deg,${a.bgA},${a.bgB})` : a.bgA;
    const prev = $('#atPrev'); if (!prev) return;
    prev.style.background = bg; prev.style.color = a.teks; prev.style.borderColor = a.teks;
    [['#atB1', a.tb1], ['#atB2', a.tb2]].forEach(([q, c]) => { const e = $(q); e.style.background = c; e.style.color = teksDi(c); e.style.borderColor = a.teks; });
    const n = $('#atNotif'); n.style.background = a.bgA; n.style.color = a.teks; n.style.borderColor = a.tb1;
    $('#atWarn').hidden = rasio(a.teks, a.bgA) >= 4.5;
  }
  function renderWarna() {
    const a = S.at;
    $$('[data-at]').forEach((i) => { if (i.value !== a[i.dataset.at]) i.value = a[i.dataset.at]; });
    $('#clrB').hidden = a.gaya !== 'gradasi';
    $('#atGaya').innerHTML = [['solid', 'Satu warna'], ['gradasi', 'Gradasi']].map(([k, l]) => `<button type="button" class="chip" data-act="atGaya" data-v="${k}" aria-pressed="${a.gaya === k}">${l}</button>`).join('');
    $('#atTampil').innerHTML = [['pulau', 'Pulau (ala Dynamic Island)'], ['penuh', 'Layar penuh']].map(([k, l]) => `<button type="button" class="chip" data-act="atTampil" data-v="${k}" aria-pressed="${a.tampil === k}">${l}</button>`).join('');
    $('#atPreset').innerHTML = AT_PRESET.map(([n, v], i) => `<button type="button" class="chip" data-act="atPreset" data-v="${i}" aria-pressed="false">${n}</button>`).join('');
    pratinjauAt();
  }
  let atT = null;
  function simpanAt() {
    save('rm_atema', S.at); pratinjauAt();
    clearTimeout(atT);
    atT = setTimeout(() => { if (NATIVE) Alarm.setTema(S.at).catch(() => { /* abaikan */ }); }, 250);
  }

  // ============================================
  // KALENDER (gaya iPhone: titik kecil pada tanggal yang punya acara)
  // ============================================
  const WD = [['MG', 'Minggu'], ['SN', 'Senin'], ['SL', 'Selasa'], ['RB', 'Rabu'], ['KM', 'Kamis'], ['JM', 'Jumat'], ['SB', 'Sabtu']];
  const bulanAwal = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const acaraPada = (tgl) => S.tugas.filter((t) => terjadiPada(t, tgl)).sort((a, b) => (a.jam < b.jam ? -1 : 1));
  function setKal(tgl) { S.cal = { y: +tgl.slice(0, 4), m: +tgl.slice(5, 7) - 1, sel: tgl }; }

  function renderKalList() {
    const sel = S.cal.sel, list = acaraPada(sel), selesai = list.filter((t) => t.doneKey === sel).length;
    $('#kalHead').innerHTML = `<div><div class="kal-date">${esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><div class="kal-count">${infoLibur(sel)}${list.length ? `${selesai} dari ${list.length} selesai` : 'Tidak ada acara'}</div></div><button type="button" class="kal-add" data-act="kalAdd">+ Tambah</button>`;
    $('#kalList').innerHTML = sholatHtml(sel) + (list.length
      ? list.map((t, i) => kartuHtml({ t, key: sel, late: false }, 'hari', i)).join('')
      : '<div class="empty"><b>Tidak ada acara</b>Tekan Tambah untuk membuat acara di tanggal ini.</div>');
  }

  function renderKal(dir) {
    const box = $('#kalBox'); if (!box || !S.cal) return;
    const { y, m, sel } = S.cal, first = bulanAwal(y, m), hari = hariIni();
    const start = addDays(first, -hariMinggu(first));           // pekan dimulai Minggu
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i), ev = acaraPada(d), has = ev.length > 0, all = has && ev.every((t) => t.doneKey === d);
      const cls = ['day', d.slice(0, 7) !== first.slice(0, 7) ? 'out' : '', d === hari ? 'today' : '', d === sel ? 'sel' : '', has ? 'has' : '', all ? 'alldone' : '', Libur.merah(d) ? 'red' : ''].filter(Boolean).join(' ');
      const lbl = fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + Hijri.panjang(d, S.sh.hj) + (Libur.nama(d) ? ', libur ' + Libur.nama(d) : '') + (has ? `, ${ev.length} acara` : ', tidak ada acara');
      cells += `<button type="button" class="${cls}" data-act="day" data-v="${d}" aria-label="${esc(lbl)}" aria-pressed="${d === sel}"><span class="n">${+d.slice(8)}<em class="hj">${Hijri.label(d, S.sh.hj)}</em></span><i class="dot"></i></button>`;
    }
    box.innerHTML = `<div class="cal-top"><h2 class="cal-month">${esc(fmt(first, { month: 'long', year: 'numeric' }))}</h2>
      <div class="cal-btns"><button type="button" class="cal-now" data-act="calNow">Hari ini</button>
      <button type="button" class="cal-btn" data-act="calPrev" aria-label="Bulan sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="cal-btn" data-act="calNext" aria-label="Bulan berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
      <div class="cal-wd">${WD.map((w) => `<span title="${w[1]}"${w[1] === 'Minggu' ? ' class="red"' : ''}>${w[0]}</span>`).join('')}</div>
      <div class="cal-grid${dir ? ' sl-' + dir : ''}">${cells}</div>`;
    renderKalList();
  }

  function infoLibur(tgl) {
    const n = Libur.nama(tgl), c = Libur.cuti(tgl);
    return n ? `<span class="kal-libur">Libur: ${esc(n)} · </span>` : c ? `<span class="kal-libur cuti">${esc(c)} · </span>` : '';
  }

  // kalender mini di form "Tanggal mulai" (tampilan sama dengan menu Kalender)
  function setTglForm(tgl) {
    $('#f-tgl').value = tgl; S.fcal = { y: +tgl.slice(0, 4), m: +tgl.slice(5, 7) - 1 }; renderKalForm();
  }
  function renderKalForm(dir) {
    const box = $('#fKal'); if (!box || !S.fcal) return;
    const { y, m } = S.fcal, sel = $('#f-tgl').value, first = bulanAwal(y, m), hari = hariIni();
    const start = addDays(first, -hariMinggu(first));
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i);
      const cls = ['day', d.slice(0, 7) !== first.slice(0, 7) ? 'out' : '', d === hari ? 'today' : '', d === sel ? 'sel' : '', Libur.merah(d) ? 'red' : ''].filter(Boolean).join(' ');
      const lbl = fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + Hijri.panjang(d, S.sh.hj) + (Libur.nama(d) ? ', libur ' + Libur.nama(d) : '');
      cells += `<button type="button" class="${cls}" data-act="fday" data-v="${d}" aria-label="${esc(lbl)}" aria-pressed="${d === sel}"><span class="n">${+d.slice(8)}<em class="hj">${Hijri.label(d, S.sh.hj)}</em></span></button>`;
    }
    const n = Libur.nama(sel), c = Libur.cuti(sel);
    box.innerHTML = `<div class="cal-top"><h2 class="cal-month">${esc(fmt(first, { month: 'long', year: 'numeric' }))}</h2>
      <div class="cal-btns"><button type="button" class="cal-now" data-act="fNow">Hari ini</button>
      <button type="button" class="cal-btn" data-act="fPrev" aria-label="Bulan sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="cal-btn" data-act="fNext" aria-label="Bulan berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
      <div class="cal-wd">${WD.map((w) => `<span${w[1] === 'Minggu' ? ' class="red"' : ''}>${w[0]}</span>`).join('')}</div>
      <div class="cal-grid${dir ? ' sl-' + dir : ''}">${cells}</div>
      <div class="cal-info" aria-live="polite">${esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${n ? `<em>Libur: ${esc(n)}</em>` : c ? `<em class="cuti">${esc(c)}</em>` : ''}</div>`;
  }
  function geserFKal(delta) {
    let { y, m } = S.fcal; m += delta; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
    S.fcal = { y, m }; renderKalForm(delta > 0 ? 'next' : 'prev');
  }

  function geserBulan(delta) {
    let { y, m } = S.cal; m += delta;
    if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
    const awal = bulanAwal(y, m), h = hariIni();
    S.cal = { y, m, sel: h.slice(0, 7) === awal.slice(0, 7) ? h : awal };
    renderKal(delta > 0 ? 'next' : 'prev');
  }

  function pilihHari(tgl) {
    const bulanIni = bulanAwal(S.cal.y, S.cal.m).slice(0, 7);
    if (tgl.slice(0, 7) !== bulanIni) { const dir = tgl > S.cal.sel ? 'next' : 'prev'; setKal(tgl); renderKal(dir); return; }
    S.cal.sel = tgl;
    $$('.day.sel').forEach((b) => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); });
    const b = $(`.day[data-v="${tgl}"]`); if (b) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); }   // transisi lingkaran halus
    renderKalList();
  }

  // geser kiri/kanan untuk ganti bulan
  let tx = 0, ty = 0;
  $('#scr-kal').addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  $('#scr-kal').addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dy) < 40 && e.target.closest('.cal')) geserBulan(dx < 0 ? 1 : -1);
  }, { passive: true });

  // ============================================
  // NAVIGASI SPA (transisi halus, 0ms)
  // ============================================
  let dariBack = false, backAkhir = 0;
  const pilas = [];
  /** Tombol/gestur back: kembali ke halaman sebelumnya; di beranda, dua kali tekan baru keluar. true = sudah ditangani. */
  function kembali() {
    if (S.screen !== 'hari' || pilas.length) {
      let t = pilas.pop();
      while (t === S.screen && pilas.length) t = pilas.pop();
      if (!t || t === S.screen) t = 'hari';
      dariBack = true; try { go(t); } finally { dariBack = false; }
      if (t === 'hari') pilas.length = 0;
      return true;
    }
    const n = Date.now();
    if (n - backAkhir < 2000) return false;
    backAkhir = n; toast('Tekan sekali lagi untuk keluar');
    return true;
  }
  window.__rmBack = kembali;
  window.addEventListener('popstate', () => { if (S.screen !== 'hari' || pilas.length) kembali(); });
  function go(v) {
    if (v === S.screen) return;
    const old = $('#scr-' + S.screen), nu = $('#scr-' + v);
    const fwd = ORDER.indexOf(v) > ORDER.indexOf(S.screen);
    old.classList.add(fwd ? 'leave-left' : 'from-right');
    nu.classList.add(fwd ? 'from-right' : 'leave-left');
    nu.scrollTop = 0; void nu.offsetWidth;
    old.classList.remove('active');
    nu.classList.remove('from-right', 'leave-left'); nu.classList.add('active');
    setTimeout(() => old.classList.remove('leave-left', 'from-right'), 320);
    const sebelum = S.screen;
    S.screen = v;
    if (!dariBack) {
      const tab = (x) => x === 'hari' || x === 'kal' || x === 'quran';
      if (v === 'hari') pilas.length = 0;
      else if (!(tab(sebelum) && tab(v))) { pilas.push(sebelum); if (pilas.length > 20) pilas.shift(); }
      try { history.pushState({ rm: 1 }, ''); } catch (e) { /* abaikan */ }
    }
    const mb = $('#btnMenu'); if (mb) mb.setAttribute('aria-expanded', String(GRUP_SET.includes(v)));
    if (!GRUP_SET.includes(v)) S.balik = v;
    $$('.nav button').forEach((b) => { if (b.dataset.v === (v === 'baca' ? 'quran' : v)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const nav = $('.nav'); nav.dataset.v = v; if (POS_NAV[v]) nav.style.setProperty('--p', POS_NAV[v]);
    judulHeader();
    if (v === 'kal') renderKal();
    if (v === 'alarm') renderAlarmStatus();
    if (v === 'widget') renderWidgetStatus();
    if (v === 'sholat') renderSholatSet();
    if (v === 'quran' && window.Quran) Quran.tampilDaftar();
    if (v === 'hari' && window.Quran) Quran.kartu();
    if (v === 'warna') renderWarna();
    if (v === 'tema') { renderTema(); renderInstall(); }
  }
  function sapa() {
    const j = parseInt(jamSekarang().slice(0, 2), 10);
    return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam';
  }
  function judulHeader() {
    const judul = S.screen === 'form' ? (S.editId ? 'Ubah pengingat' : 'Pengingat baru') : TITLES[S.screen];
    const sub = S.screen === 'hari' ? sapa()
      : S.screen === 'kal' ? 'Titik kecil = ada acara'
        : S.screen === 'set' ? 'Atur aplikasi'
          : S.screen === 'form' ? 'Waktu dan pop-up'
            : S.screen === 'alarm' ? 'Nada, izin, dan uji'
              : S.screen === 'widget' ? 'Pengingat di layar utama'
              : S.screen === 'quran' ? 'Baca dan tandai' : S.screen === 'baca' ? 'Cubit untuk zoom'
              : S.screen === 'sholat' ? 'Jadwal 5 waktu'
              : S.screen === 'warna' ? 'Layar penuh dan pop-up' : 'Mode dan warna aplikasi';
    const t = $('#title'), st = $('#subtitle');
    if (t.textContent !== judul || st.textContent !== sub) {
      [t, st].forEach((e) => { e.classList.remove('swap'); void e.offsetWidth; e.classList.add('swap'); });   // animasi judul saat pindah menu
    }
    t.textContent = judul; st.textContent = sub;
  }

  // ============================================
  // TOAST
  // ============================================
  let toastT = null;
  function toast(msg, err) {
    const t = $('#toast'); t.textContent = ''; const dot = document.createElement('i'); dot.className = 'dot'; const tx = document.createElement('span'); tx.textContent = msg; t.append(dot, tx); t.classList.toggle('err', !!err); t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), err ? 4200 : 2600);
  }

  // ============================================
  // EVENT (delegasi)
  // ============================================
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, v = el.dataset.v;
    switch (a) {
      case 'go': if (v === 'form') { if (S.screen !== 'form') bukaForm(null); } else go(v); break;
      case 'tab': S.tab = v; renderList(); break;
      case 'fk': S.fk = v; renderList(); break;
      case 'toggle': toggle(el.dataset.id, el.dataset.key); break;
      case 'edit': bukaForm(el.dataset.id); break;
      case 'fkat': S.F.kategori = v; $('#f-kat').innerHTML = chipsHtml(KAT, v, 'fkat'); break;
      case 'fulang': S.F.ulang = v; $('#f-ulang').innerHTML = chipsHtml(ULANG, v, 'fulang'); break;
      case 'fremind': {
        const i = S.F.remind.indexOf(v); if (i >= 0) S.F.remind.splice(i, 1); else S.F.remind.push(v);
        S.F.remind.sort((x, y) => REMIND.indexOf(x) - REMIND.indexOf(y));
        $('#f-remind').innerHTML = chipsHtml(REMIND, S.F.remind, 'fremind'); break;
      }
      case 'batalForm': go(S.from && S.from !== 'form' ? S.from : 'hari'); break;
      case 'hapus': hapusForm(); break;
      case 'toggleTheme': case 'mode':
        S.set.theme = a === 'mode' ? v : (S.set.theme === 'dark' ? 'light' : 'dark');
        applyTheme(); renderTema(); simpanSet(); break;
      case 'preset': S.set.preset = Number(v); applyTheme(); renderTema(); simpanSet(); break;
      case 'replay': tampilSambut(); break;
      case 'skipWelcome': tutupSambut(); break;
      case 'install': pasang(); break;
      case 'conn': simpanConn(); break;
      case 'menu': go(GRUP_SET.includes(S.screen) ? (S.balik || 'hari') : 'set'); break;
      case 'widgetPasang': pasangWidget(); break;
      case 'widgetPasangQuran': pasangWidget('quran'); break;
      case 'alarmUji': case 'alarmUjiSenyap': case 'alarmIzin': case 'alarmPeng': aksiAlarm(a, el); break;
      case 'sd': S.sd = v; renderList(); break;
      case 'atPreset': S.at = Object.assign({}, AT_PRESET[Number(v)][1], { tampil: S.at.tampil }); renderWarna(); simpanAt(); break;
      case 'atGaya': S.at.gaya = v; renderWarna(); simpanAt(); break;
      case 'atTampil': S.at.tampil = v; renderWarna(); simpanAt(); break;
      case 'atReset': S.at = Object.assign({}, AT_DEF); renderWarna(); simpanAt(); toast('Dikembalikan ke Bold Pop.'); break;
      case 'nada': pilihNada(v); break;
      case 'shSync': sinkronSholat(true); break;
      case 'fnada': S.F.nada = v; renderNadaForm(); if (NATIVE) Alarm.contoh({ nama: v || S.nada }).catch(() => { /* abaikan */ }); break;
      case 'nadaStop': if (NATIVE) Alarm.hentikanContoh().catch(() => { /* abaikan */ }); break;
      case 'day': pilihHari(v); break;
      case 'calPrev': geserBulan(-1); break;
      case 'calNext': geserBulan(1); break;
      case 'calNow': setKal(hariIni()); renderKal(); break;
      case 'fday': { const keBulan = v.slice(0, 7) !== bulanAwal(S.fcal.y, S.fcal.m).slice(0, 7); $('#f-tgl').value = v; if (keBulan) S.fcal = { y: +v.slice(0, 4), m: +v.slice(5, 7) - 1 }; renderKalForm(keBulan ? (v > bulanAwal(S.fcal.y, S.fcal.m) ? 'next' : 'prev') : ''); break; }
      case 'fPrev': geserFKal(-1); break;
      case 'fNext': geserFKal(1); break;
      case 'fNow': setTglForm(hariIni()); break;
      case 'kalAdd': bukaForm(null, S.cal.sel); break;
    }
  });

  $('#formTugas').addEventListener('submit', simpanForm);
  $('#scr-sholat').addEventListener('change', ubahSholat);
  $('#scr-warna').addEventListener('input', (e) => { const k = e.target && e.target.dataset && e.target.dataset.at; if (k && HEX.test(e.target.value)) { S.at[k] = e.target.value; simpanAt(); } });
  $('#w-title').addEventListener('input', (e) => { S.set.wTitle = e.target.value; simpanSet(); });
  $('#w-msg').addEventListener('input', (e) => { S.set.wMsg = e.target.value; simpanSet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { tutupSambut(); } });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; renderInstall(); });
  window.addEventListener('appinstalled', () => { S.installEvt = null; renderInstall(); toast('Aplikasi terpasang.'); });
  window.addEventListener('online', () => { flush(); refresh(); });
  window.addEventListener('offline', () => setSync('off'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { sinkronSholat(); S.sd = hariIni(); S.sdCenter = true; renderList(); judulHeader(); refresh(); } });
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60000);

  // ============================================
  // INIT — tampil instan dari localStorage, lalu segarkan dari server
  // ============================================
  function init() {
    if (NATIVE) document.documentElement.classList.add('is-native');
    applyTheme();
    pasangRoda();
    setKal(hariIni());
    judulHeader();
    S.F = defaultForm();
    renderList(); renderTema(); renderInstall();
    if (NATIVE) Alarm.setTema(S.at).catch(() => { /* abaikan */ });
    tampilSambut();
    setSync(Api.enabled() ? 'sync' : 'local', Api.enabled() ? '' : 'Isi Sambungan server di Pengaturan');
    refresh();
    if (window.Capacitor) {
      // di dalam aplikasi Android: berkas sudah ada di APK, service worker tidak dipakai
      if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => { /* abaikan */ });
    } else if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* PWA opsional */ });
    }
    window.__rmBoot = true;
  }
  init();
  window.RM = { widgetQuran: (l) => { if (NATIVE && l) Alarm.setTerakhirQuran({ nama: String(l.n || ''), ayat: Number(l.a) || 1, arab: String(l.r || ''), surat: Number(l.s) || 1 }).catch(() => { /* abaikan */ }); },  go, toast, bukaForm, pilihTgl: (d) => { S.sd = d; renderList(); } };
  try { window.RM.widgetQuran(JSON.parse(localStorage.getItem("rm_quran_last"))); } catch (e) { /* abaikan */ }
  sinkronSholat();
  window.addEventListener('online', () => sinkronSholat());
})();
