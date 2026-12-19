/* Baca Al-Qur'an: daftar surat, juz, pencarian, penanda, terakhir dibaca, zoom dan ukuran huruf.
   Data: teks Arab Utsmani + terjemahan Kemenag RI (data/quran.json, offline). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* penuh */ } };
  const RM = () => window.RM || {};
  const AR_MIN = 22, AR_MAX = 64, TR_MIN = 12, TR_MAX = 24;

  let DATA = null, LAT = null, memuat = null;
  const Q = {
    tab: 'surat', cari: '',
    set: Object.assign({ ar: 34, tr: 15, tampil: true, tj: true, lt: true }, load('rm_quran_set', {})),
    last: load('rm_quran_last', null),
    tanda: load('rm_quran_tanda', []),
    cur: 0, pengamat: null
  };
  const simpanSet = () => save('rm_quran_set', Q.set);
  const kunci = (s, a) => s + ':' + a;
  const adaTanda = (s, a) => Q.tanda.some((t) => t.s === s && t.a === a);
  const klem = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function muat() {
    if (DATA) return Promise.resolve(DATA);
    if (!memuat) {
      memuat = fetch('data/quran.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((j) => { DATA = j; return fetch('data/latin.json').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((l) => { LAT = l; return j; }); }).catch((e) => { memuat = null; throw e; });
    }
    return memuat;
  }
  const surat = (n) => DATA.s[n - 1];
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '');

  // ---------- daftar ----------
  async function renderDaftar() {
    const box = $('#qIsi'); if (!box) return;
    $$tabs();
    try { await muat(); } catch (e) { box.innerHTML = '<div class="empty"><b>Data Al-Qur\'an tidak termuat</b>Coba tutup lalu buka lagi aplikasinya.</div>'; return; }
    let h = '';
    if (Q.tab === 'surat') {
      const q = Q.cari.trim();
      if (!q && Q.last && surat(Q.last.s)) {
        h += `<button type="button" class="q-last" data-q="buka" data-s="${Q.last.s}" data-a="${Q.last.a}"><small>Lanjutkan membaca</small><b>${esc(surat(Q.last.s)[2])} · ayat ${Q.last.a}</b></button>`;
      }
      const nq = norm(q);
      let list = DATA.s;
      if (q) list = DATA.s.filter((s) => String(s[0]) === q || norm(s[2]).includes(nq) || norm(s[3]).includes(nq) || (s[1] || '').includes(q.trim()));
      h += list.map((s) => `<button type="button" class="q-row" data-q="buka" data-s="${s[0]}" data-a="1"><span class="q-no">${s[0]}</span><span class="q-nm"><b>${esc(s[2])}</b><small>${esc(s[3])} · ${s[4] === 'M' ? 'Makkiyah' : 'Madaniyah'} · ${s[5].length} ayat</small></span><span class="q-ar" lang="ar">${esc(s[1])}</span></button>`).join('');
      if (q && q.length >= 3) h += hasilAyat(q);
      if (q && !list.length && !h.includes('q-hit')) h = '<div class="empty"><b>Tidak ditemukan</b>Coba nama surat, nomor, atau kata dalam terjemahan.</div>';
    } else if (Q.tab === 'juz') {
      h = DATA.j.map((j, i) => `<button type="button" class="q-row" data-q="buka" data-s="${j[0]}" data-a="${j[1]}"><span class="q-no">${i + 1}</span><span class="q-nm"><b>Juz ${i + 1}</b><small>Mulai ${esc(surat(j[0])[2])} ayat ${j[1]}</small></span><span class="q-ar" lang="ar">${esc(surat(j[0])[1])}</span></button>`).join('');
    } else {
      h = Q.tanda.length ? Q.tanda.map((t) => { const s = surat(t.s); const v = s && s[5][t.a - 1]; if (!v) return ''; return `<div class="q-mark"><button type="button" class="q-row" data-q="buka" data-s="${t.s}" data-a="${t.a}"><span class="q-no">${t.a}</span><span class="q-nm"><b>${esc(s[2])} · ayat ${t.a}</b><small>${esc(v[1].slice(0, 90))}${v[1].length > 90 ? '…' : ''}</small></span></button><button type="button" class="q-del" data-q="hapus" data-s="${t.s}" data-a="${t.a}" aria-label="Hapus penanda">&times;</button></div>`; }).join('')
        : '<div class="empty"><b>Belum ada penanda</b>Ketuk ikon penanda di samping nomor ayat saat membaca.</div>';
    }
    box.innerHTML = h;
  }
  function $$tabs() { document.querySelectorAll('#scr-quran [data-q=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === Q.tab))); const c = $('#qCari'); if (c) c.hidden = Q.tab !== 'surat'; }
  function hasilAyat(q) {
    const k = q.toLowerCase(), out = [];
    for (const s of DATA.s) { for (let i = 0; i < s[5].length && out.length < 25; i++) { if (s[5][i][1].toLowerCase().includes(k)) out.push([s, i]); } if (out.length >= 25) break; }
    if (!out.length) return '';
    return '<div class="q-sep">Dalam terjemahan</div>' + out.map(([s, i]) => { const t = s[5][i][1]; const p = t.toLowerCase().indexOf(k); const a = Math.max(0, p - 30), cut = t.slice(a, a + 110);
      return `<button type="button" class="q-row q-hit" data-q="buka" data-s="${s[0]}" data-a="${i + 1}"><span class="q-no">${i + 1}</span><span class="q-nm"><b>${esc(s[2])} · ayat ${i + 1}</b><small>${a ? '…' : ''}${esc(cut)}…</small></span></button>`; }).join('');
  }

  // ---------- baca ----------
  const TJ = [null,
    ['Mad 2 harakat', 'mad asli, tanda mad biasa'], ['Mad 4–5 harakat', 'mad wajib muttasil / jaiz munfasil'], ['Mad 6 harakat', 'mad lazim'],
    ['Ghunnah', 'dengung pada nun/mim bertasydid'], ['Ikhfa', 'dibaca samar'], ['Idgham', 'dilebur ke huruf berikutnya'],
    ['Iqlab', 'nun/tanwin dibaca mim'], ['Qalqalah', 'dipantulkan']];
  function arab(v) {
    const t = v[0], sp = v[2];
    if (!Q.set.tj || !sp || !sp.length) return esc(t);
    const cp = Array.from(t); let h = '', x = 0;
    for (let i = 0; i < sp.length; i += 3) {
      if (sp[i] > x) h += esc(cp.slice(x, sp[i]).join(''));
      h += `<span class="tj t${sp[i + 2]}">${esc(cp.slice(sp[i], sp[i + 1]).join(''))}</span>`; x = sp[i + 1];
    }
    return h + esc(cp.slice(x).join(''));
  }
  function legendaHtml() {
    return '<p class="muted small"><b>Latin (bantu baca):</b> dibuat otomatis oleh aplikasi sebagai alat bantu pemula, bukan teks resmi Kemenag, sehingga bisa ada salah kecil. <b>ā ī ū ō</b> = dibaca panjang; huruf ص ط ق ditulis <b>sho, to, qo</b> (juga ض ظ: <b>dho, zho</b>); <b>&#39;</b> = ain/hamzah; <b>-</b> = pemisah al-/ar-; <b>sy</b>=ش, <b>ts</b>=ث, <b>dz</b>=ذ, <b>kh</b>=خ, <b>gh</b>=غ. Ikuti guru untuk bacaan yang tepat.</p>'
      + TJ.slice(1).map((t, i) => `<div class="lg"><span class="lg-s t${i + 1}">&#9679;</span><span><b>${t[0]}</b> <small>${t[1]}</small></span></div>`).join('')
      + '<p class="muted small">Penandaan otomatis (data Quranpedia, CC BY 4.0). Izhar serta tafkhim/tarqiq tidak diwarnai. Belajarlah bersama guru untuk memastikan bacaan.</p>';
  }
  function ayatHtml(sn) {
    const s = surat(sn);
    let h = `<div class="q-head"><span class="q-ar q-big" lang="ar">${esc(s[1])}</span><b>${esc(s[2])}</b><small>${esc(s[3])} · ${s[4] === 'M' ? 'Makkiyah' : 'Madaniyah'} · ${s[5].length} ayat</small></div>`;
    if (sn !== 1 && sn !== 9) h += '<p class="ay-ar q-bism" dir="rtl" lang="ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>';
    h += s[5].map((v, i) => { const a = i + 1;
      return `<article class="ay" id="ay-${a}" data-a="${a}"><div class="ay-top"><span class="ay-no">${a}</span><button type="button" class="ay-mk" data-q="tanda" data-a="${a}" aria-pressed="${adaTanda(sn, a)}" aria-label="Penanda ayat ${a}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v18l-5-4-5 4z"/></svg></button></div><p class="ay-ar" dir="rtl" lang="ar">${arab(v)}</p>${LAT && LAT[sn - 1] && LAT[sn - 1][i] ? `<p class="ay-lt">${esc(LAT[sn - 1][i])}</p>` : ''}<p class="ay-tr">${esc(v[1])}</p></article>`; }).join('');
    const nav = (sn > 1 ? `<button type="button" class="btn-sec" data-q="buka" data-s="${sn - 1}" data-a="1">&#8249; ${esc(surat(sn - 1)[2])}</button>` : '<span></span>') + (sn < 114 ? `<button type="button" class="btn-sec" data-q="buka" data-s="${sn + 1}" data-a="1">${esc(surat(sn + 1)[2])} &#8250;</button>` : '<span></span>');
    return h + `<div class="q-nav">${nav}</div>`;
  }
  function terapkanUkuran() {
    const r = $('#scr-baca'); if (!r) return;
    r.style.setProperty('--q-ar', Q.set.ar + 'px'); r.style.setProperty('--q-tr', Q.set.tr + 'px');
    r.classList.toggle('no-tr', !Q.set.tampil); r.classList.toggle('no-lt', !Q.set.lt);
    const lt = $('#qLt'); if (lt) lt.setAttribute('aria-pressed', String(Q.set.lt));
    const t = $('#qTr'); if (t) t.setAttribute('aria-pressed', String(Q.set.tampil));
    const tj = $('#qTj'); if (tj) tj.setAttribute('aria-pressed', String(Q.set.tj));
    const l = $('#qUkuran'); if (l) l.textContent = Q.set.ar + ' px';
  }
  async function bukaBaca(sn, a) {
    try { await muat(); } catch (e) { RM().toast && RM().toast('Data Al-Qur\'an tidak termuat.', true); return; }
    sn = klem(sn | 0, 1, 114); a = klem(a | 0 || 1, 1, surat(sn)[5].length);
    Q.cur = sn; Q.last = { s: sn, a, n: surat(sn)[2], r: surat(sn)[1] }; save('rm_quran_last', Q.last); kartu(); RM().widgetQuran && RM().widgetQuran(Q.last);
    $('#bacaIsi').innerHTML = ayatHtml(sn);
    $('#bacaJudul').textContent = surat(sn)[2];
    terapkanUkuran();
    RM().go && RM().go('baca');
    const sc = $('#scr-baca'); sc.scrollTop = 0;
    if (a > 1) setTimeout(() => { const el = $('#ay-' + a); if (el) sc.scrollTop = Math.max(0, el.offsetTop - 70); }, 60);
    pasangPantau();
  }
  function pasangPantau() {
    const sc = $('#scr-baca'); let tm = 0;
    sc.onscroll = () => { clearTimeout(tm); tm = setTimeout(() => {
      if (!Q.cur) return; const top = sc.scrollTop + 90; let pil = 1;
      const els = sc.querySelectorAll('.ay');
      for (let i = 0; i < els.length; i++) { if (els[i].offsetTop + els[i].offsetHeight > top) { pil = i + 1; break; } pil = i + 1; }
      if (!Q.last || Q.last.s !== Q.cur || Q.last.a !== pil) { Q.last = { s: Q.cur, a: pil, n: surat(Q.cur)[2], r: surat(Q.cur)[1] }; save('rm_quran_last', Q.last); kartu(); RM().widgetQuran && RM().widgetQuran(Q.last); }
    }, 350); };
  }
  function ubahTanda(a) {
    const i = Q.tanda.findIndex((t) => t.s === Q.cur && t.a === a);
    if (i >= 0) Q.tanda.splice(i, 1); else Q.tanda.unshift({ s: Q.cur, a });
    save('rm_quran_tanda', Q.tanda);
    const b = document.querySelector(`#ay-${a} .ay-mk`); if (b) b.setAttribute('aria-pressed', String(adaTanda(Q.cur, a)));
  }
  function ubahArab(d) { Q.set.ar = klem(Math.round(Q.set.ar + d), AR_MIN, AR_MAX); Q.set.tr = klem(Math.round(Q.set.tr + d / 2.2), TR_MIN, TR_MAX); simpanSet(); terapkanUkuran(); }

  // ---------- kartu di beranda ----------
  const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5c3-1.5 6-1.5 8 0 2-1.5 5-1.5 8 0v14c-3-1.5-6-1.5-8 0-2-1.5-5-1.5-8 0z"/><path d="M12 5v14"/></svg>';
  function kartu() {
    const el = $('#qCard'); if (!el) return;
    const l = Q.last;
    if (l && l.n) el.innerHTML = `<span class="qh-ic">${IKON}</span><span class="qh-tx"><small>Terakhir dibaca</small><b>${esc(l.n)} · ayat ${l.a}</b></span><span class="qh-ar" lang="ar">${esc(l.r || '')}</span>`;
    else el.innerHTML = `<span class="qh-ic">${IKON}</span><span class="qh-tx"><small>Al-Qur'an</small><b>Mulai membaca</b></span>`;
  }

  // ---------- cubit dua jari untuk zoom ----------
  (function pinch() {
    let d0 = 0, ar0 = 0, tr0 = 0, aktif = false;
    const jarak = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    document.addEventListener('touchstart', (e) => { if (e.touches.length === 2 && e.target.closest && e.target.closest('#scr-baca')) { aktif = true; d0 = jarak(e.touches); ar0 = Q.set.ar; tr0 = Q.set.tr; } }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (!aktif || e.touches.length !== 2) return;
      const k = jarak(e.touches) / (d0 || 1);
      Q.set.ar = klem(Math.round(ar0 * k), AR_MIN, AR_MAX); Q.set.tr = klem(Math.round(tr0 * k), TR_MIN, TR_MAX);
      terapkanUkuran(); e.preventDefault();
    }, { passive: false });
    document.addEventListener('touchend', (e) => { if (aktif && e.touches.length < 2) { aktif = false; simpanSet(); } }, { passive: true });
  }());

  // ---------- aksi klik ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-q]'); if (!el) return;
    const q = el.dataset.q;
    if (q === 'buka') bukaBaca(+el.dataset.s, +el.dataset.a);
    else if (q === 'lanjut') { if (Q.last && Q.last.s) bukaBaca(Q.last.s, Q.last.a); else RM().go && RM().go('quran'); }
    else if (q === 'tab') { Q.tab = el.dataset.v; renderDaftar(); }
    else if (q === 'tanda') ubahTanda(+el.dataset.a);
    else if (q === 'hapus') { Q.tanda = Q.tanda.filter((t) => !(t.s === +el.dataset.s && t.a === +el.dataset.a)); save('rm_quran_tanda', Q.tanda); renderDaftar(); }
    else if (q === 'besar') ubahArab(2);
    else if (q === 'kecil') ubahArab(-2);
    else if (q === 'tajwid') { Q.set.tj = !Q.set.tj; simpanSet(); const top = $('#scr-baca').scrollTop; $('#bacaIsi').innerHTML = ayatHtml(Q.cur); terapkanUkuran(); $('#scr-baca').scrollTop = top; }
    else if (q === 'legenda') { const p = $('#qLegenda'); p.hidden = !p.hidden; if (!p.hidden) p.innerHTML = legendaHtml(); }
    else if (q === 'latin') { Q.set.lt = !Q.set.lt; simpanSet(); terapkanUkuran(); }
    else if (q === 'terjemah') { Q.set.tampil = !Q.set.tampil; simpanSet(); terapkanUkuran(); }
    else if (q === 'ingat') { RM().bukaForm && RM().bukaForm(null, null, 'Baca Al-Qur\'an'); }
  });
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'qCariIn') { Q.cari = e.target.value; renderDaftar(); } });

  kartu();
  window.Quran = { tampilDaftar: renderDaftar, terapkanUkuran, bukaBaca, kartu };
}());
