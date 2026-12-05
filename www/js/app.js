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
    { n: 'Samudra', a: '#0F766E', b: '#2563EB', c: '#7C3AED', d: '#5EEAD4' },
    { n: 'Senja',   a: '#C2410C', b: '#BE185D', c: '#6D28D9', d: '#FDBA74' },
    { n: 'Hutan',   a: '#166534', b: '#0F766E', c: '#1D4ED8', d: '#86EFAC' },
    { n: 'Malam',   a: '#1E3A8A', b: '#4338CA', c: '#9D174D', d: '#A5B4FC' },
    { n: 'Fajar',   a: '#B45309', b: '#BE123C', c: '#7E22CE', d: '#FCD34D' }
  ];
  const ORDER = ['hari', 'form', 'kal', 'set', 'tg', 'tema'];
  const GRUP_SET = ['set', 'tg', 'tema'];
  const POS_NAV = { hari: '16.667%', form: '50%', kal: '83.333%' };
  const TITLES = { hari: 'Hari ini', kal: 'Kalender', set: 'Pengaturan', form: 'Pengingat baru', tg: 'Notifikasi', tema: 'Tampilan' };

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
    set: Object.assign({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', preset: 0, wTitle: CONFIG.APP_NAME, wMsg: 'Jangan lewatkan hal penting. Kami kabari lewat Telegram.' }, load('rm_set', {})),
    setDirty: !!load('rm_setdirty', false),
    tg: load('rm_tg', { token: false, bot: '', chat: false }),
    screen: 'hari', from: 'hari', tab: 'hari', fk: 'Semua', editId: null, cal: null,
    F: null, installEvt: null
  };
  S.set.preset = Number(S.set.preset) || 0;

  // ============================================
  // TEMA (mode terang/gelap + gradasi)
  // ============================================
  function temaVars() {
    const p = PRESET[S.set.preset] || PRESET[0];
    const dark = S.set.theme === 'dark';
    const grad = `linear-gradient(135deg,${p.a},${p.b} 55%,${p.c})`;
    const v = { '--g1': p.a, '--g2': p.b, '--g3': p.c, '--grad': grad };
    if (dark) Object.assign(v, {
      '--bgGrad': `linear-gradient(160deg,${p.a}55,transparent 55%,${p.c}55),#0E1526`, '--card': '#172033', '--ink': '#EAF0F6', '--sub': '#A9B7C6',
      '--line': '#26324A', '--bd': '#3A4963', '--mute': '#7E8DA6', '--done': '#8493A8', '--acc': p.d, '--pill': p.a + '66', '--chat': '#121C30', '--reply': p.a + '77', '--danger': '#F87171'
    });
    else Object.assign(v, {
      '--bgGrad': `linear-gradient(160deg,${p.a}1F,transparent 55%,${p.c}26),#F5F3EE`, '--card': '#fff', '--ink': '#14262B', '--sub': '#4A5B5F',
      '--line': '#E4E0D6', '--bd': '#BFC9C5', '--mute': '#8A9A96', '--done': '#6B7A7D', '--acc': p.a, '--pill': p.a + '1F', '--chat': '#E3ECEE', '--reply': p.a + '2E', '--danger': '#B42318'
    });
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
      S.tg = r.data.tg || S.tg; save('rm_tg', S.tg);
      adoptSet(r.data.pengaturan);
      renderList(); renderTg(); renderTema();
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
    const h = hariIni(); const out = [];
    S.tugas.forEach((t) => {
      if (terjadiPada(t, h)) out.push({ t, key: h, late: false });
      else if (t.ulang === 'Tidak' && t.tanggal < h && t.doneKey !== t.tanggal) out.push({ t, key: t.tanggal, late: true });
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
    const meta = esc(t.kategori) + ' · ' + (t.ulang === 'Tidak' ? 'Sekali' : esc(t.ulang)) + (tab !== 'hari' ? ' · ' + esc(labelTgl(key)) : '');
    const rem = t.remind.length ? t.remind.join(', ') : 'tanpa pengingat';
    const tags = [
      late ? `<span class="tag warn">Terlambat · ${esc(labelTgl(key))}</span>` : '',
      t.zoom ? '<span class="tag">Link Zoom tersimpan</span>' : '',
      NATIVE && S.alarm[t.id] !== undefined ? '<span class="tag">Alarm HP</span>' : '',
      t.butuhFoto ? `<span class="tag">${t.fotoUrl ? 'Foto tersimpan' : 'Perlu foto'}</span>` : ''
    ].join('');
    return `<div class="card${late ? ' late' : ''}" data-card="${esc(t.id)}" style="--i:${Math.min(idx, 8)}">
      <button type="button" class="chk" data-act="toggle" data-id="${esc(t.id)}" data-key="${key}" aria-pressed="${done}" aria-label="${done ? 'Batalkan selesai' : 'Tandai selesai'}: ${esc(t.judul)}"><span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></button>
      <button type="button" class="card-body" data-act="edit" data-id="${esc(t.id)}" aria-label="Ubah: ${esc(t.judul)}">
        <span class="card-top"><span class="card-title${done ? ' is-done' : ''}">${esc(t.judul)}</span><span class="card-time">${esc(t.jam)}</span></span>
        <span class="card-meta">${meta}</span>
        <span class="card-meta">Ingatkan: ${esc(rem)}</span>
        ${tags ? `<span class="tags">${tags}</span>` : ''}
      </button></div>`;
  }

  function chipsHtml(daftar, aktif, act) {
    return daftar.map((l) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(l)}" aria-pressed="${Array.isArray(aktif) ? aktif.includes(l) : aktif === l}">${esc(l)}</button>`).join('');
  }

  function renderList() {
    // progres hari ini (semua kategori)
    const hh = itemsHari(); const sel = hh.filter((i) => i.t.doneKey === i.key).length;
    $('#heroTxt').textContent = `${sel} dari ${hh.length} selesai`;
    $('#heroBar').style.width = (hh.length ? Math.round(sel * 100 / hh.length) : 0) + '%';
    // tab
    $$('.seg button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === S.tab)));
    $('#filterKat').innerHTML = chipsHtml(['Semua', ...KAT], S.fk, 'fk');

    let items = S.tab === 'hari' ? hh : S.tab === 'mendatang' ? itemsMendatang() : itemsSemua();
    if (S.fk !== 'Semua') items = items.filter((i) => i.t.kategori === S.fk);
    if (!items.length) {
      const msg = {
        hari: ['Tidak ada tugas hari ini', 'Tekan Tambah untuk membuat pengingat baru.'],
        mendatang: ['Belum ada jadwal mendatang', 'Pengingat yang dijadwalkan nanti akan muncul di sini.'],
        semua: ['Belum ada pengingat', 'Mulai dengan menekan Tambah di menu bawah.']
      }[S.tab];
      $('#list').innerHTML = `<div class="empty"><b>${msg[0]}</b>${msg[1]}</div>`;
    } else {
      $('#list').innerHTML = items.map((i, n) => kartuHtml(i, S.tab, n)).join('');
    }
    $('#banner').hidden = Api.enabled();
    if (!Api.enabled()) $('#banner').innerHTML = '<b>Mode lokal.</b> Data hanya tersimpan di HP ini dan Telegram belum aktif. Buka menu garis tiga (kanan atas) → <b>Tampilan dan sambungan</b>, lalu isi <b>Sambungan server</b> untuk sinkron dan notifikasi.';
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
    if (baru && t.butuhFoto && !t.fotoUrl) bukaFoto(t, key);
  }

  // ---------- foto bukti ----------
  let fotoCtx = null;
  function bukaFoto(t, key) {
    fotoCtx = { id: t.id, key };
    $('#mfTask').textContent = t.judul;
    $('#modalFoto').hidden = false;
  }
  function tutupFoto() { $('#modalFoto').hidden = true; fotoCtx = null; $('#mfFile').value = ''; }

  async function kompres(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const maks = 1280; const sk = Math.min(1, maks / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72).split(',')[1];
    } finally { URL.revokeObjectURL(url); }
  }

  async function kirimFoto(file) {
    const ctx = fotoCtx; tutupFoto();
    if (!ctx || !file) return;
    if (!Api.enabled()) { toast('Foto butuh koneksi ke server (isi Sambungan server di menu Tema).', true); return; }
    toast('Mengunggah foto…');
    try {
      const b64 = await kompres(file);
      const r = await Api.post('uploadFoto', { id: ctx.id, key: ctx.key, mime: 'image/jpeg', base64: b64 });
      const t = cari(ctx.id); if (t) { t.fotoUrl = r.data.url; save('rm_tugas', S.tugas); renderList(); }
      toast('Foto bukti tersimpan.');
    } catch (e) { toast('Gagal unggah foto: ' + e.message, true); }
  }

  // ============================================
  // FORM TAMBAH / UBAH
  // ============================================
  function defaultForm() {
    let tgl = hariIni(); let jam = jamSekarang();
    let h = parseInt(jam.slice(0, 2), 10) + 1;
    if (h > 23) { tgl = addDays(tgl, 1); h = 7; }
    return { id: null, judul: '', kategori: 'Kerja', tanggal: tgl, jam: String(h).padStart(2, '0') + ':00', remind: ['10 menit', 'Tepat waktu'], ulang: 'Tidak', zoom: '', butuhFoto: false, alarm: 'Mati' };
  }

  function isiForm() {
    const F = S.F;
    $('#f-judul').value = F.judul; $('#f-tgl').value = F.tanggal; $('#f-jam').value = F.jam;
    $('#f-zoom').value = F.zoom; $('#f-foto').checked = !!F.butuhFoto;
    $('#f-kat').innerHTML = chipsHtml(KAT, F.kategori, 'fkat');
    $('#f-remind').innerHTML = chipsHtml(REMIND, F.remind, 'fremind');
    $('#f-alarm').innerHTML = chipsHtml(ALARM_LBL, F.alarm || 'Mati', 'falarm');
    $('#f-ulang').innerHTML = chipsHtml(ULANG, F.ulang, 'fulang');
    $('#btnHapus').hidden = !F.id; $('#btnHapus').textContent = 'Hapus pengingat';
    $('#formErr').hidden = true;
    $('#btnSimpan').textContent = F.id ? 'Simpan perubahan' : 'Simpan pengingat';
  }

  function bukaForm(id, tgl) {
    const t = id ? cari(id) : null;
    if (S.screen !== 'form') S.from = S.screen;
    S.editId = t ? t.id : null;
    S.F = t ? { id: t.id, judul: t.judul, kategori: t.kategori, tanggal: t.tanggal, jam: t.jam, remind: t.remind.slice(), ulang: t.ulang, zoom: t.zoom, butuhFoto: t.butuhFoto, alarm: labelAlarm(t.id) } : defaultForm();
    if (!t && tgl) { S.F.tanggal = tgl; if (tgl !== hariIni()) S.F.jam = '09:00'; }
    isiForm();
    const fl = $('#fotoLink'); if (fl) { fl.hidden = !(t && t.fotoUrl); if (t && t.fotoUrl) fl.href = t.fotoUrl; }
    go('form');
  }

  function simpanForm(e) {
    e.preventDefault();
    const F = S.F;
    F.judul = $('#f-judul').value.trim(); F.tanggal = $('#f-tgl').value; F.jam = $('#f-jam').value; F.zoom = $('#f-zoom').value.trim();
    F.butuhFoto = $('#f-foto').checked;
    const err = !F.judul ? 'Judul pengingat wajib diisi.' : !F.tanggal ? 'Tanggal mulai wajib diisi.' : !F.jam ? 'Jam mulai wajib diisi.' : '';
    if (err) { const el = $('#formErr'); el.textContent = err; el.hidden = false; (!F.judul ? $('#f-judul') : !F.tanggal ? $('#f-tgl') : $('#f-jam')).focus(); return; }

    const lama = F.id ? cari(F.id) : null;
    const t = {
      id: F.id || uid(), judul: F.judul, kategori: F.kategori, tanggal: F.tanggal, jam: F.jam, ulang: F.ulang,
      remind: F.remind.slice(), zoom: F.zoom, butuhFoto: F.butuhFoto,
      doneKey: lama ? lama.doneKey : '', fotoUrl: lama ? lama.fotoUrl : '',
      createdAt: lama ? lama.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    if (lama) Object.assign(lama, t); else S.tugas.push(t);
    save('rm_tugas', S.tugas);
    if (NATIVE) { const m = ALARM_OPT[F.alarm || 'Mati']; if (m === null || m === undefined) delete S.alarm[t.id]; else S.alarm[t.id] = m; save('rm_alarm', S.alarm); }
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
    if (S.alarm[id] !== undefined) { delete S.alarm[id]; save('rm_alarm', S.alarm); }
    antri({ op: 'delete', id });
    renderList(); go(S.from === 'kal' ? 'kal' : 'hari'); toast('Pengingat dihapus.');
  }

  // ============================================
  // TELEGRAM
  // ============================================
  function renderTg() {
    const { token, bot, chat } = S.tg;
    const dot = $('#tgDot'); dot.className = 'dot' + (token && chat ? ' on' : token ? ' half' : '');
    $('#tgState').textContent = token && chat ? 'Terhubung' + (bot ? ' ke @' + bot : '') : token ? 'Token tersimpan, belum ada chat' : 'Belum terhubung';
    $('#waDot').className = 'dot' + (S.tg.wa ? ' on' : '');
    $('#waState').textContent = S.tg.wa ? 'WhatsApp terhubung ' + (S.tg.waTel || '') : 'WhatsApp belum terhubung';
    $('#tgHint').textContent = token && chat
      ? 'Pengingat dikirim ke Telegram kamu. Tombol Selesai dan Tunda di pesan akan memperbarui aplikasi.'
      : token ? 'Buka bot' + (bot ? ' @' + bot : '') + ' di Telegram, kirim /start, lalu tekan Cek koneksi.'
        : 'Hubungkan bot Telegram agar pengingat masuk ke HP walau aplikasi ditutup.';
  }

  async function aksiTg(nama, btn) {
    if (!Api.enabled()) { toast('Isi Sambungan server di Pengaturan dulu.', true); return; }
    const body = {};
    if (nama === 'tgToken') {
      const tk = $('#tg-token').value.trim();
      if (!tk) { toast('Tempel token bot dulu.', true); $('#tg-token').focus(); return; }
      body.token = tk;
    }
    if (nama === 'waSimpan') {
      const n = $('#wa-tel').value.trim(), k = $('#wa-key').value.trim();
      if (!n || !k) { toast('Isi nomor dan kunci API dulu.', true); return; }
      body.nomor = n; body.kunciWa = k;
    }
    btn.disabled = true;
    try {
      const r = await Api.post(nama, body);
      if (r.data && r.data.tg) { S.tg = r.data.tg; save('rm_tg', S.tg); renderTg(); }
      if (nama === 'tgToken') $('#tg-token').value = '';
      if (nama === 'waSimpan' && r.success !== false) { $('#wa-tel').value = ''; $('#wa-key').value = ''; }
      toast(r.message || 'Berhasil.');
    } catch (e) { toast(e.message, true); }
    finally { btn.disabled = false; }
  }

  // ============================================
  // TEMA & LAYAR SAMBUT
  // ============================================
  function renderTema() {
    const dark = S.set.theme === 'dark';
    $('#t-mode').innerHTML = `<button type="button" class="chip" data-act="mode" data-v="light" aria-pressed="${!dark}">Terang</button><button type="button" class="chip" data-act="mode" data-v="dark" aria-pressed="${dark}">Gelap</button>`;
    $('#t-preset').innerHTML = PRESET.map((p, i) =>
      `<button type="button" class="preset" data-act="preset" data-v="${i}" aria-pressed="${S.set.preset === i}"><span style="background:linear-gradient(135deg,${p.a},${p.b} 55%,${p.c})"></span>${p.n}${S.set.preset === i ? ' · Dipakai' : ''}</button>`).join('');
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
  // Alarm berbunyi di volume ALARM, tampil di layar kunci, tahan restart.
  // Pengaturan alarm per acara disimpan lokal di HP ini (tidak ke server).
  // ============================================
  const NATIVE = !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform());
  const Alarm = NATIVE ? Capacitor.registerPlugin('RemaindAlarm') : null;
  const ALARM_OPT = { 'Mati': null, 'Tepat waktu': 0, '10 menit': 10, '30 menit': 30, '1 jam': 60 };
  const ALARM_LBL = Object.keys(ALARM_OPT);
  S.alarm = load('rm_alarm', {});
  const labelAlarm = (id) => { const m = S.alarm[id]; const k = ALARM_LBL.find((l) => ALARM_OPT[l] === m && m !== undefined); return m === undefined || m === null ? 'Mati' : (k || 'Mati'); };

  function hitungAlarm() {
    const out = [], now = Date.now(), hari = hariIni();
    S.tugas.forEach((t) => {
      const m = S.alarm[t.id]; if (m === undefined || m === null) return;
      for (let i = 0; i <= 30; i++) {
        const d = addDays(hari, i); if (!terjadiPada(t, d) || t.doneKey === d) continue;
        const at = Date.parse(d + 'T' + t.jam + ':00+07:00') - m * 60000;
        if (at > now + 3000) out.push({ id: t.id + '|' + d, at, judul: t.judul, isi: t.jam + ' · ' + t.kategori + (m ? ' (' + m + ' menit lagi)' : '') });
      }
    });
    return out.sort((a, b) => a.at - b.at).slice(0, 150);
  }
  const NADA = [['bawaan', 'Bawaan HP'], ['marimba', 'Marimba'], ['lonceng', 'Lonceng'], ['kristal', 'Kristal'], ['sonar', 'Sonar'], ['pagi', 'Pagi'], ['digital', 'Digital']];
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
        if (S.screen === 'tg') renderAlarmStatus();
      }).catch((e) => { toast('Alarm gagal dijadwalkan: ' + ((e && e.message) || 'izin ditolak'), true); });
    }, 600);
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
          'Belum ada alarm terjadwal. Pilih Alarm di HP ini pada form acara.']
      ].map((x) => `<li class="${x[0] ? 'ok' : ''}">${x[0] ? x[1] : x[2]}</li>`).join('');
    } catch (e) { /* abaikan */ }
  }
  async function aksiAlarm(nama, el) {
    if (!NATIVE) return;
    try {
      if (nama === 'alarmUji') { await Alarm.mintaIzin(); await Alarm.uji(); toast('Alarm berbunyi 5 detik lagi. Kunci layar untuk uji.'); }
      else if (nama === 'alarmIzin') await Alarm.mintaIzin();
      else await Alarm.bukaPengaturan({ jenis: el.dataset.v });
    } catch (e) { toast(e.message || 'Gagal.', true); }
    setTimeout(renderAlarmStatus, 1500);
  }

  // ============================================
  // KALENDER (gaya iPhone: titik kecil pada tanggal yang punya acara)
  // ============================================
  const WD = [['S', 'Senin'], ['S', 'Selasa'], ['R', 'Rabu'], ['K', 'Kamis'], ['J', 'Jumat'], ['S', 'Sabtu'], ['M', 'Minggu']];
  const bulanAwal = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const acaraPada = (tgl) => S.tugas.filter((t) => terjadiPada(t, tgl)).sort((a, b) => (a.jam < b.jam ? -1 : 1));
  function setKal(tgl) { S.cal = { y: +tgl.slice(0, 4), m: +tgl.slice(5, 7) - 1, sel: tgl }; }

  function renderKalList() {
    const sel = S.cal.sel, list = acaraPada(sel), selesai = list.filter((t) => t.doneKey === sel).length;
    $('#kalHead').innerHTML = `<div><div class="kal-date">${esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><div class="kal-count">${list.length ? `${selesai} dari ${list.length} selesai` : 'Tidak ada acara'}</div></div><button type="button" class="kal-add" data-act="kalAdd">+ Tambah</button>`;
    $('#kalList').innerHTML = list.length
      ? list.map((t, i) => kartuHtml({ t, key: sel, late: false }, 'hari', i)).join('')
      : '<div class="empty"><b>Tidak ada acara</b>Tekan Tambah untuk membuat acara di tanggal ini.</div>';
  }

  function renderKal(dir) {
    const box = $('#kalBox'); if (!box || !S.cal) return;
    const { y, m, sel } = S.cal, first = bulanAwal(y, m), hari = hariIni();
    const start = addDays(first, -((hariMinggu(first) + 6) % 7));           // pekan dimulai Senin
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i), ev = acaraPada(d), has = ev.length > 0, all = has && ev.every((t) => t.doneKey === d);
      const cls = ['day', d.slice(0, 7) !== first.slice(0, 7) ? 'out' : '', d === hari ? 'today' : '', d === sel ? 'sel' : '', has ? 'has' : '', all ? 'alldone' : ''].filter(Boolean).join(' ');
      const lbl = fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (has ? `, ${ev.length} acara` : ', tidak ada acara');
      cells += `<button type="button" class="${cls}" data-act="day" data-v="${d}" aria-label="${esc(lbl)}" aria-pressed="${d === sel}"><span class="n">${+d.slice(8)}</span><i class="dot"></i></button>`;
    }
    box.innerHTML = `<div class="cal-top"><h2 class="cal-month">${esc(fmt(first, { month: 'long', year: 'numeric' }))}</h2>
      <div class="cal-btns"><button type="button" class="cal-now" data-act="calNow">Hari ini</button>
      <button type="button" class="cal-btn" data-act="calPrev" aria-label="Bulan sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="cal-btn" data-act="calNext" aria-label="Bulan berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
      <div class="cal-wd">${WD.map((w) => `<span title="${w[1]}">${w[0]}</span>`).join('')}</div>
      <div class="cal-grid${dir ? ' sl-' + dir : ''}">${cells}</div>`;
    renderKalList();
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
    S.screen = v;
    const mb = $('#btnMenu'); if (mb) mb.setAttribute('aria-expanded', String(GRUP_SET.includes(v)));
    if (!GRUP_SET.includes(v)) S.balik = v;
    $$('.nav button').forEach((b) => { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const nav = $('.nav'); nav.dataset.v = v; if (POS_NAV[v]) nav.style.setProperty('--p', POS_NAV[v]);
    judulHeader();
    if (v === 'kal') renderKal();
    if (v === 'tg') { renderTg(); renderAlarmStatus(); }
    if (v === 'tema') { renderTema(); renderInstall(); }
  }
  function judulHeader() {
    const judul = S.screen === 'form' ? (S.editId ? 'Ubah pengingat' : 'Pengingat baru') : TITLES[S.screen];
    const sub = S.screen === 'hari' ? fmt(hariIni(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : S.screen === 'kal' ? 'Titik kecil = ada acara'
        : S.screen === 'set' ? 'Atur aplikasi'
        : S.screen === 'form' ? 'Atur waktu dan pengingat bertahap'
          : S.screen === 'tg' ? 'Notifikasi ke HP' : 'Mode dan warna gradasi';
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
    const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('show');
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
      case 'alarmUji': case 'alarmIzin': case 'alarmPeng': aksiAlarm(a, el); break;
      case 'nada': pilihNada(v); break;
      case 'nadaStop': if (NATIVE) Alarm.hentikanContoh().catch(() => { /* abaikan */ }); break;
      case 'falarm': S.F.alarm = v; $('#f-alarm').innerHTML = chipsHtml(ALARM_LBL, v, 'falarm'); break;
      case 'day': pilihHari(v); break;
      case 'calPrev': geserBulan(-1); break;
      case 'calNext': geserBulan(1); break;
      case 'calNow': setKal(hariIni()); renderKal(); break;
      case 'kalAdd': bukaForm(null, S.cal.sel); break;
      case 'fotoPilih': $('#mfFile').click(); break;
      case 'fotoLewati': tutupFoto(); break;
      case 'tgToken': case 'tgHubungkan': case 'tgTes': case 'tgPutus': case 'waSimpan': case 'waTes': case 'waPutus': aksiTg(a, el); break;
      case 'tgDemo': { const r = $('#tgReply'); r.hidden = true; void r.offsetWidth; r.textContent = el.dataset.v; r.hidden = false; break; }
    }
  });

  $('#formTugas').addEventListener('submit', simpanForm);
  $('#mfFile').addEventListener('change', (e) => kirimFoto(e.target.files[0]));
  $('#w-title').addEventListener('input', (e) => { S.set.wTitle = e.target.value; simpanSet(); });
  $('#w-msg').addEventListener('input', (e) => { S.set.wMsg = e.target.value; simpanSet(); });
  $('#modalFoto').addEventListener('click', (e) => { if (e.target.id === 'modalFoto') tutupFoto(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { tutupFoto(); tutupSambut(); } });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; renderInstall(); });
  window.addEventListener('appinstalled', () => { S.installEvt = null; renderInstall(); toast('Aplikasi terpasang.'); });
  window.addEventListener('online', () => { flush(); refresh(); });
  window.addEventListener('offline', () => setSync('off'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { renderList(); judulHeader(); refresh(); } });
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60000);

  // ============================================
  // INIT — tampil instan dari localStorage, lalu segarkan dari server
  // ============================================
  function init() {
    if (NATIVE) document.documentElement.classList.add('is-native');
    applyTheme();
    setKal(hariIni());
    judulHeader();
    S.F = defaultForm();
    renderList(); renderTg(); renderTema(); renderInstall();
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
})();
