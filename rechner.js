/* MultiNote – kleiner Rechner für Notizen und Eingabefelder.
   Versteht deutsche Zahlen (1.234,50 · 12,5), + − × · * / : ÷, Klammern, Prozent (1000 + 19 %, 19 % von 1000)
   und ignoriert Einheiten (m², €, Stk., kg). Gibt null zurück, wenn es keine Rechnung ist. */
const Rechner = (() => {
  function zahlLesen(t) {
    // 1.234,56 → 1234.56 · 1,5 → 1.5 · 1.5 → 1.5 · 1.000 → 1000
    if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'));
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
    return Number(t);
  }
  function zerlegen(text) {
    let s = String(text).toLowerCase()
      .replace(/[²³]/g, '').replace(/(\d\s*(?:m|cm|dm|mm|qm))[23]\b/g, '$1').replace(/−|–/g, '-').replace(/÷/g, '/')
      .replace(/[×·à@]/g, '*').replace(/(^|[\s\d)])x(?=[\s\d(])/g, '$1*');
    s = s.replace(/%\s*von\s*/g, '%v ');                    // „19 % von 1000“
    const teile = [];
    const re = /\s*(\d[\d.,]*|%v|[-+*/()%])/y;
    let i = 0;
    while (i < s.length) {
      re.lastIndex = i;
      const m = re.exec(s);
      if (m) { teile.push(m[1]); i = re.lastIndex; continue; }
      if (/[a-zäöüß€$.:;\s]/.test(s[i])) { i++; continue; } // Einheiten und Wörter überspringen
      return null;
    }
    return teile;
  }
  function rechne(text) {
    const t = zerlegen(text);
    if (!t || !t.length) return null;
    const zahlen = t.filter((x) => /^\d/.test(x)).length;
    const ops = t.filter((x) => /^[-+*/]$|^%v$/.test(x)).length;
    if (zahlen < 2 || !ops) return null;
    let p = 0;
    const naechstes = () => t[p];
    function faktor() {
      let x = t[p++];
      if (x === '-') { const v = faktor(); return { v: -v.v, proz: v.proz }; }
      if (x === '+') return faktor();
      if (x === '(') { const v = summe(); if (t[p++] !== ')') throw 0; return { v, proz: false }; }
      if (!x || !/^\d/.test(x)) throw 0;
      let v = zahlLesen(x.replace(/[.,]$/, ''));
      if (isNaN(v)) throw 0;
      if (naechstes() === '%') { p++; return { v, proz: true }; }
      if (naechstes() === '%v') { p++; const b = faktor(); return { v: v / 100 * b.v, proz: false }; }
      return { v, proz: false };
    }
    function produkt() {
      let a = faktor();
      while (naechstes() === '*' || naechstes() === '/') {
        const op = t[p++]; const b = faktor();
        const bw = b.proz ? b.v / 100 : b.v;
        a = { v: op === '*' ? (a.proz ? a.v / 100 : a.v) * bw : (a.proz ? a.v / 100 : a.v) / bw, proz: false };
      }
      return a;
    }
    function summe() {
      let a = produkt(); let v = a.proz ? a.v / 100 : a.v;
      while (naechstes() === '+' || naechstes() === '-') {
        const op = t[p++]; const b = produkt();
        const bw = b.proz ? v * b.v / 100 : b.v;        // 1000 + 19 % → 1190
        v = op === '+' ? v + bw : v - bw;
      }
      return v;
    }
    try {
      const v = summe();
      if (p !== t.length || !isFinite(v)) return null;
      return Math.round(v * 1e8) / 1e8;
    } catch { return null; }
  }
  // Eingabefeld: Zahl oder kleine Rechnung („4,2*3,5 + 2“)
  function wert(text) {
    const s = String(text ?? '').trim();
    if (!s) return NaN;
    const r = rechne(s);
    if (r !== null) return r;
    const m = /-?\d[\d.,]*/.exec(s);
    return m ? zahlLesen(m[0].replace(/[.,]$/, '')) : NaN;
  }
  // Notiz: jede Zeile prüfen. „… = “ rechnet den Teil davor, „Summe =“ addiert die Ergebnisse darüber.
  function notiz(text) {
    const aus = []; let block = [];
    String(text).split('\n').forEach((zeile, i) => {
      if (!zeile.trim()) { block = []; return; }
      const ohneErgebnis = zeile.replace(/=\s*[-\d.,\s€]*$/, '=');
      const euro = /€|eur\b/i.test(zeile);
      if (/^\s*(summe|gesamt|total|zusammen)\b[^=\d]*=?/i.test(zeile) && !/\d/.test(ohneErgebnis.replace(/^\s*\w+/, ''))) {
        if (block.length) { const v = block.reduce((s, x) => s + x.v, 0); aus.push({ i, zeile, v, summe: true, euro: euro || block.some((x) => x.euro) }); block = []; }
        return;
      }
      let teil = ohneErgebnis.includes('=') ? ohneErgebnis.slice(0, ohneErgebnis.lastIndexOf('=')) : ohneErgebnis;
      const doppel = teil.lastIndexOf(':');
      if (doppel > 0 && /[a-zäöü]/i.test(teil.slice(0, doppel)) && /\d/.test(teil.slice(doppel + 1)) && !/\d\s*$/.test(teil.slice(0, doppel))) teil = teil.slice(doppel + 1);
      // Telefonnummern und Daten wie 089-123456 oder 2026-12-11 nicht als Rechnung lesen
      if (!ohneErgebnis.includes('=') && /^[^\d]*\d+(-\d+)+[^\d]*$/.test(teil.trim())) return;
      const v = rechne(teil);
      if (v !== null) { const e = { i, zeile, v, euro }; aus.push(e); block.push(e); }
    });
    return aus;
  }
  const ZF = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
  const GF = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const format = (v, euro) => (euro ? GF.format(v) + ' €' : ZF.format(v));
  return { rechne, wert, notiz, format };
})();
