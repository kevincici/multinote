/* MultiNote – Datenhaltung.
   PC-App: Daten liegen in daten/multinote.json (über den lokalen Server), zusätzlich als Kopie im Browser.
   Handy im WLAN: einmal mit dem PC gekoppelt, arbeitet es direkt mit denselben Daten. Ohne WLAN arbeitet es mit
   seiner Kopie weiter; sobald der PC wieder erreichbar ist, werden die Änderungen zusammengeführt. */

// Gekoppeltes Handy: Schlüssel bei jeder Anfrage an api/ mitschicken
const Geraet = {
  get token() { return localStorage.getItem('multinote-geraet') || ''; },
  set token(t) { if (t) localStorage.setItem('multinote-geraet', t); else localStorage.removeItem('multinote-geraet'); },
};
{
  const original = window.fetch.bind(window);
  window.fetch = (url, opt = {}) => {
    if (typeof url === 'string' && url.startsWith('api/') && Geraet.token) {
      opt = Object.assign({}, opt, { headers: Object.assign({}, opt.headers, { 'X-MultiNote-Geraet': Geraet.token }) });
    }
    return original(url, opt);
  };
}

const Speicher = (() => {
  const OFFLINE = 'multinote-offline';   // Handy hat ohne Verbindung etwas geändert
  let amPC = false, koppeln = false;
  const VORFUEHRUNG = new URLSearchParams(location.search).has('beispiel');
  const SCHLUESSEL = VORFUEHRUNG ? 'multinote-beispiel' : 'multinote-daten';
  const leer = () => ({ version: 1, stand: 0, listen: [], vorlagen: [], gelernt: {}, einstellungen: {} });
  let D = leer();
  let modus = 'lokal';           // 'server' oder 'lokal'
  let timer = null, laeuft = false, nochmal = false;
  const beobachter = [];

  const lokalLesen = () => { try { return JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch { return null; } };
  const lokalSchreiben = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(D)); } catch {} };

  function normal(d) {
    const n = Object.assign(leer(), d || {});
    for (const l of n.listen) { l.eintraege = l.eintraege || []; }
    return n;
  }

  async function holen(pfad, opt = {}, ms = 2500) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), ms);
    try { return await fetch(pfad, Object.assign({ signal: ac.signal, cache: 'no-store' }, opt)); } finally { clearTimeout(t); }
  }

  async function laden() {
    const lokal = lokalLesen();
    if (VORFUEHRUNG || location.hostname.endsWith('github.io')) { modus = 'lokal'; D = normal(lokal); return false; }   // Online-Fassung: nur auf dem Gerät
    try {
      const r = await holen('api/daten');
      if (r.status === 401) { koppeln = true; }
      else if (r.ok) {
        const a = await r.json();
        modus = 'server'; amPC = !!a.pc; koppeln = false;
        if (a.daten) {
          D = normal(a.daten);
          // Handy war offline und hat etwas geändert: zusammenführen (pro Liste gewinnt die neuere)
          if (!amPC && localStorage.getItem(OFFLINE) && lokal) { D = Object.assign(zusammen(D, normal(lokal)), { stand: D.stand }); localStorage.removeItem(OFFLINE); lokalSchreiben(); await hochladen(); melden('extern'); }
          else lokalSchreiben();
        }
        else { D = normal(lokal); await hochladen(); }     // erster Start: Browser-Daten übernehmen
        return true;
      }
    } catch {}
    modus = 'lokal';
    D = normal(lokal);
    return false;
  }

  // Zwei Stände zusammenführen: pro Liste gewinnt die zuletzt geänderte
  function zusammen(a, b) {
    const m = new Map();
    for (const l of a.listen) m.set(l.id, l);
    for (const l of b.listen) { const x = m.get(l.id); if (!x || (l.geaendert || 0) > (x.geaendert || 0)) m.set(l.id, l); }
    const v = new Map();
    for (const t of [...a.vorlagen, ...b.vorlagen]) v.set(t.id, t);
    return Object.assign({}, a, { listen: [...m.values()], vorlagen: [...v.values()], gelernt: Object.assign({}, a.gelernt, b.gelernt) });
  }

  async function hochladen() {
    if (modus !== 'server') return;
    if (laeuft) { nochmal = true; return; }
    laeuft = true;
    try {
      let r = await holen('api/daten', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basis: D.stand, daten: D }) }, 8000);
      if (r.status === 409) {
        // inzwischen geändert (z. B. im Lebensdashboard abgehakt): zusammenführen und nochmal
        const a = await r.json();
        const neu = normal(a.daten);
        D = Object.assign(zusammen(neu, D), { stand: neu.stand });
        melden('extern');
        r = await holen('api/daten', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ basis: D.stand, daten: D }) }, 8000);
      }
      if (r.ok) { const a = await r.json(); D.stand = a.stand; lokalSchreiben(); }
      else if (r.status === 401) { koppeln = true; melden('koppeln'); }
    } catch {
      if (Geraet.token) { modus = 'lokal'; localStorage.setItem(OFFLINE, '1'); melden('offline'); }
      // Server gerade nicht erreichbar: Daten sind im Browser gesichert, beim nächsten Speichern erneut
    } finally {
      laeuft = false;
      if (nochmal) { nochmal = false; hochladen(); }
    }
  }

  function speichern() {
    lokalSchreiben();
    if (modus === 'lokal' && Geraet.token) localStorage.setItem(OFFLINE, '1');
    clearTimeout(timer);
    timer = setTimeout(hochladen, 350);
  }

  // Wurde draußen etwas geändert (Lebensdashboard)? Dann neu laden.
  async function pruefen() {
    // Handy ohne Verbindung: ist der PC wieder erreichbar?
    if (modus === 'lokal' && Geraet.token) { if (await laden()) { melden('extern'); return true; } return false; }
    if (modus !== 'server' || laeuft || timer && !timerFertig()) return false;
    try {
      const r = await holen('api/stand');
      const a = await r.json();
      if (a.ok && a.stand && a.stand !== D.stand) {
        const r2 = await holen('api/daten');
        const b = await r2.json();
        if (b.daten) { D = normal(b.daten); lokalSchreiben(); melden('extern'); return true; }
      }
    } catch {}
    return false;
  }
  let zuletztGeplant = 0;
  const timerFertig = () => Date.now() - zuletztGeplant > 400;
  const _speichern = speichern;

  function melden(art) { for (const f of beobachter) f(art); }

  return {
    laden,
    get d() { return D; },
    ersetzen(neu) { D = Object.assign(normal(neu), { stand: D.stand }); speichern(); },
    zusammenfuehren(neu) { D = Object.assign(zusammen(D, normal(neu)), { stand: D.stand }); speichern(); },
    speichern() { zuletztGeplant = Date.now(); _speichern(); },
    pruefen,
    get modus() { return modus; },
    get amPC() { return amPC; },             // false: gekoppeltes Handy (nichts auf dem PC öffnen)
    get koppeln() { return koppeln; },        // true: Handy im WLAN, aber noch nicht gekoppelt
    beobachten(f) { beobachter.push(f); },
  };
})();

