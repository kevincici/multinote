/* MultiNote – Oberfläche */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const heuteISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const D = () => Speicher.d;
const EUR = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = (n) => EUR.format(Number(n) || 0);
const ZAHL = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const zahlText = (n) => (n === '' || n === null || n === undefined || isNaN(n) ? '' : ZAHL.format(n));
const GELD = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const geldText = (n) => (n === "" || n === null || n === undefined || isNaN(n) ? "" : GELD.format(n));
function zahl(s) {
  if (typeof s === 'number') return s;
  const r = typeof Rechner !== 'undefined' && /\d\s*[-+*/x×:]\s*[\d(]|%/.test(String(s)) ? Rechner.rechne(String(s)) : null;   // „12*3,5“ in Zahlenfeldern
  if (r !== null) return r;
  let t = String(s || '').replace(/[€\s]/g, '');
  if (!t) return NaN;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');   // 12.000 = zwölftausend
  return Number(t);
}
const tageBis = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date(heuteISO() + 'T12:00:00')) / 864e5);
function relativ(iso) {
  if (!iso) return '';
  const t = tageBis(iso);
  if (t === 0) return 'heute';
  if (t === 1) return 'morgen';
  if (t === -1) return 'gestern';
  if (t < 0) return `seit ${-t} Tagen`;
  if (t < 7) return new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long' });
  return new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: tageBis(iso) > 300 ? 'numeric' : undefined });
}
const datumKurz = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
function weiter(iso, art) {
  const d = new Date((iso || heuteISO()) + 'T12:00:00');
  if (art === 'taeglich') d.setDate(d.getDate() + 1);
  else if (art === 'woechentlich') d.setDate(d.getDate() + 7);
  else if (art === 'monatlich') d.setMonth(d.getMonth() + 1);
  else if (art === 'jaehrlich') d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
// Farbe nach Fälligkeit: je näher das Datum, desto kräftiger
const DRINGLICHKEIT = { ueber: 'Überfällig', heute: 'Heute', bald: '1–3 Tage', woche: 'Diese Woche', spaeter: 'Später' };
function dringlichkeit(iso) {
  if (!iso) return '';
  const t = tageBis(iso);
  return t < 0 ? 'ueber' : t === 0 ? 'heute' : t <= 3 ? 'bald' : t <= 7 ? 'woche' : 'spaeter';
}
const WIEDERHOLUNG = { '': 'Einmalig', taeglich: 'Täglich', woechentlich: 'Wöchentlich', monatlich: 'Monatlich', jaehrlich: 'Jährlich' };

const finde = (id) => D().listen.find((l) => l.id === id);
const aktive = () => D().listen.filter((l) => !l.geloescht);
function geaendert(l) { l.geaendert = Date.now(); Speicher.speichern(); }

// ---------- Hinweise und Dialoge ----------
let toastTimer;
function toast(text, aktion) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(text)}</span>${aktion ? `<button type="button">${esc(aktion.label)}</button>` : ''}`;
  t.hidden = false;
  if (aktion) t.querySelector('button').onclick = () => { t.hidden = true; aktion.tun(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, aktion ? 7000 : 3000);
}
// Sicherheitskopie vor allem, was etwas wegnimmt → „Rückgängig“
function mitRueckgaengig(text, tun) {
  const vorher = JSON.stringify(D());
  tun();
  Speicher.speichern();
  zeichnen();
  toast(text, { label: 'Rückgängig', tun: () => { Speicher.ersetzen(JSON.parse(vorher)); zeichnen(); } });
}

function dialog({ titel, inhalt = '', knoepfe = [{ label: 'OK', wert: true, primaer: true }], breit = false }) {
  return new Promise((ok) => {
    const d = $('#dialog');
    d.className = breit ? 'breit' : '';
    d.innerHTML = `<form method="dialog"><h2>${esc(titel)}</h2><div class="dialog-inhalt">${inhalt}</div>
      <div class="dialog-knoepfe">${knoepfe.map((k, i) => `<button type="${k.primaer ? 'submit' : 'button'}" data-i="${i}" class="${k.primaer ? 'haupt' : k.gefahr ? 'gefahr' : 'leise'}">${esc(k.label)}</button>`).join('')}</div></form>`;
    let wert;
    d.querySelectorAll('.dialog-knoepfe button').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); wert = knoepfe[b.dataset.i].wert; d.close(); }));
    d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); wert = knoepfe.find((k) => k.primaer)?.wert; d.close(); });
    d.onclose = () => ok({ wert, form: d.querySelector('form') });
    d.showModal();
    const f = d.querySelector('input, textarea, select'); if (f) { f.focus(); f.select?.(); }
  });
}
const bestaetigen = async (titel, text, label = 'Löschen') => (await dialog({ titel, inhalt: `<p>${esc(text)}</p>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label, wert: true, primaer: true }] })).wert === true;

// ---------- Listen anlegen ----------
function neueListe(typ, titel) {
  const l = { id: uid(), typ, titel: titel || TYPEN[typ].titel, angepinnt: false, erstellt: Date.now(), geaendert: Date.now(), geloescht: null, text: '', eintraege: [] };
  if (typ === 'kosten') { l.budget = 0; l.mwst = 19; l.mitMwst = true; }
  if (typ === 'einkauf') l.preise = false;
  if (typ === 'notizplus') l.anhaenge = [];
  if (typ === 'rezept') l.portionen = 4;
  D().listen.push(l);
  return l;
}
function ausVorlage(v) {
  const l = neueListe(v.typ, v.titel);
  if (v.gruppen) for (const [k, ps] of Object.entries(v.gruppen)) for (const p of ps) l.eintraege.push({ id: uid(), text: p, kategorie: k, erledigt: false });
  if (v.punkte) for (const p of v.punkte) l.eintraege.push(eintragNeu(l, p));
  if (v.posten) for (const [text, kategorie, menge, einheit, preis] of v.posten) l.eintraege.push({ id: uid(), text, kategorie, menge, einheit, preis, tatsaechlich: '', bezahlt: false });
  if (v.eintraege) for (const e of v.eintraege) l.eintraege.push(Object.assign({}, e, { id: uid(), erledigt: false, erledigtAm: null, bezahlt: false, tatsaechlich: '' }, e.ablesungen ? { ablesungen: [] } : {}));
  if (v.spalten) l.spalten = JSON.parse(JSON.stringify(v.spalten));
  if (v.portionen) l.portionen = v.portionen;
  if (v.text) l.text = v.text;
  if (v.budget !== undefined) l.budget = v.budget;
  if (v.preise) l.preise = true;
  return l;
}
function eintragNeu(l, text, extra = {}) {
  const e = { id: uid(), text: text.trim(), erledigt: false };
  if (l.typ === 'einkauf') {
    // „2 kg Tomaten“, „3x Milch“, „Milch 2“ → Menge + Name
    const m = /^(\d+(?:[.,]\d+)?)\s*(x|stk\.?|kg|g|l|ml|pck\.?|packung(?:en)?|flasche(?:n)?|dose(?:n)?|bund|becher)?\s+(.+)$/i.exec(e.text) || null;
    const n = /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(x|stk\.?|kg|g|l)?$/i.exec(e.text) || null;
    if (m) { e.menge = (m[1] + (m[2] && m[2].toLowerCase() !== 'x' ? ' ' + m[2] : '')).trim(); e.text = m[3]; }
    else if (n) { e.menge = (n[2] + (n[3] && n[3].toLowerCase() !== 'x' ? ' ' + n[3] : '')).trim(); e.text = n[1]; }
    else e.menge = '';
    e.abteilung = abteilungRaten(e.text, D().gelernt);
    e.preis = '';
  }
  if (istTodo(l)) Object.assign(e, { faellig: '', prio: false, wiederholung: '' });
  if (l.typ === 'todoplus') e.werte = {};
  if (l.typ === 'kosten') Object.assign(e, { kategorie: 'Material', menge: 1, einheit: 'Stk.', preis: '', tatsaechlich: '', bezahlt: false });
  if (['wunsch', 'rezept', 'verliehen'].includes(l.typ)) return eintragNeu3(l, e, extra);
  return Object.assign(e, extra);
}

// ---------- Kopfzeile ----------
function thema(art) {
  if (art) localStorage.setItem('multinote-thema', art);
  const t = localStorage.getItem('multinote-thema') || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
  const dunkel = t === 'dunkel' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('#thema').innerHTML = sym(dunkel ? 'sonne' : 'mond');
  $('#thema').title = dunkel ? 'Helles Design' : 'Dunkles Design';
  document.documentElement.dataset.theme = t === 'auto' ? (dunkel ? 'dark' : 'light') : (t === 'dunkel' ? 'dark' : 'light');
}

// ---------- Ansichten ----------
let ansicht = { art: 'start', id: null };
let filterTyp = 'alle', suchText = '', todoFilter = 'offen';

function route() {
  const h = location.hash;
  if (h.startsWith('#/liste/') && finde(h.slice(8)) && !finde(h.slice(8)).geloescht) ansicht = { art: 'liste', id: h.slice(8) };
  else if (h === '#/papierkorb') ansicht = { art: 'papierkorb' };
  else if (h === '#/heute') ansicht = { art: 'heute' };
  else if (h === '#/listen') ansicht = { art: 'listen' };
  else if (h === '#/vorlagen') ansicht = { art: 'vorlagen' };
  else ansicht = { art: 'start' };
  if (ansicht.art !== 'liste') document.title = 'MultiNote';
  const schonDa = ansicht.art === 'liste' && $('#haupt').dataset.liste === ansicht.id;
  $('#haupt').dataset.liste = ansicht.id || '';
  if (!schonDa) zeichnen(true);   // oeffnen() hat schon gezeichnet
}
// sofort zeichnen (nicht erst beim hashchange), damit das Eingabefeld gleich den Fokus hat
function oeffnen(id) { location.hash = '#/liste/' + id; route(); }

function zeichnen(neu) {
  const m = $('#haupt');
  const scroll = window.scrollY;
  document.body.dataset.ansicht = ansicht.art;
  if (ansicht.art === 'liste') zeichneListe(m, finde(ansicht.id));
  else if (ansicht.art === 'papierkorb') zeichnePapierkorb(m);
  else if (ansicht.art === 'heute') zeichneHeute(m);
  else if (ansicht.art === 'listen') zeichneMeineListen(m);
  else if (ansicht.art === 'vorlagen') zeichneVorlagen(m);
  else zeichneStart(m);
  menueAktualisieren();
  if (neu) window.scrollTo(0, 0); else window.scrollTo(0, scroll);
}

// ----- Start: Kacheln + meine Listen -----
function vorschau(l) {
  const e = l.eintraege;
  const v3 = vorschau3(l); if (v3) return v3;
  if (l.typ === 'material') { const g = l.eintraege.reduce((x, e) => x + (materialErgebnis(e)?.kosten || 0), 0); return { zeile: l.eintraege.length ? `${l.eintraege.length} ${l.eintraege.length === 1 ? 'Position' : 'Positionen'}${g ? ' · ' + euro(g) : ''}: ${l.eintraege.slice(0, 3).map((e) => MATERIAL[e.art].name).join(', ')}` : 'Noch leer', anteil: null }; }
  if (l.typ === 'notiz') return { zeile: (l.text || '').split('\n').find((z) => z.trim()) || 'Leer', anteil: null };
  if (l.typ === 'notizplus') { const n = (l.anhaenge || []).length; const erste = (l.text || '').split('\n').find((z) => z.trim()); return { zeile: [erste, n ? `${n} ${n === 1 ? 'Anhang' : 'Anhänge'}: ${l.anhaenge.slice(0, 3).map((a) => a.name).join(', ')}${n > 3 ? ' …' : ''}` : ''].filter(Boolean).join(' · ') || 'Leer', anteil: null }; }
  if (l.typ === 'kosten') {
    const s = kostenSummen(l);
    return { zeile: `${euro(s.voraussichtlich)}${l.budget ? ` von ${euro(l.budget)}` : ''}`, anteil: l.budget ? Math.min(1, s.voraussichtlich / l.budget) : null, warn: l.budget && s.voraussichtlich > l.budget };
  }
  if (istTodo(l)) {
    const offen = e.filter((x) => !x.erledigt);
    const faellig = offen.filter((x) => x.faellig && tageBis(x.faellig) <= 0).length;
    return { zeile: offen.length ? `${offen.length} offen${faellig ? ` · ${faellig} fällig` : ''}` : 'Alles erledigt', anteil: e.length ? 1 - offen.length / e.length : null, warn: faellig > 0 };
  }
  if (l.typ === 'einkauf') {
    const offen = e.filter((x) => !x.erledigt);
    return { zeile: offen.length ? `${offen.length} ${offen.length === 1 ? 'Artikel' : 'Artikel'}: ${offen.slice(0, 4).map((x) => x.text).join(', ')}${offen.length > 4 ? ' …' : ''}` : 'Alles im Wagen', anteil: null };
  }
  const fertig = e.filter((x) => x.erledigt).length;
  return { zeile: e.length ? `${fertig} von ${e.length} erledigt` : 'Noch leer', anteil: e.length ? fertig / e.length : null };
}
function trifft(l, q) {
  if (!q) return true;
  q = q.toLowerCase();
  return l.titel.toLowerCase().includes(q) || (l.text || '').toLowerCase().includes(q) || (l.anhaenge || []).some((a) => a.name.toLowerCase().includes(q)) || l.eintraege.some((e) => (e.text || '').toLowerCase().includes(q) || (e.kategorie || '').toLowerCase().includes(q) || (e.werte && l.spalten ? l.spalten.some((s) => tpWertText(s, e.werte[s.id]).toLowerCase().includes(q)) : false));
}
function heuteFaellig() {
  const aus = [];
  for (const l of aktive()) if (istTodo(l)) for (const e of l.eintraege) if (!e.erledigt && e.faellig && tageBis(e.faellig) <= 0) aus.push({ l, e });
  return aus.sort((a, b) => a.e.faellig.localeCompare(b.e.faellig) || (b.e.prio - a.e.prio));
}

