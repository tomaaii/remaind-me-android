/**
 * API — komunikasi ke Google Apps Script (fetch + JSON, tanpa google.script.run).
 * POST memakai Content-Type text/plain agar tidak memicu CORS preflight yang diblok GAS.
 */
const Api = (() => {
  const TIMEOUT = 25000;

  // Sambungan yang diisi lewat menu Tema > Sambungan server (disimpan di HP ini) menimpa config.js.
  // Dengan begitu API_KEY tidak perlu ditulis di berkas yang ikut diunggah ke GitHub.
  try {
    const c = JSON.parse(localStorage.getItem('rm_conn') || 'null');
    if (c && c.url) CONFIG.GAS_URL = c.url;
    if (c && c.key) CONFIG.API_KEY = c.key;
  } catch (e) { /* abaikan */ }

  const enabled = () =>
    /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(CONFIG.GAS_URL) &&
    !/XXXX/.test(CONFIG.GAS_URL) && !!CONFIG.API_KEY;

  async function kirim(url, opts) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const res = await fetch(url, { ...opts, signal: ctl.signal, redirect: 'follow' });
      const teks = await res.text();
      let j;
      try { j = JSON.parse(teks); } catch (e) { throw new Error('Respons server bukan JSON. Cek deployment GAS (Anyone) dan URL /exec.'); }
      if (!j.success) {
        const err = new Error(j.message || 'Permintaan gagal');
        err.code = j.code || '';
        throw err;
      }
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Server terlalu lama menjawab.');
      throw e;
    } finally { clearTimeout(t); }
  }

  const get = (action, params = {}) => {
    const q = new URLSearchParams({ action, key: CONFIG.API_KEY, ...params });
    return kirim(CONFIG.GAS_URL + '?' + q.toString(), { method: 'GET' });
  };

  const post = (action, body = {}) =>
    kirim(CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, key: CONFIG.API_KEY, ...body })
    });

  return { enabled, get, post };
})();