/* Anhänge (Notiz++): am PC als Datei in daten/anhaenge/<id>/, auf dem Handy im Browser (IndexedDB). */
const Anhaenge = (() => {
  const server = () => Speicher.modus === 'server';
  let dbVersprechen = null;
  function db() {
    if (!dbVersprechen) dbVersprechen = new Promise((ok, fehler) => {
      const r = indexedDB.open('multinote-anhaenge', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('dateien');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fehler(r.error);
    });
    return dbVersprechen;
  }
  async function idb(art, ...args) {
    const d = await db();
    return new Promise((ok, fehler) => {
      const t = d.transaction('dateien', art === 'get' ? 'readonly' : 'readwrite');
      const r = t.objectStore('dateien')[art](...args);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fehler(r.error);
    });
  }
  async function speichern(id, blob, name) {
    if (server()) {
      const r = await fetch(`api/anhang/${id}?name=${encodeURIComponent(name)}`, { method: 'PUT', body: blob });
      const a = await r.json();
      if (!a.ok) throw new Error(a.fehler || 'Speichern fehlgeschlagen');
    } else await idb('put', { blob, name }, id);
  }
  async function laden(id) {
    if (server()) {
      const r = await fetch(`api/anhang/${id}`, { cache: 'no-store' });
      if (!r.ok) return null;
      return await r.blob();
    }
    const e = await idb('get', id);
    return e ? e.blob : null;
  }
  async function loeschen(id) {
    try { if (server()) await fetch(`api/anhang/${id}`, { method: 'DELETE' }); else await idb('delete', id); } catch {}
  }
  // Öffnen: am PC mit dem passenden Programm (Excel, Word …), sonst im Browser bzw. herunterladen
  async function oeffnen(a) {
    if (server() && Speicher.amPC) {
      const r = await fetch(`api/anhang/${a.id}/oeffnen`, { method: 'POST' });
      return r.ok;
    }
    const b = await laden(a.id);
    if (!b) return false;
    const url = URL.createObjectURL(new File([b], a.name, { type: a.typ || b.type }));
    if (/pdf|text|image/.test(a.typ || b.type)) window.open(url, '_blank');
    else { const l = document.createElement('a'); l.href = url; l.download = a.name; document.body.appendChild(l); l.click(); l.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }
  const imOrdner = (id) => server() && Speicher.amPC && fetch(`api/anhang/${id}/ordner`, { method: 'POST' });
  const url = (id) => (server() ? `api/anhang/${id}` : null);
  return { speichern, laden, loeschen, oeffnen, imOrdner, url, get amPC() { return server() && Speicher.amPC; } };
})();