const karteHTML = (l) => {
  const v = vorschau(l);
  return `<a class="karte typ-${l.typ}" href="#/liste/${l.id}">
    <span class="karte-kopf"><span class="karte-sym">${sym(l.typ)}</span><span class="karte-typ">${TYPEN[l.typ].name}</span>${l.angepinnt ? `<span class="karte-pin" title="Angepinnt">${sym('pin')}</span>` : ''}</span>
    <span class="karte-titel">${esc(l.titel)}</span>
    <span class="karte-zeile ${v.warn ? 'warn' : ''}">${esc(v.zeile)}</span>
    ${v.anteil !== null ? `<span class="balken ${v.warn ? 'warn' : ''}"><span style="width:${Math.round(v.anteil * 100)}%"></span></span>` : ''}
  </a>`;
};

// ----- Startseite (= Neu) -----
const kachelReihenfolge = () => (matchMedia('(max-width: 640px)').matches ? ['einkauf', 'notiz', 'checkliste', 'todo', ...TYP_REIHENFOLGE.filter((t) => !['einkauf', 'notiz', 'checkliste', 'todo'].includes(t))] : TYP_REIHENFOLGE);
function zeichneStart(m) {
  const dran = heuteDran();
  const jetzt = dran.filter((x) => x.stufe === 'ueber' || x.stufe === 'heute');
  const zuletzt = aktive().sort((a, b) => b.geaendert - a.geaendert).slice(0, 4);
  m.innerHTML = `
    <section class="neu">
      <h2 class="abschnitt">Neu anlegen</h2>
      <div class="kacheln">
        ${kachelReihenfolge().map((t) => `<button type="button" class="kachel" data-neu="${t}">
          <span class="kachel-sym">${sym(t)}</span><span class="kachel-name">${TYPEN[t].name}</span><span class="kachel-kurz">${TYPEN[t].kurz}</span></button>`).join('')}
        <a href="#/vorlagen" class="kachel kachel-vorlage"><span class="kachel-sym">${sym('vorlage')}</span><span class="kachel-name">Aus Vorlage</span><span class="kachel-kurz">Urlaub, Kroatien, Umzug, Zähler …</span></a>
      </div>
    </section>
    ${jetzt.length ? `<section class="heute">
      <h2 class="abschnitt">Heute dran <span class="zahl">${jetzt.length}</span><a href="#/heute" class="abschnitt-link">alle ansehen →</a></h2>
      <ul class="heute-liste">${jetzt.slice(0, 3).map(heuteZeile).join('')}</ul>
      ${jetzt.length > 3 ? `<a href="#/heute" class="text-btn mehr-link">und ${jetzt.length - 3} weitere …</a>` : ''}
    </section>` : ''}
    ${zuletzt.length ? `<section class="meine">
      <h2 class="abschnitt">Zuletzt bearbeitet<a href="#/listen" class="abschnitt-link">alle ${aktive().length} Listen →</a></h2>
      <div class="karten">${zuletzt.map(karteHTML).join('')}</div>
    </section>` : ''}`;
  $$('[data-neu]', m).forEach((b) => b.addEventListener('click', () => {
    const l = neueListe(b.dataset.neu);
    Speicher.speichern();
    oeffnen(l.id);
    const f = l.typ === 'notiz' ? $('#notiz-text') : $('.neu-eingabe input[name=text]');
    if (f) f.focus();
  }));
  heuteBinden(m);
}

// ----- Meine Listen -----
function zeichneMeineListen(m) {
  const listen = aktive().filter((l) => (filterTyp === 'alle' || l.typ === filterTyp) && trifft(l, suchText))
    .sort((a, b) => (b.angepinnt - a.angepinnt) || (b.geaendert - a.geaendert));
  const zahlen = {}; for (const l of aktive()) zahlen[l.typ] = (zahlen[l.typ] || 0) + 1;
  m.innerHTML = `<section class="meine">
      <div class="meine-kopf">
        <h2 class="abschnitt">${suchText ? `Suche: „${esc(suchText)}“` : 'Meine Listen'}</h2>
        <div class="chips" role="tablist">
          <button type="button" data-filter="alle" class="${filterTyp === 'alle' ? 'aktiv' : ''}">Alle <span>${aktive().length}</span></button>
          ${TYP_REIHENFOLGE.filter((t) => zahlen[t]).map((t) => `<button type="button" data-filter="${t}" class="${filterTyp === t ? 'aktiv' : ''}">${TYPEN[t].name} <span>${zahlen[t]}</span></button>`).join('')}
        </div>
      </div>
      ${listen.length ? `<div class="karten">${listen.map(karteHTML).join('')}</div>` : `<div class="leer">${suchText ? 'Nichts gefunden.' : 'Noch keine Listen. Unter „Neu“ eine Kachel antippen und loslegen.'}</div>`}
    </section>`;
  $$('[data-filter]', m).forEach((b) => b.addEventListener('click', () => { filterTyp = b.dataset.filter; zeichnen(); }));
}

// ----- Heute dran: alles, was heute (oder bald) ansteht -----
const HEUTE_ORDNUNG = { ueber: 0, heute: 1, bald: 2, woche: 3 };
function heuteDran() {
  const aus = [];
  const heute = heuteISO();
  for (const l of aktive()) {
    if (istTodo(l)) for (const e of l.eintraege) {
      if (e.erledigt) continue;
      const st = e.faellig ? dringlichkeit(e.faellig) : '';
      const erinnertHeute = e.erinnerung && e.erinnerung.slice(0, 10) <= heute;
      if (st in HEUTE_ORDNUNG || erinnertHeute) aus.push({ art: 'todo', l, e, datum: e.faellig || e.erinnerung.slice(0, 10), stufe: st in HEUTE_ORDNUNG ? st : 'heute', erinnert: erinnertHeute });
    }
    if (l.typ === 'verliehen') for (const e of l.eintraege) {
      if (e.erledigt || !e.bis) continue;
      const st = dringlichkeit(e.bis);
      if (st in HEUTE_ORDNUNG) aus.push({ art: 'verliehen', l, e, datum: e.bis, stufe: st });
    }
    if (l.typ === 'zaehler') for (const z of l.eintraege) {
      const a = letzteAblesung(z);
      if (a && tageBis(a.datum) <= -30) aus.push({ art: 'zaehler', l, e: z, datum: a.datum, stufe: 'woche', tage: -tageBis(a.datum) });
    }
  }
  return aus.sort((x, y) => HEUTE_ORDNUNG[x.stufe] - HEUTE_ORDNUNG[y.stufe] || (x.datum || '').localeCompare(y.datum || '') || ((y.e.prio ? 1 : 0) - (x.e.prio ? 1 : 0)));
}
function heuteZeile(x) {
  const { l, e } = x;
  let text = esc(e.text), info = '';
  if (x.art === 'todo') info = `<span class="faellig ${x.stufe}">${e.faellig ? relativ(e.faellig) : 'Erinnerung'}</span>${x.erinnert && !e.faellig ? '' : x.erinnert ? `<span class="erinnerung-zeit">${sym('glocke')}${esc(erinnerungKurz(e.erinnerung))}</span>` : ''}`;
  if (x.art === 'verliehen') { text = `${esc(e.text)} <small>${e.richtung === 'von' ? 'zurückgeben an' : 'zurückholen von'} ${esc(e.person || '?')}</small>`; info = `<span class="faellig ${x.stufe}">${tageBis(e.bis) < 0 ? `${-tageBis(e.bis)} Tage überfällig` : 'Rückgabe ' + relativ(e.bis)}</span>`; }
  if (x.art === 'zaehler') { text = `${esc(e.text)} ablesen`; info = `<span class="faellig spaeter">vor ${x.tage} Tagen zuletzt</span>`; }
  return `<li class="heute-${x.art}">${x.art === 'zaehler' ? `<span class="heute-sym">${sym('zaehler')}</span>` : `<label class="haken" title="${x.art === 'verliehen' ? 'Zurück' : 'Erledigt'}"><input type="checkbox" data-heute="${x.art}|${l.id}|${e.id}"><span></span></label>`}
    <span class="heute-text">${e.prio ? sym('stern', 'prio-sym') : ''}${text}</span>
    ${info}
    <a href="#/liste/${l.id}" class="heute-liste-name">${sym(l.typ)} ${esc(l.titel)}</a></li>`;
}
function heuteBinden(m) {
  $$('[data-heute]', m).forEach((c) => c.addEventListener('change', () => {
    const [art, lid, eid] = c.dataset.heute.split('|');
    const l = finde(lid), e = l.eintraege.find((x) => x.id === eid);
    if (art === 'todo') { abhakenTodo(l, e); return; }
    e.erledigt = true; e.erledigtAm = Date.now(); geaendert(l); zeichnen();
    toast(`„${e.text}“ ist zurück`, { label: 'Rückgängig', tun: () => { e.erledigt = false; e.erledigtAm = null; geaendert(l); zeichnen(); } });
  }));
}
function zeichneHeute(m) {
  const dran = heuteDran();
  const teile = [
    ['Überfällig', dran.filter((x) => x.stufe === 'ueber'), 'ueber'],
    ['Heute', dran.filter((x) => x.stufe === 'heute'), 'heute'],
    ['In den nächsten Tagen', dran.filter((x) => (x.stufe === 'bald' || x.stufe === 'woche') && x.art !== 'zaehler'), 'bald'],
    ['Zähler ablesen', dran.filter((x) => x.art === 'zaehler'), 'woche'],
  ].filter(([, xs]) => xs.length);
  const wochentag = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  m.innerHTML = `<h2 class="abschnitt">Heute dran · ${wochentag}</h2>
    ${teile.length ? teile.map(([titel, xs, st]) => `<section class="heute heute-teil">
      <h3 class="heute-titel ${st}">${titel} <span class="zahl">${xs.length}</span></h3>
      <ul class="heute-liste rand-${st}">${xs.map(heuteZeile).join('')}</ul></section>`).join('')
    : '<div class="leer gross">Heute ist nichts dran. 🎉<br><small>Hier landen fällige To-dos, Erinnerungen, Sachen, die zurück sollen, und Zähler, die abgelesen werden wollen.</small></div>'}`;
  heuteBinden(m);
}

// ----- Vorlagen (eigene Seite) -----
function zeichneVorlagen(m) {
  const eigene = D().vorlagen;
  const karte = (v, eigen) => `<div class="vorlage-karte"><button type="button" class="vorlage" data-v="${v.id}">${sym(v.typ)}<span><b>${esc(v.titel)}</b><small>${TYPEN[v.typ].name} · ${vorlageAnzahl(v)}</small>${v.beschreibung ? `<em>${esc(v.beschreibung)}</em>` : ''}</span></button>
    ${eigen ? `<button type="button" class="icon-btn klein" data-weg="${v.id}" title="Vorlage löschen">${sym('x')}</button>` : ''}</div>`;
  m.innerHTML = `<h2 class="abschnitt">Vorlagen</h2><p class="hinweis">Antippen legt eine neue Liste mit diesem Inhalt an. Die Vorlage selbst bleibt unverändert.</p>
    <div class="vorlagen-raster">${FERTIGE_VORLAGEN.map((v) => karte(v, false)).join('')}</div>
    <h2 class="abschnitt" style="margin-top:28px">Eigene Vorlagen</h2>
    ${eigene.length ? `<div class="vorlagen-raster">${eigene.map((v) => karte(v, true)).join('')}</div>` : '<p class="hinweis">Noch keine. In einer Liste über das Menü ⋯ „Als Vorlage speichern“.</p>'}`;
  $$('[data-v]', m).forEach((b) => b.addEventListener('click', () => {
    const v = FERTIGE_VORLAGEN.find((x) => x.id === b.dataset.v) || eigene.find((x) => x.id === b.dataset.v);
    const l = ausVorlage(v); Speicher.speichern(); oeffnen(l.id);
  }));
  $$('[data-weg]', m).forEach((b) => b.addEventListener('click', async () => {
    const v = eigene.find((x) => x.id === b.dataset.weg);
    if (!(await bestaetigen('Vorlage löschen?', `Vorlage „${v.titel}“ löschen? Listen, die daraus angelegt wurden, bleiben.`))) return;
    D().vorlagen = D().vorlagen.filter((x) => x.id !== v.id); Speicher.speichern(); zeichnen(); toast('Vorlage gelöscht');
  }));
}

// ----- Menüleiste -----
function menueAktualisieren() {
  const n = heuteDran().filter((x) => x.stufe === 'ueber' || x.stufe === 'heute').length;
  const z = $('#menue-heute-zahl'); if (z) { z.textContent = n; z.hidden = !n; }
  const lz = $('#menue-listen-zahl'); if (lz) lz.textContent = aktive().length;
  const pz = $('#menue-papierkorb-zahl'); if (pz) { const p = D().listen.filter((l) => l.geloescht).length; pz.textContent = p; pz.hidden = !p; }
  const art = ansicht.art === 'liste' ? 'listen' : ansicht.art;
  $$('#menue a').forEach((a) => a.classList.toggle('aktiv', a.dataset.art === art));
}

function abhakenTodo(l, e) {
  if (e.wiederholung) {
    const alt = e.faellig || heuteISO();
    e.faellig = weiter(alt, e.wiederholung);
    erinnerungWeiter(e, alt);
    geaendert(l); zeichnen();
    toast(`Erledigt. Nächstes Mal: ${relativ(e.faellig)} (${datumKurz(e.faellig)})`);
  } else {
    e.erledigt = true; e.erledigtAm = Date.now();
    geaendert(l); zeichnen();
    toast('Erledigt', { label: 'Rückgängig', tun: () => { e.erledigt = false; e.erledigtAm = null; geaendert(l); zeichnen(); } });
  }
}

const vorlageAnzahl = (v) => { const n = v.gruppen ? Object.values(v.gruppen).flat().length : (v.punkte || v.posten || v.eintraege || []).length; return n ? `${n} Punkte` : 'leer'; };
async function vorlagenWaehlen() {
  const eigene = D().vorlagen;
  const zeile = (v, eigen) => `<li><button type="button" class="vorlage" data-v="${v.id}">${sym(v.typ)}<span><b>${esc(v.titel)}</b><small>${TYPEN[v.typ].name} · ${vorlageAnzahl(v)}${eigen ? ' · eigene Vorlage' : ''}</small>${v.beschreibung ? `<em>${esc(v.beschreibung)}</em>` : ''}</span></button>${eigen ? `<button type="button" class="icon-btn klein" data-weg="${v.id}" title="Vorlage löschen">${sym('x')}</button>` : ''}</li>`;
  const p = dialog({ titel: 'Aus Vorlage anlegen', breit: true, knoepfe: [{ label: 'Schließen', wert: null }],
    inhalt: `<ul class="vorlagen">${FERTIGE_VORLAGEN.map((v) => zeile(v, false)).join('')}${eigene.map((v) => zeile(v, true)).join('')}</ul>
      <p class="hinweis">Eigene Vorlagen: in einer Liste über das Menü ⋯ „Als Vorlage speichern“.</p>` });
  const d = $('#dialog');
  $$('[data-v]', d).forEach((b) => b.addEventListener('click', () => {
    const v = FERTIGE_VORLAGEN.find((x) => x.id === b.dataset.v) || eigene.find((x) => x.id === b.dataset.v);
    const l = ausVorlage(v); Speicher.speichern(); d.close(); oeffnen(l.id);
  }));
  $$('[data-weg]', d).forEach((b) => b.addEventListener('click', () => {
    D().vorlagen = D().vorlagen.filter((v) => v.id !== b.dataset.weg); Speicher.speichern(); b.closest('li').remove(); toast('Vorlage gelöscht');
  }));
  await p;
}

// ----- Eine Liste -----
function zeichneListe(m, l) {
  m.innerHTML = `
    <div class="liste-kopf">
      <a href="#/" class="icon-btn" title="Zurück (Esc)">${sym('zurueck')}</a>
      <span class="liste-sym">${sym(l.typ)}</span>
      <input class="liste-titel" value="${esc(l.titel)}" aria-label="Titel" maxlength="120">
      <button type="button" class="icon-btn mit-text" id="teilen-btn" title="Teilen (WhatsApp)">${sym('teilen')}<span>Teilen</span></button>
      <button type="button" class="icon-btn" id="menue-btn" title="Mehr" aria-haspopup="menu">${sym('mehr')}</button>
    </div>
    <div class="liste-inhalt typ-${l.typ}"></div>`;
  const titel = $('.liste-titel', m);
  titel.addEventListener('input', () => { l.titel = titel.value; geaendert(l); document.title = `${l.titel || 'Ohne Titel'} – MultiNote`; });
  titel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titel.blur(); } });
  document.title = `${l.titel} – MultiNote`;
  $('#teilen-btn', m).addEventListener('click', () => teilen(l));
  $('#menue-btn', m).addEventListener('click', (e) => listenMenue(l, e.currentTarget));
  const inhalt = $('.liste-inhalt', m);
  ({ notiz: zeichneNotiz, notizplus: zeichneNotizPlus, material: zeichneMaterial, wunsch: zeichneWunsch, rezept: zeichneRezept, verliehen: zeichneVerliehen, zaehler: zeichneZaehler, checkliste: zeichneCheck, packliste: zeichneCheck, todo: zeichneTodo, todoplus: zeichneTodoPlus, einkauf: zeichneEinkauf, kosten: zeichneKosten })[l.typ](inhalt, l);
}

function listenMenue(l, anker) {
  const punkte = [
    ['pin', l.angepinnt ? 'Nicht mehr anpinnen' : 'Oben anpinnen', () => { l.angepinnt = !l.angepinnt; geaendert(l); zeichnen(); }],
    ...(!['notiz', 'notizplus', 'kosten', 'material', 'rezept', 'zaehler'].includes(l.typ) ? [['zuruecksetzen', l.typ === 'einkauf' ? 'Alle Häkchen entfernen' : 'Häkchen zurücksetzen (wiederverwenden)', () => mitRueckgaengig('Häkchen zurückgesetzt', () => { l.eintraege.forEach((e) => { e.erledigt = false; e.erledigtAm = null; }); l.geaendert = Date.now(); })]] : []),
    ...(!['notiz', 'notizplus', 'kosten', 'material', 'rezept', 'zaehler'].includes(l.typ) ? [['papierkorb', l.typ === 'einkauf' ? 'Gekaufte entfernen' : 'Erledigte entfernen', () => mitRueckgaengig('Erledigte entfernt', () => { l.eintraege = l.eintraege.filter((e) => !e.erledigt); l.geaendert = Date.now(); })]] : []),
    ...(l.typ === 'einkauf' ? [['kosten', l.preise ? 'Preise ausblenden' : 'Preise anzeigen', () => { l.preise = !l.preise; geaendert(l); zeichnen(); }]] : []),
    ...(l.typ === 'todo' ? [['todoplus', 'In To-Do++ umwandeln (Spalten wie Excel)', () => { mitRueckgaengig(`„${l.titel}“ ist jetzt eine To-Do++-Liste`, () => { zuTodoPlus(l); l.geaendert = Date.now(); }); }]] : []),
    ...(l.typ === 'todoplus' ? [['spalte', 'Spalten verwalten', () => spaltenVerwalten(l, () => zeichnen())], ['export', 'Als Excel-Tabelle (CSV)', () => { herunterladen(new Blob([alsCSV(l)], { type: 'text/csv;charset=utf-8' }), dateiName(l.titel) + '.csv'); toast('CSV gespeichert – öffnet sich in Excel'); }]] : []),
    ['drucken', 'Drucken / als PDF speichern', () => drucken(l)],
    ['vorlage', 'Als Vorlage speichern', () => alsVorlage(l)],
    ['kopieren', 'Duplizieren', async () => {
      const k = JSON.parse(JSON.stringify(l)); k.id = uid(); k.titel = l.titel + ' (Kopie)'; k.eintraege.forEach((e) => { e.id = uid(); }); k.angepinnt = false; k.erstellt = k.geaendert = Date.now();
      // Anhänge als eigene Kopie, damit Löschen in einer Liste die andere nicht trifft
      for (const a of k.anhaenge || []) { const b = await Anhaenge.laden(a.id); a.id = uid(); if (b) await Anhaenge.speichern(a.id, b, a.name); }
      D().listen.push(k); Speicher.speichern(); oeffnen(k.id);
    }],
    ['export', 'Nur diese Liste exportieren', () => exportieren([l])],
    ['papierkorb', 'In den Papierkorb', () => { l.geloescht = Date.now(); geaendert(l); location.hash = '#/'; toast(`„${l.titel}“ liegt im Papierkorb`, { label: 'Rückgängig', tun: () => { l.geloescht = null; geaendert(l); oeffnen(l.id); } }); }, 'gefahr'],
  ];
  menue(anker, punkte);
}
function menue(anker, punkte) {
  const alt = $('.menue'); if (alt) { alt.remove(); return; }
  const m = document.createElement('div');
  m.className = 'menue'; m.setAttribute('role', 'menu');
  m.innerHTML = punkte.map(([s, t, , k], i) => `<button type="button" role="menuitem" data-i="${i}" class="${k || ''}">${sym(s)}<span>${esc(t)}</span></button>`).join('');
  document.body.appendChild(m);
  const r = anker.getBoundingClientRect();
  m.style.top = `${r.bottom + window.scrollY + 6}px`;
  m.style.left = `${Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth))}px`;
  m.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { m.remove(); punkte[b.dataset.i][2](); }));
  setTimeout(() => document.addEventListener('click', function weg(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', weg); } }), 0);
}
async function alsVorlage(l) {
  const { wert, form } = await dialog({ titel: 'Als Vorlage speichern', inhalt: `<label class="feld">Name der Vorlage<input name="name" value="${esc(l.titel)}" maxlength="80"></label><p class="hinweis">Häkchen und bezahlte Beträge werden nicht mit gespeichert.</p>`,
    knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
  if (!wert) return;
  const v = { id: uid(), typ: l.typ, titel: form.name.value.trim() || l.titel, text: l.text || '', budget: l.budget, preise: l.preise, spalten: l.spalten ? JSON.parse(JSON.stringify(l.spalten)) : undefined,
    eintraege: l.eintraege.map((e) => Object.assign({}, e, { erledigt: false, erledigtAm: null, bezahlt: false, tatsaechlich: '' })) };
  D().vorlagen.push(v); Speicher.speichern();
  toast(`Vorlage „${v.titel}“ gespeichert`);
}

// Eingabe-Zeile zum Hinzufügen (für alle Listen mit Punkten)
function neuZeile(l, extra = '', platzhalter = 'Neuer Punkt …') {
  return `<form class="neu-eingabe" autocomplete="off">
    <span class="neu-plus">${sym('plus')}</span>
    <input name="text" placeholder="${esc(platzhalter)}" aria-label="${esc(platzhalter)}" ${l.typ === 'einkauf' ? 'list="einkauf-vorschlaege"' : ''} enterkeyhint="done">
    ${extra}
    ${['todo', 'todoplus', 'checkliste', 'packliste', 'einkauf', 'wunsch', 'rezept', 'verliehen'].includes(l.typ) ? `<button type="button" class="icon-btn mit-text klein" data-mehrere title="Viele Punkte auf einmal eingeben">${sym('liste')}<span>Mehrere</span></button>` : ''}
    ${mikroKnopf()}
    <button type="submit" class="haupt klein">Hinzufügen</button>
  </form>`;
}

// Punkte verschieben: am Griff ziehen (Maus und Finger)
function ziehbar(container, l, nachher) {
  // Bewegung über die ganze Seite verfolgen: die Zeile wird beim Ziehen im DOM umgehängt,
  // dabei ginge eine Zeiger-Bindung am Griff verloren (Zeile sprang nur einen Platz und blieb hängen).
  $$('.griff', container).forEach((g) => g.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    ev.preventDefault();
    const zeile = g.closest('[data-id]');
    const gruppe = zeile.parentElement;
    zeile.classList.add('zieht');
    document.body.classList.add('am-ziehen');
    let y = ev.clientY, rollen = 0;
    const einordnen = () => {
      const ueber = [...gruppe.children].filter((x) => x !== zeile && x.dataset.id && !x.classList.contains('erledigt'));
      const nach = ueber.find((x) => { const r = x.getBoundingClientRect(); return y < r.top + r.height / 2; });
      if (nach) { if (zeile.nextElementSibling !== nach) gruppe.insertBefore(zeile, nach); }
      else if (ueber.length && ueber[ueber.length - 1].nextElementSibling !== zeile) ueber[ueber.length - 1].after(zeile);
    };
    // am Bildschirmrand mitscrollen (Handy, lange Listen)
    const rand = () => {
      const h = window.innerHeight, zone = 70;
      const v = y < zone ? -(zone - y) / 4 : y > h - zone ? (y - (h - zone)) / 4 : 0;
      if (v) { window.scrollBy(0, v); einordnen(); }
      rollen = requestAnimationFrame(rand);
    };
    rollen = requestAnimationFrame(rand);
    const bewegen = (e) => { if (e.pointerId !== ev.pointerId) return; e.preventDefault(); y = e.clientY; einordnen(); };
    const los = (e) => {
      if (e.pointerId !== ev.pointerId) return;
      cancelAnimationFrame(rollen);
      document.removeEventListener('pointermove', bewegen); document.removeEventListener('pointerup', los); document.removeEventListener('pointercancel', los);
      zeile.classList.remove('zieht'); document.body.classList.remove('am-ziehen');
      const reihenfolge = $$('[data-id]', container).map((x) => x.dataset.id);
      const vorher = l.eintraege.map((x) => x.id).join();
      l.eintraege.sort((p, q) => {
        const ia = reihenfolge.indexOf(p.id), ib = reihenfolge.indexOf(q.id);
        return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
      });
      if (l.eintraege.map((x) => x.id).join() !== vorher) geaendert(l);
      nachher();
    };
    document.addEventListener('pointermove', bewegen, { passive: false });
    document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
  }));
}

// Gemeinsame Ereignisse für Zeilen (Text ändern, abhaken, löschen)
function zeilenEreignisse(c, l, neuZeichnen, beimAbhaken) {
  $$('[data-id]', c).forEach((z) => {
    const e = l.eintraege.find((x) => x.id === z.dataset.id);
    if (!e) return;
    const cb = $('input[type=checkbox]', z);
    cb && cb.addEventListener('change', () => { if (beimAbhaken) beimAbhaken(e, cb.checked); else { e.erledigt = cb.checked; e.erledigtAm = cb.checked ? Date.now() : null; geaendert(l); neuZeichnen(); } });
    $$('[data-feld]', z).forEach((f) => {
      const ereignis = f.tagName === 'SELECT' || f.type === 'date' ? 'change' : 'input';
      f.addEventListener(ereignis, () => {
        const feld = f.dataset.feld;
        e[feld] = ['preis', 'tatsaechlich', 'menge'].includes(feld) && l.typ === 'kosten' ? (f.value.trim() === '' ? '' : zahl(f.value)) : (feld === 'preis' ? (f.value.trim() === '' ? '' : zahl(f.value)) : f.value);
        if (feld === 'abteilung') { D().gelernt[(e.text || '').toLowerCase().trim()] = f.value; }
        geaendert(l);
        if (f.dataset.neu !== undefined) neuZeichnen(); else if (l.typ === 'kosten' || (l.typ === 'einkauf' && feld === 'preis')) summenAktualisieren(l);
      });
      if (f.tagName === 'INPUT' && f.type === 'text') f.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); f.blur(); } });
    });
    const weg = $('.weg', z);
    weg && weg.addEventListener('click', () => { const i = l.eintraege.indexOf(e); l.eintraege.splice(i, 1); geaendert(l); neuZeichnen(); toast(`„${e.text || 'Punkt'}“ gelöscht`, { label: 'Rückgängig', tun: () => { l.eintraege.splice(i, 0, e); geaendert(l); neuZeichnen(); } }); });
    const stern = $('.stern', z);
    stern && stern.addEventListener('click', () => { e.prio = !e.prio; geaendert(l); neuZeichnen(); });
  });
}
let summenAktualisieren = () => {};

function fortschritt(l) {
  const n = l.eintraege.length, f = l.eintraege.filter((e) => e.erledigt).length;
  if (!n) return '';
  return `<div class="fortschritt"><span class="balken gross"><span style="width:${Math.round(f / n * 100)}%"></span></span><span>${f} von ${n} erledigt${f === n ? ' – fertig!' : ''}</span></div>`;
}

// ----- Checkliste / Packliste -----
function zeichneCheck(c, l) {
  const gruppen = [...new Set(l.eintraege.map((e) => e.kategorie || ''))];
  const mitGruppen = l.typ === 'packliste' || gruppen.some((g) => g);
  const zeile = (e) => `<li class="zeile ${e.erledigt ? 'erledigt' : ''}" data-id="${e.id}">
    <span class="griff" title="Verschieben">${sym('griff')}</span>
    <label class="haken"><input type="checkbox" ${e.erledigt ? 'checked' : ''} aria-label="Erledigt"><span></span></label>
    <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Text">
    <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`;
  const sortiert = (arr) => [...arr.filter((e) => !e.erledigt), ...arr.filter((e) => e.erledigt)];
  c.innerHTML = `${neuZeile(l, mitGruppen ? gruppenAuswahl(gruppen, letzteGruppe[l.id] ?? gruppen.filter(Boolean).slice(-1)[0] ?? '') : '')}
    ${fortschritt(l)}
    ${l.eintraege.length ? (mitGruppen ? gruppen.map((g) => {
      const es = l.eintraege.filter((e) => (e.kategorie || '') === g);
      const fertig = es.filter((e) => e.erledigt).length;
      return `<section class="gruppe"><h3>${esc(g || 'Ohne Gruppe')} <span class="zahl ${fertig === es.length ? 'fertig' : ''}">${fertig}/${es.length}</span></h3><ul class="zeilen">${sortiert(es).map(zeile).join('')}</ul></section>`;
    }).join('') : `<ul class="zeilen">${sortiert(l.eintraege).map(zeile).join('')}</ul>`) : `<div class="leer">Noch keine Punkte. Oben eintippen und Enter drücken.</div>`}
    ${l.typ === 'checkliste' && !mitGruppen && l.eintraege.length > 3 ? `<button type="button" class="text-btn" id="gruppen-an">+ In Gruppen einteilen</button>` : ''}`;
  const neu = () => zeichneCheck(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = eingabeText(f); if (!t) return;
    const kat = f.kategorie ? f.kategorie.value.trim() : '';
    if (f.kategorie) letzteGruppe[l.id] = kat;
    // mehrere Zeilen auf einmal einfügen (z. B. aus WhatsApp kopiert)
    for (const teil of t.split(/\n/).map((x) => x.replace(/^[-•*☐☑✓✔\s]+/, '').trim()).filter(Boolean)) l.eintraege.push(eintragNeu(l, teil, { kategorie: kat }));
    geaendert(l); neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  gruppenAuswahlBinden(c);
  $('#gruppen-an', c)?.addEventListener('click', () => { l.eintraege.forEach((e) => { e.kategorie = e.kategorie || 'Allgemein'; }); geaendert(l); neu(); });
  zeilenEreignisse(c, l, neu);
  ziehbar(c, l, neu);
}
const letzteGruppe = {};
// Mehrere Zeilen einfügen → jede Zeile wird ein Punkt
// Eingabezeile lesen; mehrere Zeilen (Einfügen, „Mehrere“) kommen über _zeilen, weil ein Eingabefeld keine Zeilenumbrüche hält
function eingabeText(f) { const t = (f.text._zeilen ?? f.text.value).trim(); f.text._zeilen = null; return t; }
function einfuegenMehrzeilig(c) {
  const inp = $('.neu-eingabe input[name=text]', c);
  mikroBinden(c, inp);
  $('[data-mehrere]', c)?.addEventListener('click', async () => {
    const l = finde(ansicht.id);
    const was = istTodo(l) ? 'Aufgabe' : l.typ === 'einkauf' ? 'Artikel' : 'Punkt';
    const extra = l.typ === 'todoplus' ? 'Das Datum aus der Eingabezeile gilt für alle. Aus Excel kopierte Zeilen werden auf die Spalten verteilt.' : l.typ === 'todo' ? 'Datum und Wiederholung aus der Eingabezeile gelten für alle.' : l.typ === 'einkauf' ? 'Menge vorne geht auch: „2 Milch“.' : 'Die Gruppe aus der Eingabezeile gilt für alle.';
    const { wert, form } = await dialog({ titel: 'Mehrere auf einmal', breit: true,
      inhalt: `<textarea name="zeilen" rows="14" class="mehrere-text" placeholder="Eine ${was} pro Zeile, z. B.\nUmzugskartons besorgen\nUmzugswagen mieten\nStrom ummelden"></textarea><p class="hinweis">Eine ${was} pro Zeile, beliebig viele. Auch aus Word, Excel oder WhatsApp einfügen. ${extra}</p>`,
      knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Alle hinzufügen', wert: true, primaer: true }] });
    if (!wert || !form.zeilen.value.trim()) return;
    const n = form.zeilen.value.split('\n').filter((z) => z.trim()).length;
    inp._zeilen = form.zeilen.value; inp.form.requestSubmit();
    toast(`${n} ${n === 1 ? was : was === 'Aufgabe' ? 'Aufgaben' : was === 'Artikel' ? 'Artikel' : 'Punkte'} hinzugefügt`);
  });
  // Tab statt Enter im Dialog nicht nötig; Strg+Enter schickt ab
  document.addEventListener('keydown', function strgEnter(ev) { const t = $('#dialog .mehrere-text'); if (!t) { document.removeEventListener('keydown', strgEnter); return; } if (ev.key === 'Enter' && ev.ctrlKey && document.activeElement === t) { ev.preventDefault(); t.form.requestSubmit(); } });
  inp.addEventListener('paste', (ev) => {
    const t = ev.clipboardData.getData('text');
    if (t.includes('\n')) { ev.preventDefault(); inp._zeilen = t; inp.form.requestSubmit(); }
  });
}

// ----- To-Do -----
function zeichneTodo(c, l) {
  const offen = l.eintraege.filter((e) => !e.erledigt).sort((a, b) => (a.faellig || '9999').localeCompare(b.faellig || '9999') || (b.prio - a.prio));
  const erledigt = l.eintraege.filter((e) => e.erledigt).sort((a, b) => (b.erledigtAm || 0) - (a.erledigtAm || 0));
  const liste = todoFilter === 'offen' ? offen : todoFilter === 'erledigt' ? erledigt : [...offen, ...erledigt];
  const zeile = (e) => {
    const t = e.faellig ? tageBis(e.faellig) : null;
    const st = e.erledigt ? '' : dringlichkeit(e.faellig);
    return `<li class="zeile todo ${e.erledigt ? 'erledigt' : ''} ${st ? 'd-' + st : ''}" data-id="${e.id}">
    <label class="haken"><input type="checkbox" ${e.erledigt ? 'checked' : ''} aria-label="Erledigt"><span></span></label>
    <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Text">
    <span class="todo-meta">
      ${e.faellig ? `<span class="faellig ${st}" title="${datumKurz(e.faellig)}">${relativ(e.faellig)}</span>` : ''}
      <label class="datum-btn icon-btn klein" title="${e.faellig ? 'Fällig am ' + datumKurz(e.faellig) : 'Datum setzen'}">${sym('todo')}<input type="date" data-feld="faellig" data-neu value="${esc(e.faellig || '')}" aria-label="Fällig am"></label>
      <select data-feld="wiederholung" data-neu title="Wiederholung" aria-label="Wiederholung" class="${e.wiederholung ? 'an' : ''}">${Object.entries(WIEDERHOLUNG).map(([k, v]) => `<option value="${k}" ${e.wiederholung === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      ${e.erinnerung && !e.erledigt ? `<span class="erinnerung-zeit" title="Erinnerung">${sym('glocke')}${esc(erinnerungKurz(e.erinnerung))}</span>` : ''}
      <button type="button" class="icon-btn klein glocke ${e.erinnerung ? 'an' : ''}" title="Erinnerung">${sym('glocke')}</button>
      <button type="button" class="icon-btn klein stern ${e.prio ? 'an' : ''}" title="Wichtig">${sym('stern')}</button>
    </span>
    <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`;
  };
  c.innerHTML = `${neuZeile(l, `<input type="date" name="faellig" aria-label="Fällig am" title="Fällig am">
      <select name="wiederholung" aria-label="Wiederholung" title="Wiederholung">${Object.entries(WIEDERHOLUNG).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`, 'Neue Aufgabe …')}
    <div class="tabs">${[['offen', `Offen (${offen.length})`], ['erledigt', `Erledigt (${erledigt.length})`], ['alle', 'Alle']].map(([k, t]) => `<button type="button" data-tab="${k}" class="${todoFilter === k ? 'aktiv' : ''}">${t}</button>`).join('')}
      <span class="legende" title="Farbe nach Fälligkeit">${Object.entries(DRINGLICHKEIT).map(([k, v]) => `<span class="faellig ${k}">${v}</span>`).join('')}</span></div>
    ${liste.length ? `<ul class="zeilen">${liste.map(zeile).join('')}</ul>` : `<div class="leer">${todoFilter === 'offen' ? 'Nichts offen. 🎉' : 'Noch nichts.'}</div>`}`;
  const neu = () => zeichneTodo(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = eingabeText(f); if (!t) return;
    for (const teil of t.split(/\n/).map((x) => x.replace(/^[-•*☐☑\s]+/, '').trim()).filter(Boolean))
      l.eintraege.push(eintragNeu(l, teil, { faellig: f.faellig.value || (f.wiederholung.value ? heuteISO() : ''), wiederholung: f.wiederholung.value }));
    geaendert(l); todoFilter = 'offen'; neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  $$('.datum-btn input', c).forEach((i) => i.addEventListener('click', (ev) => { try { ev.preventDefault(); i.showPicker(); } catch {} }));
  $$('[data-tab]', c).forEach((b) => b.addEventListener('click', () => { todoFilter = b.dataset.tab; neu(); }));
  $$('.glocke', c).forEach((b) => b.addEventListener('click', () => erinnerungSetzen(l, l.eintraege.find((x) => x.id === b.closest('[data-id]').dataset.id), neu)));
  zeilenEreignisse(c, l, neu, (e, an) => {
    if (an) abhakenTodo(l, e); else { e.erledigt = false; e.erledigtAm = null; geaendert(l); neu(); }
  });
}

// ----- Einkaufsliste -----
function zeichneEinkauf(c, l) {
  const offen = l.eintraege.filter((e) => !e.erledigt);
  const imWagen = l.eintraege.filter((e) => e.erledigt);
  const summe = l.eintraege.reduce((s, e) => s + (Number(e.preis) || 0), 0);
  const zeile = (e) => `<li class="zeile einkauf ${e.erledigt ? 'erledigt' : ''}" data-id="${e.id}">
    <label class="haken rund"><input type="checkbox" ${e.erledigt ? 'checked' : ''} aria-label="Gekauft"><span></span></label>
    <input type="text" class="menge" data-feld="menge" value="${esc(e.menge || '')}" placeholder="Menge" aria-label="Menge">
    <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Artikel">
    ${l.preise ? `<input type="text" class="preis" inputmode="decimal" data-feld="preis" value="${esc(geldText(e.preis))}" placeholder="€" aria-label="Preis">` : ''}
    <select class="abteilung" data-feld="abteilung" data-neu title="Abteilung" aria-label="Abteilung">${ABTEILUNGEN.map((a) => `<option ${a.name === e.abteilung ? 'selected' : ''}>${a.name}</option>`).join('')}</select>
    <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`;
  const vorschlaege = Object.keys(D().gelernt).concat(...aktive().filter((x) => x.typ === 'einkauf').map((x) => x.eintraege.map((e) => e.text)));
  c.innerHTML = `${neuZeile(l, '', 'Was brauchst du? z. B. „2 Milch“')}
    <datalist id="einkauf-vorschlaege">${[...new Set(vorschlaege.map((v) => v && v[0].toUpperCase() + v.slice(1)))].filter(Boolean).slice(0, 300).map((v) => `<option value="${esc(v)}">`).join('')}</datalist>
    ${l.eintraege.length ? '' : `<div class="leer">Noch leer. Tipp: Menge vorne schreiben („3 Äpfel“, „1 kg Mehl“), die Abteilung errate ich.</div>`}
    ${ABTEILUNGEN.map((a) => { const es = offen.filter((e) => (e.abteilung || 'Sonstiges') === a.name); return es.length ? `<section class="gruppe"><h3>${a.name} <span class="zahl">${es.length}</span></h3><ul class="zeilen">${es.map(zeile).join('')}</ul></section>` : ''; }).join('')}
    ${offen.length === 0 && imWagen.length ? `<div class="fertig-meldung">Alles im Wagen. ✓</div>` : ''}
    ${imWagen.length ? `<section class="gruppe im-wagen"><h3>Im Wagen <span class="zahl">${imWagen.length}</span><button type="button" class="text-btn" id="gekaufte-weg">Gekaufte entfernen</button></h3><ul class="zeilen">${imWagen.map(zeile).join('')}</ul></section>` : ''}
    ${l.preise ? `<div class="summe-zeile">Summe <b id="einkauf-summe">${euro(summe)}</b></div>` : ''}`;
  const neu = () => zeichneEinkauf(c, l);
  summenAktualisieren = (li) => { const s = $('#einkauf-summe'); if (s) s.textContent = euro(li.eintraege.reduce((x, e) => x + (Number(e.preis) || 0), 0)); };
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const t = eingabeText(ev.currentTarget); if (!t) return;
    for (const teil of t.split(/\n|,(?=\s*\D)/).map((x) => x.replace(/^[-•*☐☑\s]+/, '').trim()).filter(Boolean)) {
      const neuE = eintragNeu(l, teil);
      const da = l.eintraege.find((e) => !e.erledigt && e.text.toLowerCase() === neuE.text.toLowerCase());
      if (da) { toast(`„${da.text}“ steht schon auf der Liste`); continue; }
      // war schon gekauft → wieder auf die Liste
      const gekauft = l.eintraege.find((e) => e.erledigt && e.text.toLowerCase() === neuE.text.toLowerCase());
      if (gekauft) { gekauft.erledigt = false; gekauft.menge = neuE.menge || gekauft.menge; continue; }
      l.eintraege.push(neuE);
    }
    geaendert(l); neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  $('#gekaufte-weg', c)?.addEventListener('click', () => mitRueckgaengig('Gekaufte entfernt', () => { l.eintraege = l.eintraege.filter((e) => !e.erledigt); l.geaendert = Date.now(); }));
  zeilenEreignisse(c, l, neu);
}

// ----- Kostenrechner -----
function kostenSummen(l) {
  let geplant = 0, voraussichtlich = 0, bezahlt = 0; const jeKat = {};
  for (const e of l.eintraege) {
    const g = (Number(e.menge) || 0) * (Number(e.preis) || 0);
    const t = e.tatsaechlich === '' || e.tatsaechlich === undefined || isNaN(e.tatsaechlich) ? null : Number(e.tatsaechlich);
    const v = t ?? g;
    geplant += g; voraussichtlich += v; if (e.bezahlt) bezahlt += v;
    const k = e.kategorie || 'Sonstiges';
    jeKat[k] = jeKat[k] || { geplant: 0, voraussichtlich: 0 };
    jeKat[k].geplant += g; jeKat[k].voraussichtlich += v;
  }
  return { geplant, voraussichtlich, bezahlt, jeKat };
}
function zeichneKosten(c, l) {
  const kats = [...new Set([...KOSTEN_KATEGORIEN, ...l.eintraege.map((e) => e.kategorie).filter(Boolean)])];
  const zeile = (e) => `<div class="k-zeile ${e.bezahlt ? 'bezahlt' : ''}" data-id="${e.id}">
      <span class="griff" title="Verschieben">${sym('griff')}</span>
      <input type="text" class="k-posten" data-feld="text" value="${esc(e.text)}" placeholder="Posten" aria-label="Posten">
      <select data-feld="kategorie" data-neu aria-label="Kategorie">${kats.map((k) => `<option ${k === e.kategorie ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <input type="text" class="zahlfeld" inputmode="decimal" data-feld="menge" value="${esc(zahlText(e.menge))}" aria-label="Menge">
      <input type="text" class="k-einheit" data-feld="einheit" value="${esc(e.einheit || '')}" aria-label="Einheit" list="einheiten">
      <input type="text" class="zahlfeld" inputmode="decimal" data-feld="preis" value="${esc(geldText(e.preis))}" placeholder="0,00" aria-label="Einzelpreis">
      <span class="k-geplant" data-geplant>${euro((Number(e.menge) || 0) * (Number(e.preis) || 0))}</span>
      <input type="text" class="zahlfeld" inputmode="decimal" data-feld="tatsaechlich" value="${esc(geldText(e.tatsaechlich))}" placeholder="–" aria-label="Tatsächlich">
      <label class="haken" title="Bezahlt"><input type="checkbox" ${e.bezahlt ? 'checked' : ''} aria-label="Bezahlt"><span></span></label>
      <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button>
    </div>`;
  c.innerHTML = `
    <div class="k-uebersicht" id="k-uebersicht"></div>
    <div class="k-tabelle">
      <div class="k-zeile k-kopf"><span></span><span>Posten</span><span>Kategorie</span><span class="r">Menge</span><span>Einheit</span><span class="r">Einzelpreis</span><span class="r">Geplant</span><span class="r">Tatsächlich</span><span title="Bezahlt">Bez.</span><span></span></div>
      <div class="k-zeilen">${l.eintraege.map(zeile).join('')}</div>
      <datalist id="einheiten">${['Stk.', 'm²', 'm', 'lfm', 'm³', 'kg', 'Sack', 'Eimer', 'l', 'Std.', 'Tag', 'Pauschal', 'Paket', 'Rolle'].map((x) => `<option value="${x}">`).join('')}</datalist>
    </div>
    ${neuZeile(l, `<select name="kategorie" aria-label="Kategorie">${kats.map((k) => `<option>${esc(k)}</option>`).join('')}</select>
      <input name="menge" class="zahlfeld" inputmode="decimal" placeholder="Menge" aria-label="Menge" value="1">
      <input name="einheit" class="k-einheit" placeholder="Einheit" list="einheiten" aria-label="Einheit">
      <input name="preis" class="zahlfeld" inputmode="decimal" placeholder="Preis €" aria-label="Einzelpreis">`, 'Neuer Posten, z. B. Fliesen')}
    <div class="k-einstellungen">
      <label class="schalter"><input type="checkbox" id="k-mwst-an" ${l.mitMwst ? 'checked' : ''}> Preise enthalten MwSt.</label>
      <label class="feld inline">Satz <input id="k-mwst" class="zahlfeld" inputmode="decimal" value="${esc(zahlText(l.mwst ?? 19))}"> %</label>
      <span class="hinweis">Geplant = Menge × Einzelpreis. Wenn „Tatsächlich“ ausgefüllt ist, zählt dieser Betrag.</span>
    </div>`;
  summenAktualisieren = (li) => {
    const s = kostenSummen(li);
    const rest = (Number(li.budget) || 0) - s.voraussichtlich;
    const anteil = li.budget ? Math.min(1, s.voraussichtlich / li.budget) : 0;
    const mwstSatz = Number(li.mwst) || 0;
    const mwst = li.mitMwst ? s.voraussichtlich - s.voraussichtlich / (1 + mwstSatz / 100) : s.voraussichtlich * mwstSatz / 100;
    $('#k-uebersicht').innerHTML = `
      <label class="k-kachel budget"><span>Budget</span><input id="k-budget" inputmode="decimal" value="${esc(li.budget ? geldText(li.budget) : "")}" placeholder="0,00 €"></label>
      <div class="k-kachel"><span>Voraussichtlich</span><b>${euro(s.voraussichtlich)}</b><small>geplant ${euro(s.geplant)}</small></div>
      <div class="k-kachel"><span>Bezahlt</span><b>${euro(s.bezahlt)}</b><small>offen ${euro(s.voraussichtlich - s.bezahlt)}</small></div>
      <div class="k-kachel ${li.budget && rest < 0 ? 'warn' : ''}"><span>${rest < 0 ? 'Über Budget' : 'Rest'}</span><b>${li.budget ? euro(Math.abs(rest)) : '–'}</b><small>${li.mitMwst ? 'darin' : 'zzgl.'} MwSt. ${euro(mwst)}</small></div>
      ${li.budget ? `<div class="k-balken"><span class="balken gross ${rest < 0 ? 'warn' : ''}"><span style="width:${Math.round(anteil * 100)}%"></span></span><span>${Math.round(s.voraussichtlich / li.budget * 100)} % vom Budget</span></div>` : ''}
      <div class="k-kats">${Object.entries(s.jeKat).filter(([, v]) => v.voraussichtlich || v.geplant).map(([k, v]) => `<span><b>${esc(k)}</b> ${euro(v.voraussichtlich)}</span>`).join('')}</div>`;
    const b = $('#k-budget');
    b.addEventListener('change', () => { li.budget = b.value.trim() === '' ? 0 : zahl(b.value) || 0; geaendert(li); summenAktualisieren(li); });
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') b.blur(); });
    $$('.k-zeilen [data-id]', c).forEach((z) => { const e = li.eintraege.find((x) => x.id === z.dataset.id); if (e) $('[data-geplant]', z).textContent = euro((Number(e.menge) || 0) * (Number(e.preis) || 0)); });
  };
  summenAktualisieren(l);
  const neu = () => zeichneKosten(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = f.text.value.trim(); if (!t) return;
    l.eintraege.push(eintragNeu(l, t, { kategorie: f.kategorie.value, menge: zahl(f.menge.value) || 1, einheit: f.einheit.value.trim() || 'Stk.', preis: f.preis.value.trim() === '' ? '' : zahl(f.preis.value) }));
    geaendert(l); neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  $('#k-mwst-an', c).addEventListener('change', (e) => { l.mitMwst = e.target.checked; geaendert(l); summenAktualisieren(l); });
  $('#k-mwst', c).addEventListener('input', (e) => { l.mwst = zahl(e.target.value) || 0; geaendert(l); summenAktualisieren(l); });
  zeilenEreignisse(c, l, neu, (e, an) => { e.bezahlt = an; geaendert(l); neu(); });
  ziehbar(c, l, neu);
}

// ----- Notiz -----
function zeichneNotiz(c, l) {
  c.innerHTML = '<div class="notiz-bereich"></div>';
  notizEditor($('.notiz-bereich', c), l);
}
// Textfeld mit Rechnen („42 m² × 28 € =“ rechnet beim Tippen von =) und Mikrofon
function notizEditor(el, l) {
  el.innerHTML = `<div class="notiz-leiste">${mikroKnopf(true)}<span class="notiz-tipp">${sym('rechnen')} Rechnen: z. B. <code>42 m² × 28 € =</code> · <code>1000 + 19 % =</code> · <code>Summe =</code></span></div>
    <textarea id="notiz-text" placeholder="Hier schreiben …" spellcheck="true">${esc(l.text || '')}</textarea>
    <div class="rechen" id="rechen" hidden></div>
    <div class="notiz-fuss"><span id="notiz-info"></span></div>`;
  const t = $('#notiz-text', el);
  const info = () => { const w = (t.value.match(/\S+/g) || []).length; $('#notiz-info').textContent = `${w} ${w === 1 ? 'Wort' : 'Wörter'} · zuletzt geändert ${new Date(l.geaendert).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}`; };
  const hoehe = () => { t.style.height = 'auto'; t.style.height = Math.max(window.innerHeight * 0.45, t.scrollHeight + 4) + 'px'; };
  const rechnen = () => {
    const r = Rechner.notiz(t.value);
    const box = $('#rechen', el);
    box.hidden = !r.length;
    if (!r.length) return;
    const einzeln = r.filter((x) => !x.summe);
    const alle = einzeln.reduce((x, y) => x + y.v, 0);
    box.innerHTML = `<div class="rechen-kopf">${sym('rechnen')}<b>Rechnungen</b><button type="button" class="text-btn" id="rechen-einsetzen" title="Hinter jede Rechnung „= Ergebnis“ schreiben">Ergebnisse in den Text schreiben</button></div>
      <ul>${r.map((x) => `<li class="${x.summe ? 'summe' : ''}"><span>${esc(x.zeile.replace(/=\s*[-\d.,\s€]*$/, '').trim())}</span><b>${Rechner.format(x.v, x.euro)}</b></li>`).join('')}</ul>
      ${einzeln.length > 1 && !r.some((x) => x.summe) ? `<div class="rechen-alle">Alle Ergebnisse zusammen <b>${Rechner.format(alle, einzeln.some((x) => x.euro))}</b></div>` : ''}`;
    $('#rechen-einsetzen', box).addEventListener('click', () => {
      const zeilen = t.value.split('\n');
      for (const x of r) zeilen[x.i] = zeilen[x.i].replace(/\s*=\s*[-\d.,\s€]*$/, '') + ' = ' + Rechner.format(x.v, x.euro);
      t.value = zeilen.join('\n'); l.text = t.value; geaendert(l); rechnen(); hoehe();
    });
  };
  t.addEventListener('input', (ev) => {
    // „=“ am Zeilenende getippt → Ergebnis gleich dahinter schreiben
    if (ev.inputType === 'insertText' && ev.data === '=') {
      const pos = t.selectionStart;
      const nachher = t.value.slice(pos);
      if (!nachher || nachher.startsWith('\n')) {
        const i = t.value.slice(0, pos).split('\n').length - 1;
        const x = Rechner.notiz(t.value).find((y) => y.i === i);
        if (x) { const einf = ' ' + Rechner.format(x.v, x.euro); t.setRangeText(einf, pos, pos, 'end'); }
      }
    }
    l.text = t.value; geaendert(l); info(); hoehe(); rechnen();
  });
  mikroBinden(el, t);
  info(); rechnen(); requestAnimationFrame(hoehe);
}

// ----- Notiz++ (Text mit Anhängen) -----
const groesseText = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB');
const endung = (n) => ((/\.([a-z0-9]{1,5})$/i.exec(n) || [])[1] || '?').toUpperCase();
const DATEI_ART = { PDF: 'pdf', DOC: 'word', DOCX: 'word', ODT: 'word', RTF: 'word', XLS: 'excel', XLSX: 'excel', XLSM: 'excel', CSV: 'excel', ODS: 'excel', TXT: 'text', MD: 'text', LOG: 'text',
  PNG: 'bild', JPG: 'bild', JPEG: 'bild', GIF: 'bild', WEBP: 'bild', HEIC: 'bild', PPT: 'folie', PPTX: 'folie', ZIP: 'zip' };
function zeichneNotizPlus(c, l) {
  l.anhaenge = l.anhaenge || [];
  c.innerHTML = `<div class="np">
    <div class="np-text notiz-bereich"></div>
    <aside class="np-anhaenge" id="np-anhaenge"></aside>
    <input type="file" id="np-datei" multiple hidden>
  </div>`;
  notizEditor($('.np-text', c), l);
  $('#np-datei', c).addEventListener('change', (e) => { const fs = [...e.target.files]; e.target.value = ''; anhaengeHinzufuegen(l, fs); });
  anhaengeZeichnen(l);
}
function anhaengeZeichnen(l) {
  const el = $('#np-anhaenge'); if (!el) return;
  const as = l.anhaenge || [];
  el.innerHTML = `<div class="np-kopf"><h3>${sym('anhang')} Anhänge <span class="zahl">${as.length}</span></h3>
      <button type="button" class="haupt klein" id="np-dazu">${sym('plus')} Datei anhängen</button></div>
    ${as.length ? `<ul class="np-liste">${as.map((a) => `<li data-a="${a.id}">
      <button type="button" class="np-datei" data-oeffnen title="Öffnen">
        <span class="np-art art-${DATEI_ART[endung(a.name)] || 'sonst'}">${esc(endung(a.name))}</span>
        <span class="np-name"><b>${esc(a.name)}</b><small>${groesseText(a.groesse || 0)} · ${new Date(a.hinzugefuegt).toLocaleDateString('de-DE')}</small></span></button>
      <span class="np-knoepfe">
        <button type="button" class="icon-btn klein" data-laden title="Herunterladen / speichern unter">${sym('export')}</button>
        ${Anhaenge.amPC ? `<button type="button" class="icon-btn klein" data-ordner title="Im Ordner zeigen">${sym('ordner')}</button>` : ''}
        <button type="button" class="icon-btn klein weg" data-weg title="Anhang löschen">${sym('x')}</button></span></li>`).join('')}</ul>` : ''}
    <label class="np-ablage" for="np-datei">${sym('anhang')}<span><b>Dateien hierher ziehen</b> oder klicken<br><small>PDF, Word, Excel, TXT, Bilder … ${Anhaenge.amPC ? '– Öffnen startet das passende Programm, Änderungen bleiben gespeichert' : ''}</small></span></label>`;
  $('#np-dazu', el).addEventListener('click', () => $('#np-datei').click());
  const ablage = $('.np-ablage', el);
  ablage.addEventListener('dragover', (e) => { e.preventDefault(); ablage.classList.add('drueber'); });
  ablage.addEventListener('dragleave', () => ablage.classList.remove('drueber'));
  $$('[data-a]', el).forEach((li) => {
    const a = as.find((x) => x.id === li.dataset.a);
    $('[data-oeffnen]', li).addEventListener('click', async () => { if (!(await Anhaenge.oeffnen(a))) toast('Datei nicht gefunden'); else if (Anhaenge.amPC) toast(`„${a.name}“ wird geöffnet …`); });
    $('[data-laden]', li).addEventListener('click', async () => { const b = await Anhaenge.laden(a.id); if (b) herunterladen(b, a.name); else toast('Datei nicht gefunden'); });
    $('[data-ordner]', li)?.addEventListener('click', () => Anhaenge.imOrdner(a.id));
    $('[data-weg]', li).addEventListener('click', async () => {
      if (!(await bestaetigen('Anhang löschen?', `„${a.name}“ wird aus dieser Notiz gelöscht. Das kann nicht rückgängig gemacht werden.`))) return;
      await Anhaenge.loeschen(a.id);
      l.anhaenge = l.anhaenge.filter((x) => x !== a); geaendert(l); anhaengeZeichnen(l);
    });
  });
}
async function anhaengeHinzufuegen(l, dateien) {
  if (!dateien.length) return;
  l.anhaenge = l.anhaenge || [];
  toast(dateien.length === 1 ? `„${dateien[0].name}“ wird angehängt …` : `${dateien.length} Dateien werden angehängt …`);
  let ok = 0;
  for (const f of dateien) {
    const id = uid();
    try {
      await Anhaenge.speichern(id, f, f.name);
      l.anhaenge.push({ id, name: f.name, typ: f.type || '', groesse: f.size, hinzugefuegt: Date.now() });
      ok++;
    } catch (e) { toast(`„${f.name}“: ${e.message}`); }
  }
  geaendert(l); anhaengeZeichnen(l);
  if (ok) toast(ok === 1 ? 'Angehängt' : `${ok} Dateien angehängt`);
}

// Gruppe wählen (Packliste/Checkliste): echte Auswahl statt Vorschlagsliste, mit „Neue Gruppe …“
function gruppenAuswahl(gruppen, aktiv) {
  const alle = [...new Set(gruppen.filter(Boolean))];
  if (aktiv && !alle.includes(aktiv)) alle.push(aktiv);
  return `<select name="kategorie" class="neu-kategorie" aria-label="Gruppe" title="Gruppe">
    ${alle.map((g) => `<option value="${esc(g)}" ${g === aktiv ? 'selected' : ''}>${esc(g)}</option>`).join('')}
    <option value="" ${!aktiv ? 'selected' : ''}>Ohne Gruppe</option>
    <option value="__neu">+ Neue Gruppe …</option></select>`;
}
function gruppenAuswahlBinden(c) {
  const s = $('select.neu-kategorie', c); if (!s) return;
  let vorher = s.value;
  s.addEventListener('change', async () => {
    if (s.value !== '__neu') { vorher = s.value; $('.neu-eingabe input[name=text]', c)?.focus(); return; }
    const { wert, form } = await dialog({ titel: 'Neue Gruppe', inhalt: '<label class="feld">Name<input name="name" placeholder="z. B. Strand, Werkzeug, Kinder" autocomplete="off"></label>', knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Anlegen', wert: true, primaer: true }] });
    const name = wert ? form.name.value.trim() : '';
    if (!name) { s.value = vorher; return; }
    if (![...s.options].some((o) => o.value === name)) s.add(new Option(name, name), s.options[s.options.length - 2]);
    s.value = vorher = name;
    $('.neu-eingabe input[name=text]', c)?.focus();
  });
}

// ----- Materialrechner -----
function materialWerte(e) {
  const w = {};
  for (const [k, , , def] of MATERIAL[e.art].felder) { const v = Rechner.wert(e.w?.[k]); w[k] = isNaN(v) ? (def === '' ? NaN : def) : v; }
  return w;
}
function materialErgebnis(e) {
  const w = materialWerte(e);
  const pflicht = MATERIAL[e.art].felder[0][0];
  if (!(w[pflicht] > 0)) return null;
  if (isNaN(w.preis)) w.preis = 0;
  for (const v of Object.values(w)) if (isNaN(v) || v < 0) return null;
  const r = MATERIAL[e.art].rechne(w);
  return isFinite(r.haupt[0]) ? r : null;
}
function zeichneMaterial(c, l) {
  const karte = (e) => {
    const m = MATERIAL[e.art];
    return `<section class="m-karte" data-id="${e.id}">
      <div class="m-kopf"><span class="m-art">${esc(m.name)}</span><input class="m-titel" data-titel value="${esc(e.titel || '')}" placeholder="wofür? z. B. Bad Boden" aria-label="Bezeichnung">
        <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></div>
      <div class="m-felder">${m.felder.map(([k, label, einheit, def]) => `<label><span>${label}</span><span class="m-eingabe"><input inputmode="decimal" data-w="${k}" value="${esc(e.w?.[k] ?? '')}" placeholder="${def === '' ? '' : zahlText(def)}"><small>${einheit}</small></span></label>`).join('')}</div>
      <div class="m-ergebnis" data-ergebnis></div>
    </section>`;
  };
  c.innerHTML = `<div class="m-neu"><span>Hinzufügen:</span>${Object.entries(MATERIAL).map(([k, m]) => `<button type="button" class="leise klein" data-art="${k}">${sym('plus')} ${m.name}</button>`).join('')}</div>
    <p class="hinweis">Felder rechnen mit: z. B. Fläche <code>4,2 * 3,5 + 2,1 * 1,8</code>. Leere Felder nehmen den grauen Vorschlag.</p>
    ${l.eintraege.length ? `<div class="m-karten">${l.eintraege.map(karte).join('')}</div>` : '<div class="leer">Oben auswählen, was du berechnen willst, z. B. Fliesen oder Wandfarbe.</div>'}
    <div class="m-summe" id="m-summe"></div>`;
  const neu = () => zeichneMaterial(c, l);
  const ergebnis = (e, el) => {
    const r = materialErgebnis(e);
    el.innerHTML = r ? `<div class="m-haupt"><b>${zahlText(r.haupt[0])}</b> ${r.haupt[1]}</div>
      <div class="m-zeilen">${r.zeilen.map(([t, v, ei]) => `<span>${t}: <b>${zahlText(Math.round(v * 100) / 100)} ${ei}</b></span>`).join('')}${r.kosten ? `<span>Kosten: <b>${euro(r.kosten)}</b></span>` : ''}</div>
      <button type="button" class="text-btn" data-kosten>→ in den Kostenrechner</button>` : `<div class="m-leer">${MATERIAL[e.art].felder[0][1]} eingeben</div>`;
    $('[data-kosten]', el)?.addEventListener('click', () => inKosten(l, [e]));
  };
  const summe = () => {
    const g = l.eintraege.reduce((x, e) => x + (materialErgebnis(e)?.kosten || 0), 0);
    $('#m-summe', c).innerHTML = l.eintraege.length ? `<span>Materialkosten gesamt <b>${euro(g)}</b></span><button type="button" class="haupt klein" id="m-alle">Alles in den Kostenrechner</button>` : '';
    $('#m-alle', c)?.addEventListener('click', () => inKosten(l, l.eintraege.filter((e) => materialErgebnis(e))));
  };
  $$('[data-art]', c).forEach((b) => b.addEventListener('click', () => {
    const e = { id: uid(), art: b.dataset.art, titel: '', w: {} };
    l.eintraege.push(e); geaendert(l); neu();
    $(`[data-id="${e.id}"] [data-w]`, c)?.focus();
  }));
  $$('.m-karte', c).forEach((k) => {
    const e = l.eintraege.find((x) => x.id === k.dataset.id);
    ergebnis(e, $('[data-ergebnis]', k));
    $$('[data-w]', k).forEach((i) => i.addEventListener('input', () => { e.w = e.w || {}; e.w[i.dataset.w] = i.value; geaendert(l); ergebnis(e, $('[data-ergebnis]', k)); summe(); }));
    $('[data-titel]', k).addEventListener('input', (ev) => { e.titel = ev.target.value; geaendert(l); });
    $('.weg', k).addEventListener('click', () => { const i = l.eintraege.indexOf(e); l.eintraege.splice(i, 1); geaendert(l); neu(); toast(`${MATERIAL[e.art].name} gelöscht`, { label: 'Rückgängig', tun: () => { l.eintraege.splice(i, 0, e); geaendert(l); neu(); } }); });
  });
  summe();
}
async function inKosten(quelle, eintraege) {
  if (!eintraege.length) { toast('Noch nichts berechnet'); return; }
  const ziele = aktive().filter((x) => x.typ === 'kosten');
  const { wert, form } = await dialog({ titel: 'In den Kostenrechner übernehmen', inhalt: `<p>${eintraege.length === 1 ? '1 Position' : eintraege.length + ' Positionen'} als Posten übernehmen.</p>
      <label class="feld">Kostenrechner<select name="ziel">${ziele.map((z) => `<option value="${z.id}">${esc(z.titel)}</option>`).join('')}<option value="neu">+ Neuen Kostenrechner „${esc(quelle.titel)}“ anlegen</option></select></label>
      <label class="feld">Kategorie<select name="kat">${KOSTEN_KATEGORIEN.map((k) => `<option>${k}</option>`).join('')}</select></label>`,
    knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Übernehmen', wert: true, primaer: true }] });
  if (!wert) return;
  const ziel = form.ziel.value === 'neu' ? neueListe('kosten', quelle.titel) : finde(form.ziel.value);
  for (const e of eintraege) {
    const r = materialErgebnis(e);
    ziel.eintraege.push({ id: uid(), text: MATERIAL[e.art].name + (e.titel ? ' – ' + e.titel : ''), kategorie: form.kat.value, menge: r.posten.menge, einheit: r.posten.einheit, preis: Math.round(r.posten.preis * 100) / 100 || '', tatsaechlich: '', bezahlt: false });
  }
  geaendert(ziel);
  toast(`Übernommen in „${ziel.titel}“`, { label: 'Öffnen', tun: () => oeffnen(ziel.id) });
}

// ----- Erinnerungen (To-do) -----
const lokalISO = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
function erinnerungKurz(iso) {
  const d = new Date(iso); const t = tageBis(iso.slice(0, 10));
  const tag = t === 0 ? 'heute' : t === 1 ? 'morgen' : d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return `${tag} ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
}
function erinnerungWeiter(e, altFaellig) {
  if (!e.erinnerung) return;
  const tage = tageBis(e.faellig) - tageBis(altFaellig);
  const d = new Date(e.erinnerung); d.setDate(d.getDate() + tage);
  e.erinnerung = lokalISO(d);
}
async function erinnerungSetzen(l, e, nachher) {
  const jetzt = new Date();
  const um = (tagPlus, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + tagPlus); d.setHours(h, m, 0, 0); return lokalISO(d); };
  const am = (iso, h) => iso ? lokalISO(new Date(iso + `T${String(h).padStart(2, '0')}:00`)) : null;
  const schnell = [['In 1 Stunde', lokalISO(new Date(jetzt.getTime() + 36e5))], ['Heute 18:00', um(0, 18)], ['Morgen 9:00', um(1, 9)], ...(e.faellig ? [['Am Fälligkeitstag 9:00', am(e.faellig, 9)], ['Einen Tag vorher 18:00', lokalISO(new Date(new Date(e.faellig + 'T18:00').getTime() - 864e5))]] : [])];
  const p = dialog({ titel: 'Erinnerung', inhalt: `<p><b>${esc(e.text)}</b></p>
      <div class="schnellwahl">${schnell.map(([t, v]) => `<button type="button" class="leise klein" data-zeit="${v}">${t}</button>`).join('')}</div>
      <label class="feld">Datum und Uhrzeit<input type="datetime-local" name="zeit" value="${esc(e.erinnerung || um(1, 9))}"></label>
      <p class="hinweis">${Anhaenge.amPC ? 'Windows zeigt zur Zeit eine Meldung – auch wenn MultiNote geschlossen ist (der PC muss an sein).' : 'Meldungen kommen nur am PC (MultiNote-App), nicht auf dem Handy.'}</p>`,
    knoepfe: [...(e.erinnerung ? [{ label: 'Entfernen', wert: 'weg', gefahr: true }] : []), { label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
  $$('#dialog [data-zeit]').forEach((b) => b.addEventListener('click', () => { $('#dialog [name=zeit]').value = b.dataset.zeit; $('#dialog form').requestSubmit(); }));
  const { wert, form } = await p;
  if (wert === 'weg') { e.erinnerung = ''; geaendert(l); nachher(); toast('Erinnerung entfernt'); return; }
  if (!wert || !form.zeit.value) return;
  e.erinnerung = form.zeit.value.slice(0, 16);
  geaendert(l); nachher();
  toast(`Erinnerung: ${erinnerungKurz(e.erinnerung)}`);
}

// ----- Drucken / als PDF -----
function drucken(l) {
  let d = $('#druck');
  if (!d) { d = document.createElement('div'); d.id = 'druck'; document.body.appendChild(d); }
  const kopf = `<h1>${esc(l.titel)}</h1><p class="druck-stand">${TYPEN[l.typ].name} · Stand ${new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}</p>`;
  let inhalt = '';
  if (l.typ === 'kosten') {
    const sm = kostenSummen(l);
    inhalt = `<table><thead><tr><th>Posten</th><th>Kategorie</th><th class="r">Menge</th><th>Einheit</th><th class="r">Einzelpreis</th><th class="r">Betrag</th><th>bezahlt</th></tr></thead><tbody>${l.eintraege.map((e) => {
      const g = (Number(e.menge) || 0) * (Number(e.preis) || 0); const t = e.tatsaechlich === '' || e.tatsaechlich === undefined ? null : Number(e.tatsaechlich);
      return `<tr><td>${esc(e.text)}</td><td>${esc(e.kategorie || '')}</td><td class="r">${zahlText(e.menge)}</td><td>${esc(e.einheit || '')}</td><td class="r">${e.preis === '' ? '' : euro(e.preis)}</td><td class="r">${euro(t ?? g)}</td><td>${e.bezahlt ? '✓' : ''}</td></tr>`;
    }).join('')}</tbody><tfoot><tr><td colspan="5">Summe</td><td class="r">${euro(sm.voraussichtlich)}</td><td></td></tr>${l.budget ? `<tr><td colspan="5">Budget</td><td class="r">${euro(l.budget)}</td><td></td></tr>` : ''}</tfoot></table>`;
  } else if (l.typ === 'todoplus') {
    inhalt = druckTodoPlus(l);
  } else if (l.typ === 'notiz' || l.typ === 'notizplus') {
    inhalt = `<div class="druck-text">${esc(l.text || '')}</div>${(l.anhaenge || []).length ? `<h3>Anhänge</h3><ul>${l.anhaenge.map((a) => `<li>${esc(a.name)}</li>`).join('')}</ul>` : ''}`;
  } else {
    // Listen: aus dem Teilen-Text (☐/☑/• und Gruppen)
    inhalt = alsText(l).split('\n').slice(1).map((z) => {
      if (/^_.+_$/.test(z)) return `<h3>${esc(z.slice(1, -1))}</h3>`;
      if (/^\*.+\*$/.test(z)) return `<p><b>${esc(z.slice(1, -1))}</b></p>`;
      const m = /^(☐|☑|•)\s?(.*)$/.exec(z);
      if (m) return `<div class="druck-punkt ${m[1] === '☑' ? 'fertig' : ''}"><span class="box">${m[1] === '☑' ? '✓' : ''}</span>${esc(m[2])}</div>`;
      return z.trim() ? `<p>${esc(z)}</p>` : '';
    }).join('');
  }
  d.innerHTML = kopf + inhalt;
  const alt = document.title; document.title = l.titel;
  window.print();
  document.title = alt;
}

// ----- Spracheingabe: Aufnahme → lokaler Sprachdienst (Whisper über das Lebensdashboard), nichts geht ins Internet -----
const mikroKnopf = (gross) => (Speicher.modus === 'server' && Speicher.amPC && navigator.mediaDevices ? `<button type="button" class="icon-btn klein mikro${gross ? ' mit-text' : ''}" data-mikro title="Sprechen – nochmal klicken oder Enter zum Beenden">${sym('mikro')}${gross ? '<span>Diktieren</span>' : ''}</button>` : '');
let aufnahme = null;
function mikroBinden(el, feld) {
  const b = $('[data-mikro]', el); if (!b) return;
  b.addEventListener('click', () => (aufnahme ? aufnahme.stopp() : aufnehmen(b, feld)));
}
async function aufnehmen(knopf, feld) {
  const dienst = fetch('api/sprache/start', { method: 'POST' }).then((r) => r.json()).catch(() => ({ ok: false, fehler: 'MultiNote-Server nicht erreichbar' }));
  let strom;
  try { strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { toast(e.name === 'NotAllowedError' ? 'Mikrofon ist gesperrt – bitte erlauben' : 'Kein Mikrofon gefunden'); return; }
  const stuecke = []; const rek = new MediaRecorder(strom);
  rek.ondataavailable = (e) => { if (e.data.size) stuecke.push(e.data); };
  knopf.classList.add('hoert');
  toast('Ich höre zu … nochmal aufs Mikrofon klicken oder Enter, wenn du fertig bist');
  const enter = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); aufnahme?.stopp(); } if (ev.key === 'Escape') { ev.preventDefault(); aufnahme?.stopp(true); } };
  document.addEventListener('keydown', enter, true);
  const timer = setTimeout(() => aufnahme?.stopp(), 120000);
  aufnahme = {
    stopp: (abbruch) => {
      document.removeEventListener('keydown', enter, true); clearTimeout(timer);
      knopf.classList.remove('hoert'); aufnahme = null;
      rek.onstop = async () => {
        strom.getTracks().forEach((t) => t.stop());
        if (abbruch || !stuecke.length) return;
        knopf.classList.add('denkt'); toast('Wandle Sprache in Text um …');
        try {
          const d = await dienst; if (!d.ok) throw new Error(d.fehler);
          const ton = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await new Blob(stuecke).arrayBuffer());
          const w = ton.getChannelData(0), pcm = new Int16Array(w.length);
          for (let i = 0; i < w.length; i++) pcm[i] = Math.max(-1, Math.min(1, w[i])) * 32767;
          const b64 = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1] || ''); f.readAsDataURL(new Blob([pcm])); });
          const a = await (await fetch('api/sprache/text', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ton: b64, sprache: 'de' }) })).json();
          if (!a.ok) throw new Error(a.fehler);
          let text = (a.text || '').trim().replace(/([^\d.\s])\.$/, '$1');
          if (!text) { toast('Nichts verstanden – bitte nochmal'); return; }
          if (feld.tagName === 'TEXTAREA') {
            const pos = feld.selectionStart ?? feld.value.length;
            const davor = feld.value.slice(0, pos);
            feld.setRangeText((davor && !/\s$/.test(davor) ? ' ' : '') + text, pos, feld.selectionEnd ?? pos, 'end');
            feld.dispatchEvent(new Event('input'));
          } else {
            const l = finde(ansicht.id);
            if (l && l.typ === 'einkauf') text = text.replace(/\s+und\s+/gi, ', ');   // „Milch, Brot und Eier“ → drei Artikel
            feld.value = [feld.value.trim(), text].filter(Boolean).join(feld.value.trim() ? ', ' : '');
          }
          feld.focus();
          toast('Bitte kurz prüfen' + (feld.tagName === 'INPUT' ? ' und mit Enter hinzufügen' : ''));
        } catch (e) { toast('Spracheingabe: ' + e.message); }
        finally { knopf.classList.remove('denkt'); }
      };
      rek.stop();
    },
  };
  rek.start();
}

// ----- Papierkorb -----
function endgueltigWeg(listen) {
  for (const l of listen) for (const a of l.anhaenge || []) Anhaenge.loeschen(a.id);
  D().listen = D().listen.filter((x) => !listen.includes(x));
  Speicher.speichern();
}
function zeichnePapierkorb(m) {
  const weg = D().listen.filter((l) => l.geloescht).sort((a, b) => b.geloescht - a.geloescht);
  m.innerHTML = `<div class="liste-kopf"><a href="#/" class="icon-btn" title="Zurück">${sym('zurueck')}</a><span class="liste-sym">${sym('papierkorb')}</span><h1 class="liste-titel">Papierkorb</h1>
    ${weg.length ? `<button type="button" class="leise gefahr" id="leeren">Papierkorb leeren</button>` : ''}</div>
    <p class="hinweis">Gelöschte Listen bleiben 30 Tage hier und können wiederhergestellt werden.</p>
    ${weg.length ? `<ul class="papierkorb">${weg.map((l) => `<li>${sym(l.typ)}<span><b>${esc(l.titel)}</b><small>${TYPEN[l.typ].name} · gelöscht ${new Date(l.geloescht).toLocaleDateString('de-DE')}</small></span>
      <button type="button" class="leise" data-zurueck="${l.id}">Wiederherstellen</button><button type="button" class="icon-btn klein" data-endgueltig="${l.id}" title="Endgültig löschen">${sym('x')}</button></li>`).join('')}</ul>` : '<div class="leer">Der Papierkorb ist leer.</div>'}`;
  $$('[data-zurueck]', m).forEach((b) => b.addEventListener('click', () => { const l = finde(b.dataset.zurueck); l.geloescht = null; geaendert(l); zeichnen(); toast(`„${l.titel}“ ist wieder da`); }));
  $$('[data-endgueltig]', m).forEach((b) => b.addEventListener('click', async () => {
    const l = finde(b.dataset.endgueltig);
    if (await bestaetigen('Endgültig löschen?', `„${l.titel}“ wird endgültig gelöscht${(l.anhaenge || []).length ? ', mit allen Anhängen' : ''}, und kann nicht wiederhergestellt werden.`)) { endgueltigWeg([l]); zeichnen(); }
  }));
  $('#leeren', m)?.addEventListener('click', async () => {
    if (await bestaetigen('Papierkorb leeren?', `${weg.length} ${weg.length === 1 ? 'Liste wird' : 'Listen werden'} endgültig gelöscht. Das kann nicht rückgängig gemacht werden.`, 'Leeren')) { endgueltigWeg(weg); zeichnen(); }
  });
}

// ---------- Teilen (WhatsApp) ----------
function alsText(l) {
  const z = [`*${l.titel}*`];
  if (l.typ === 'notiz' || l.typ === 'notizplus') z.push('', l.text || '');
  if (l.typ === 'material') {
    z.push('');
    for (const e of l.eintraege) { const r = materialErgebnis(e); z.push(`• ${MATERIAL[e.art].name}${e.titel ? ' – ' + e.titel : ''}: ${r ? `${zahlText(r.haupt[0])} ${r.haupt[1]}${r.kosten ? ` (${euro(r.kosten)})` : ''}` : '–'}`); }
    const g = l.eintraege.reduce((x, e) => x + (materialErgebnis(e)?.kosten || 0), 0);
    if (g) z.push('', `*Summe: ${euro(g)}*`);
  }
  alsText3(l, z);
  if ((l.anhaenge || []).length) z.push('', `📎 Anhänge: ${l.anhaenge.map((a) => a.name).join(', ')}`);
  if (l.typ === 'einkauf') {
    const offen = l.eintraege.filter((e) => !e.erledigt);
    for (const a of ABTEILUNGEN) {
      const es = offen.filter((e) => (e.abteilung || 'Sonstiges') === a.name);
      if (es.length) { z.push('', `_${a.name}_`); for (const e of es) z.push(`• ${e.menge ? e.menge + ' ' : ''}${e.text}${l.preise && e.preis !== '' ? ` (${euro(e.preis)})` : ''}`); }
    }
    if (!offen.length) z.push('', 'Alles erledigt ✓');
  }
  if (l.typ === 'checkliste' || l.typ === 'packliste') {
    const gruppen = [...new Set(l.eintraege.map((e) => e.kategorie || ''))];
    for (const g of gruppen) {
      if (g) z.push('', `_${g}_`); else z.push('');
      for (const e of l.eintraege.filter((x) => (x.kategorie || '') === g)) z.push(`${e.erledigt ? '☑' : '☐'} ${e.text}`);
    }
  }
  if (l.typ === 'todoplus') alsTextTodoPlus(l, z);
  if (l.typ === 'todo') {
    z.push('');
    for (const e of l.eintraege.filter((x) => !x.erledigt).sort((a, b) => (a.faellig || '9').localeCompare(b.faellig || '9')))
      z.push(`☐ ${e.prio ? '❗ ' : ''}${e.text}${e.faellig ? ` (bis ${datumKurz(e.faellig)})` : ''}`);
  }
  if (l.typ === 'kosten') {
    const s = kostenSummen(l);
    z.push('');
    for (const e of l.eintraege) {
      const g = (Number(e.menge) || 0) * (Number(e.preis) || 0);
      const t = e.tatsaechlich === '' || e.tatsaechlich === undefined ? null : Number(e.tatsaechlich);
      z.push(`• ${e.text}: ${zahlText(e.menge)} ${e.einheit || ''} × ${euro(e.preis)} = ${euro(t ?? g)}${e.bezahlt ? ' ✓' : ''}`);
    }
    z.push('', `*Summe: ${euro(s.voraussichtlich)}*`);
    if (l.budget) z.push(`Budget: ${euro(l.budget)} · ${s.voraussichtlich > l.budget ? 'über Budget' : 'Rest'}: ${euro(Math.abs(l.budget - s.voraussichtlich))}`);
  }
  return z.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
async function teilen(l) {
  const text = alsText(l);
  const kannTeilen = !!navigator.share;
  const p = dialog({ titel: 'Teilen', breit: true, knoepfe: [{ label: 'Schließen', wert: null }],
    inhalt: `<textarea id="teilen-text" rows="12" aria-label="Text zum Teilen">${esc(text)}</textarea>
      <p class="hinweis">${l.typ === 'einkauf' ? 'Es werden nur die noch offenen Artikel geteilt. ' : ''}Du kannst den Text vorher noch ändern.</p>
      <div class="teilen-knoepfe">
        <button type="button" class="haupt" id="t-wa">${sym('whatsapp')} WhatsApp</button>
        ${kannTeilen ? `<button type="button" class="leise" id="t-share">${sym('teilen')} Teilen …</button>` : ''}
        <button type="button" class="leise" id="t-copy">${sym('kopieren')} Text kopieren</button>
      </div>` });
  const t = () => $('#teilen-text').value;
  $('#t-wa').addEventListener('click', () => {
    const handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    const url = (handy ? 'https://wa.me/?text=' : 'whatsapp://send?text=') + encodeURIComponent(t());
    if (handy) window.open(url, '_blank'); else location.href = url;
  });
  $('#t-share')?.addEventListener('click', () => navigator.share({ title: l.titel, text: t() }).catch(() => {}));
  $('#t-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(t()); } catch { $('#teilen-text').select(); document.execCommand('copy'); }
    toast('Text kopiert – in WhatsApp einfügen');
  });
  await p;
}

// ---------- Export / Import (ZIP) ----------
const dateiName = (s) => (s || 'Liste').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80);
function herunterladen(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const amHandy = () => matchMedia('(pointer: coarse)').matches && !Speicher.amPC;
async function exportieren(nur) {
  const daten = nur ? { version: 1, listen: nur, vorlagen: [], gelernt: {}, einstellungen: {} } : D();
  const dateien = [{ name: 'multinote.json', inhalt: JSON.stringify(Object.assign({}, daten, { exportiert: new Date().toISOString(), app: 'MultiNote', appVersion: self.MULTINOTE_VERSION }), null, 1) }];
  const namen = new Set();
  for (const l of daten.listen.filter((x) => !x.geloescht)) {
    let n = dateiName(l.titel); let i = 2; while (namen.has(n)) n = `${dateiName(l.titel)} (${i++})`; namen.add(n);
    dateien.push({ name: `Listen/${n}.txt`, inhalt: alsText(l).replace(/\n/g, '\r\n') });
  }
  const mitAnhang = daten.listen.filter((l) => (l.anhaenge || []).length);
  if (mitAnhang.length) toast('Export wird erstellt …');
  let fehlen = 0;
  for (const l of mitAnhang) for (const a of l.anhaenge) {
    const b = await Anhaenge.laden(a.id);
    if (b) dateien.push({ name: `Anhaenge/${a.id}/${a.name}`, inhalt: new Uint8Array(await b.arrayBuffer()) }); else fehlen++;
  }
  dateien.push({ name: 'LIESMICH.txt', inhalt: 'MultiNote-Sicherung.\r\nWieder einlesen: MultiNote öffnen → Import → diese ZIP-Datei wählen.\r\nIm Ordner „Listen“ liegen alle Listen zusätzlich als Text zum Lesen, im Ordner „Anhaenge“ die angehängten Dateien.\r\n' });
  if (fehlen) toast(`${fehlen} Anhang/Anhänge nicht gefunden – nicht im Export`);
  const name = nur ? `MultiNote - ${dateiName(nur[0].titel)}.zip` : `MultiNote-Sicherung-${heuteISO()}.zip`;
  const zip = Zip.schreiben(dateien);
  const datei = new File([zip], name, { type: 'application/zip' });
  if (amHandy() && navigator.canShare && navigator.canShare({ files: [datei] })) {
    try { await navigator.share({ files: [datei], title: name }); toast('Export geteilt – am PC: Import → Abgleichen'); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  herunterladen(zip, name);
  toast(`Exportiert: ${name}`);
}
async function importieren(datei) {
  let daten, anhaenge = [];
  try {
    const buf = await datei.arrayBuffer();
    if (/\.zip$/i.test(datei.name)) {
      const z = await Zip.lesen(buf);
      const json = z['multinote.json'] || Object.entries(z).find(([n]) => n.endsWith('multinote.json'))?.[1];
      if (!json) throw new Error('In der ZIP-Datei ist keine MultiNote-Sicherung (multinote.json).');
      daten = JSON.parse(new TextDecoder().decode(json));
      anhaenge = Object.entries(z).map(([n, b]) => [/^Anhaenge\/([a-z0-9]+)\/(.+)$/.exec(n), b]).filter(([m]) => m).map(([m, b]) => ({ id: m[1], name: m[2], b }));
    } else daten = JSON.parse(new TextDecoder().decode(buf));
    if (!Array.isArray(daten.listen)) throw new Error('Das ist keine MultiNote-Sicherung.');
  } catch (e) { await dialog({ titel: 'Import nicht möglich', inhalt: `<p>${esc(e.message)}</p>` }); return; }
  const n = daten.listen.filter((l) => !l.geloescht).length;
  const vorhanden = daten.listen.filter((l) => finde(l.id)).length;
  const { wert } = await dialog({ titel: 'Importieren', inhalt: `<p><b>${esc(datei.name)}</b> enthält ${n} ${n === 1 ? 'Liste' : 'Listen'}${daten.exportiert ? ` (gesichert am ${new Date(daten.exportiert).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })})` : ''}.</p>
      <p><b>Abgleichen</b>: neue Listen kommen dazu${vorhanden ? `, bei ${vorhanden === 1 ? "einer Liste, die" : vorhanden + " Listen, die"} es hier schon gibt, gewinnt jeweils die zuletzt geänderte Fassung` : ''}. Deine anderen Listen bleiben.</p>
      <p><b>Alles ersetzen</b>: deine jetzigen Listen werden durch die Sicherung ersetzt.</p>`,
    knoepfe: [{ label: 'Abbrechen', wert: null }, { label: 'Alles ersetzen', wert: 'ersetzen', gefahr: true }, { label: 'Abgleichen', wert: 'dazu', primaer: true }] });
  if (!wert) return;
  const vorher = JSON.stringify(D());
  for (const a of anhaenge) { try { await Anhaenge.speichern(a.id, new Blob([a.b]), a.name); } catch (e) { toast(`Anhang „${a.name}“: ${e.message}`); } }
  if (wert === 'ersetzen') Speicher.ersetzen(daten); else Speicher.zusammenfuehren(daten);
  location.hash = '#/'; zeichnen(true);
  toast(wert === 'ersetzen' ? 'Sicherung eingespielt' : `Abgeglichen: ${n} ${n === 1 ? 'Liste' : 'Listen'}`, { label: 'Rückgängig', tun: () => { Speicher.ersetzen(JSON.parse(vorher)); zeichnen(); } });
}

// ---------- Start ----------
// ---------- Handy im WLAN ----------
function speicherortZeigen() {
  const el = $('#speicherort');
  const [t, tip] = Speicher.modus === 'server'
    ? (Speicher.amPC ? ['Gespeichert auf diesem PC', 'Daten liegen im Ordner MULTINOTE\\daten (mit täglicher Sicherung)'] : ['● Verbunden mit dem PC', 'Gleiche Daten wie am PC'])
    : (Geraet.token ? ['○ Ohne Verbindung zum PC', ''] : [amHandy() ? 'Gespeichert auf diesem Handy · Abgleich mit dem PC: Export → am PC Import' : 'Gespeichert in diesem Browser', 'Daten liegen nur hier – ab und zu exportieren!']);
  el.textContent = t; el.title = tip;
  document.body.classList.toggle('offline', Speicher.modus !== 'server' && !!Geraet.token);
}
// PC: Code anzeigen, Handy gibt ihn ein
async function handyVerbinden() {
  const r = await (await fetch('api/koppeln/start', { method: 'POST' })).json();
  if (!r.ok) { toast('Geht gerade nicht'); return; }
  const adr = [r.adressen.name, ...r.adressen.ip];
  const geraeteHTML = (g) => g.length ? `<ul class="geraete">${g.map((x) => `<li>${sym('handy')}<span><b>${esc(x.name)}</b><small>verbunden seit ${new Date(x.erstellt).toLocaleDateString('de-DE')} · zuletzt ${new Date(x.zuletzt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</small></span><button type="button" class="text-btn gefahr" data-trennen="${x.id}">Trennen</button></li>`).join('')}</ul>` : '<p class="hinweis">Noch kein Gerät verbunden.</p>';
  const vorher = (await (await fetch('api/geraete')).json()).geraete;
  const p = dialog({ titel: 'Handy verbinden', breit: true, knoepfe: [{ label: 'Fertig', wert: true, primaer: true }], inhalt: `
    ${r.wlan ? '' : '<p class="warnung">Der Server läuft gerade nur für diesen PC. Bitte MultiNote einmal neu starten.</p>'}
    <ol class="schritte">
      <li>Handy ins <b>gleiche WLAN</b> wie dieser PC.</li>
      <li>Am Handy im Browser (Chrome) öffnen:<div class="adressen">${adr.map((a, i) => `<code class="${i ? 'zweit' : ''}">${esc(a.replace('http://', ''))}</code>`).join('<span>oder</span>')}</div></li>
      <li>Diesen Code eingeben:<div class="kopplungscode">${r.code.slice(0, 3)} ${r.code.slice(3)}</div><small class="hinweis" id="code-zeit"></small></li>
      <li>Im Chrome-Menü ⋮ <b>„Installieren und Verknüpfung erstellen“</b> (ältere Chrome-Versionen: „Zum Startbildschirm hinzufügen“) → <b>Verknüpfung erstellen</b>. Dann hast du MultiNote als Symbol auf dem Handy.</li>
    </ol>
    <div id="kopplung-status"></div>
    <h3 class="abschnitt" style="margin-top:18px">Verbundene Geräte</h3><div id="geraete-liste">${geraeteHTML(vorher)}</div>` });
  const d = $('#dialog');
  const trennenBinden = () => $$('[data-trennen]', d).forEach((b) => b.addEventListener('click', async () => {
    await fetch('api/geraete/' + b.dataset.trennen, { method: 'DELETE' });
    b.closest('li').remove(); toast('Gerät getrennt – es kommt nicht mehr an die Daten');
  }));
  trennenBinden();
  const uhr = setInterval(async () => {
    const rest = Math.max(0, Math.round((r.bis - Date.now()) / 1000));
    const z = $('#code-zeit', d); if (z) z.textContent = rest ? `Code gilt noch ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')} Minuten` : 'Code abgelaufen – Fenster schließen und neu öffnen';
    try {
      const g = (await (await fetch('api/geraete')).json()).geraete;
      if (g.length !== vorher.length) {
        const neu = g.find((x) => !vorher.some((y) => y.id === x.id));
        if (neu) $('#kopplung-status', d).innerHTML = `<p class="erfolg">${sym('haken')} <b>${esc(neu.name)}</b> ist verbunden.</p>`;
        $('#geraete-liste', d).innerHTML = geraeteHTML(g); trennenBinden(); vorher.splice(0, vorher.length, ...g);
      }
    } catch {}
  }, 2000);
  await p;
  clearInterval(uhr);
  fetch('api/koppeln/stopp', { method: 'POST' });
}
// Handy: noch nicht verbunden → Code eingeben
function zeichneKoppeln() {
  document.body.dataset.ansicht = 'koppeln';
  $('#haupt').innerHTML = `<section class="koppeln">
    <div class="koppeln-sym">${sym('handy')}</div>
    <h2>Mit dem PC verbinden</h2>
    <p>Am PC in MultiNote oben auf <b>„Handy verbinden“</b> klicken und den Code hier eingeben.</p>
    <form id="koppeln-form" autocomplete="off">
      <input name="code" inputmode="numeric" pattern="[0-9 ]*" maxlength="7" placeholder="123 456" class="code-eingabe" aria-label="Code vom PC" autofocus>
      <label class="feld">Name für dieses Gerät<input name="name" value="${esc(/iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad|Tablet/.test(navigator.userAgent) ? 'Tablet' : 'Handy')}"></label>
      <button type="submit" class="haupt">Verbinden</button>
      <p class="fehler" id="koppeln-fehler" hidden></p>
    </form>
    <p class="hinweis">Danach siehst du hier dieselben Listen wie am PC. Ohne WLAN kannst du weiterarbeiten – die Änderungen kommen dazu, sobald du wieder zu Hause bist.</p>
  </section>`;
  $('#koppeln-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    try {
      const a = await (await fetch('api/koppeln', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: f.code.value, name: f.name.value.trim() }) })).json();
      if (!a.ok) throw new Error(a.fehler);
      Geraet.token = a.token;
      location.reload();
    } catch (e) { const p = $('#koppeln-fehler'); p.textContent = e.message || 'Keine Verbindung zum PC'; p.hidden = false; }
  });
}

async function start() {
  // Menüleiste klebt direkt unter der Kopfzeile
  new ResizeObserver(() => document.documentElement.style.setProperty('--kopf-hoehe', $('.kopf').offsetHeight + 'px')).observe($('.kopf'));
  thema();
  $('#version').textContent = 'v' + self.MULTINOTE_VERSION;
  await Speicher.laden();
  if (Speicher.koppeln) { zeichneKoppeln(); return; }      // Handy im WLAN, noch nicht verbunden
  if (Beispiel.an && !D().listen.length) await beispieleAnlegen();   // Vorführung: Beispiele beim ersten Öffnen
  // Papierkorb nach 30 Tagen leeren
  const grenze = Date.now() - 30 * 864e5;
  const vorher = D().listen.length;
  endgueltigWeg(D().listen.filter((l) => l.geloescht && l.geloescht <= grenze));
  if (D().listen.length !== vorher) Speicher.speichern();
  speicherortZeigen();
  beispielLeiste();
  if (Speicher.amPC) { $('#handy-btn').hidden = false; $('#handy-btn').addEventListener('click', handyVerbinden); }

  $('#suche').addEventListener('input', (e) => { suchText = e.target.value.trim(); if (ansicht.art !== 'listen') location.hash = '#/listen'; else zeichnen(); });
  $('#thema').addEventListener('click', () => { const dunkel = document.documentElement.dataset.theme === 'dark'; thema(dunkel ? 'hell' : 'dunkel'); });
  $('#export-btn').addEventListener('click', () => exportieren());
  $('#import-btn').addEventListener('click', () => $('#import-datei').click());
  $('#import-datei').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importieren(f); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#suche').focus(); }
    if (e.key === 'Escape' && !$('#dialog').open && ansicht.art !== 'start' && !$('.menue')) {
      if (document.activeElement && document.activeElement.matches('input, textarea')) document.activeElement.blur(); else location.hash = '#/';
    }
  });
  // Datei auf das Fenster ziehen → importieren
  document.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    const l = ansicht.art === 'liste' && finde(ansicht.id);
    if (l && l.typ === 'notizplus' && e.dataTransfer.files.length) { e.preventDefault(); anhaengeHinzufuegen(l, [...e.dataTransfer.files]); return; }
    const f = e.dataTransfer.files[0]; if (f && /\.(zip|json)$/i.test(f.name)) { e.preventDefault(); importieren(f); }
  });

  // Änderungen von außen (Lebensdashboard hakt To-dos ab)
  Speicher.beobachten((art) => { speicherortZeigen(); if (art === 'koppeln') { zeichneKoppeln(); return; } if (!document.activeElement || !document.activeElement.matches('input, textarea')) zeichnen(); });
  const pruefen = () => { if (!document.activeElement || !document.activeElement.matches('input[type=text], textarea')) Speicher.pruefen(); };
  window.addEventListener('focus', pruefen);
  setInterval(pruefen, 20000);

  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
