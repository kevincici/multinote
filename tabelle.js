/* MultiNote – To-Do++ (v0.9.0): To-do-Liste mit eigenen Spalten wie in Excel.
   Spaltenarten: Text, Auswahl, Kontakt, Datum, Zahl, Link, Haken. Alles bleibt ein To-do (Fällig, Stern, Erinnerung,
   Wiederholung, „Heute dran“, Lebensdashboard). Wird vor app.js geladen; Hilfen aus app.js werden erst beim Aufruf benutzt. */

Object.assign(SYM, {
  todoplus: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M3.5 14.5h17M9.5 4v16"/><path d="m5 6.6.9.9 1.6-1.6"/>',
  telefon: '<path d="M5 4.5h3.2l1.6 4-2 1.3a10 10 0 0 0 5.4 5.4l1.3-2 4 1.6V18a1.5 1.5 0 0 1-1.6 1.5A15 15 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 6.5 8 6 8-6"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>',
  karte: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  spalte: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9.5 4v16M15 4v16"/>',
  person: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
});
TYPEN.todoplus = { name: 'To-Do++', kurz: 'Wie Excel: eigene Spalten, Kontakte, Filter', titel: 'To-Do++' };
TYP_REIHENFOLGE.splice(TYP_REIHENFOLGE.indexOf('todo') + 1, 0, 'todoplus');

const istTodo = (l) => l && (l.typ === 'todo' || l.typ === 'todoplus');

const SPALTEN_ARTEN = {
  text:    { name: 'Text',          breite: 230, hilfe: 'freier Text, auch mehrzeilig' },
  auswahl: { name: 'Auswahl',       breite: 130, hilfe: 'feste Werte mit Farbe, z. B. Papa / Mama' },
  kontakt: { name: 'Kontakt',       breite: 250, hilfe: 'Stelle, Person, Telefon, E-Mail, Webseite, Adresse' },
  datum:   { name: 'Datum',         breite: 140, hilfe: 'ein weiteres Datum' },
  zahl:    { name: 'Zahl / Betrag', breite: 110, hilfe: 'mit Summe unten' },
  link:    { name: 'Link',          breite: 180, hilfe: 'Webseite, Formular' },
  haken:   { name: 'Haken',         breite: 80,  hilfe: 'Ja / Nein' },
};
// Farben für Auswahl-Werte (passen zu Oliveto, hell und dunkel lesbar)
const TP_FARBEN = ['#6b7135', '#3f6e8c', '#a0702a', '#8a4f7d', '#b3433b', '#2f7a6b', '#7a6a4f', '#5b5e62'];

let tpSuche = '';

function tpVorbereiten(l) {
  if (!Array.isArray(l.spalten)) l.spalten = [
    { id: uid(), name: 'Wer', art: 'auswahl', optionen: [] },
    { id: uid(), name: 'Kontakt', art: 'kontakt' },
    { id: uid(), name: 'Notiz', art: 'text' },
  ];
  if (!l.ansicht) l.ansicht = { tab: 'offen', sort: '', ab: false, filter: {} };
  if (!l.ansicht.filter) l.ansicht.filter = {};
  for (const e of l.eintraege) if (!e.werte) e.werte = {};
  return l;
}
const tpSichtbar = (l) => l.spalten.filter((s) => !s.versteckt);
const optFarbe = (sp, wert) => { const o = (sp.optionen || []).find((x) => x.wert === wert); return o ? o.farbe : TP_FARBEN[7]; };

// ---------- Kontakt ----------
const KONTAKT_FELDER = [['name', 'Stelle / Firma'], ['person', 'Ansprechpartner'], ['tel', 'Telefon'], ['mail', 'E-Mail'], ['web', 'Webseite'], ['adresse', 'Adresse'], ['info', 'So erreiche ich sie']];
const kontaktLeer = (k) => !k || !KONTAKT_FELDER.some(([f]) => (k[f] || '').trim());
function kontaktText(k, kurz) {
  if (kontaktLeer(k)) return '';
  const t = [k.name, k.person, k.tel && '☎ ' + k.tel, k.mail && '✉ ' + k.mail, k.web, k.adresse].filter(Boolean);
  if (!kurz && k.info) t.push(k.info);
  return t.join(' · ');
}
const telLink = (t) => 'tel:' + String(t).split(/[,;/]| oder /)[0].replace(/[^\d+]/g, '');
const webLink = (w) => (/^https?:\/\//i.test(w) ? w : 'https://' + w);
const karteLink = (a) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a);
function kontaktHTML(k) {
  if (kontaktLeer(k)) return `<button type="button" class="tp-k-leer" data-kontakt>${sym('plus')}<span>Kontakt</span></button>`;
  const links = [
    k.tel && `<a class="tp-k-link" href="${esc(telLink(k.tel))}" title="Anrufen: ${esc(k.tel)}">${sym('telefon')}</a>`,
    k.mail && `<a class="tp-k-link" href="mailto:${esc(k.mail.split(/[,;\s]/)[0])}" title="E-Mail: ${esc(k.mail)}">${sym('mail')}</a>`,
    k.web && `<a class="tp-k-link" href="${esc(webLink(k.web))}" target="_blank" rel="noopener" title="${esc(k.web)}">${sym('web')}</a>`,
    k.adresse && `<a class="tp-k-link" href="${esc(karteLink(k.adresse))}" target="_blank" rel="noopener" title="Karte: ${esc(k.adresse)}">${sym('karte')}</a>`,
  ].filter(Boolean).join('');
  return `<div class="tp-k"><button type="button" class="tp-k-name" data-kontakt title="${esc(kontaktText(k))}"><b>${esc(k.name || k.person || k.tel || k.mail || k.web)}</b>${k.person && k.name ? `<small>${esc(k.person)}</small>` : ''}${k.tel ? `<small>${esc(k.tel)}</small>` : ''}</button>${links ? `<span class="tp-k-links">${links}</span>` : ''}</div>`;
}
async function kontaktBearbeiten(l, e, sp, nachher) {
  const k = Object.assign({}, e.werte[sp.id] || {});
  // Kontakte aus anderen Zeilen (gleiche Stelle kommt oft mehrmals vor)
  const andere = [];
  const gesehen = new Set();
  for (const x of l.eintraege) for (const s of l.spalten.filter((y) => y.art === 'kontakt')) {
    const kk = x.werte?.[s.id];
    if (kontaktLeer(kk) || x === e) continue;
    const schluessel = kontaktText(kk); if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel); andere.push(kk);
  }
  const p = dialog({ titel: sp.name, breit: true, inhalt: `<p class="hinweis"><b>${esc(e.text)}</b></p>
      ${andere.length ? `<label class="feld">Aus einer anderen Zeile übernehmen<select name="uebernehmen"><option value="">–</option>${andere.map((kk, i) => `<option value="${i}">${esc(kontaktText(kk, true).slice(0, 110))}</option>`).join('')}</select></label>` : ''}
      <div class="tp-k-felder">${KONTAKT_FELDER.map(([f, t]) => f === 'info'
        ? `<label class="feld breit">${t}<textarea name="${f}" rows="3" placeholder="z. B. Termin nur online, Mo–Fr 8–18 Uhr, Kundennummer bereithalten">${esc(k[f] || '')}</textarea></label>`
        : `<label class="feld${f === 'adresse' ? ' breit' : ''}">${t}<input name="${f}" value="${esc(k[f] || '')}" ${f === 'mail' ? 'type="email"' : f === 'tel' ? 'inputmode="tel"' : ''}></label>`).join('')}</div>`,
    knoepfe: [...(!kontaktLeer(k) ? [{ label: 'Leeren', wert: 'weg', gefahr: true }] : []), { label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
  const wahl = $('#dialog [name=uebernehmen]');
  wahl && wahl.addEventListener('change', () => { const kk = andere[wahl.value]; if (kk) for (const [f] of KONTAKT_FELDER) $(`#dialog [name=${f}]`).value = kk[f] || ''; });
  const { wert, form } = await p;
  if (wert === 'weg') { delete e.werte[sp.id]; geaendert(l); nachher(); return; }
  if (!wert) return;
  const neu = {}; for (const [f] of KONTAKT_FELDER) { const v = form[f].value.trim(); if (v) neu[f] = v; }
  if (kontaktLeer(neu)) delete e.werte[sp.id]; else e.werte[sp.id] = neu;
  geaendert(l); nachher();
}

// ---------- Werte als Text (Suche, Teilen, CSV) ----------
function tpWertText(sp, v) {
  if (v === undefined || v === null || v === '') return '';
  if (sp.art === 'kontakt') return kontaktText(v);
  if (sp.art === 'haken') return v ? 'ja' : '';
  if (sp.art === 'datum') return datumKurz(v);
  if (sp.art === 'zahl') return zahlText(v);
  return String(v);
}

// ---------- Sortieren und Filtern ----------
function tpZeilen(l) {
  const a = l.ansicht;
  const q = tpSuche.trim().toLowerCase();
  let zeilen = l.eintraege.filter((e) => (a.tab === 'offen' ? !e.erledigt : a.tab === 'erledigt' ? e.erledigt : true));
  for (const [sid, w] of Object.entries(a.filter)) if (w) zeilen = zeilen.filter((e) => (w === '__leer' ? !e.werte[sid] : e.werte[sid] === w));
  if (q) zeilen = zeilen.filter((e) => [e.text, ...l.spalten.map((s) => tpWertText(s, e.werte[s.id]))].join(' ').toLowerCase().includes(q));
  const standard = (x, y) => (x.erledigt - y.erledigt) || (x.erledigt ? (y.erledigtAm || 0) - (x.erledigtAm || 0) : (x.faellig || '9999').localeCompare(y.faellig || '9999') || (y.prio - x.prio));
  if (!a.sort) return zeilen.sort(standard);
  const sp = l.spalten.find((s) => s.id === a.sort);
  const wert = (e) => {
    if (a.sort === 'text') return e.text || '';
    if (a.sort === 'faellig') return e.faellig || '';
    if (!sp) return '';
    const v = e.werte[sp.id];
    if (v === undefined || v === null || v === '') return '';
    if (sp.art === 'zahl') return Number(v);
    if (sp.art === 'auswahl') { const i = (sp.optionen || []).findIndex((o) => o.wert === v); return i < 0 ? 9999 : i; }
    if (sp.art === 'datum') return v;
    if (sp.art === 'haken') return v ? 1 : '';
    return tpWertText(sp, v);
  };
  return zeilen.sort((x, y) => {
    const v1 = wert(x), v2 = wert(y);
    const leer1 = v1 === '', leer2 = v2 === '';
    if (leer1 || leer2) return leer1 - leer2 || standard(x, y);
    const r = typeof v1 === 'number' && typeof v2 === 'number' ? v1 - v2 : String(v1).localeCompare(String(v2), 'de', { numeric: true, sensitivity: 'base' });
    return (a.ab ? -r : r) || standard(x, y);
  });
}

// ---------- Zeichnen ----------
function tpZelle(l, e, sp) {
  const v = e.werte[sp.id];
  const lab = `data-label="${esc(sp.name)}" data-spid="${sp.id}"`;
  if (sp.art === 'kontakt') return `<td class="tp-zelle art-kontakt" ${lab}>${kontaktHTML(v)}</td>`;
  if (sp.art === 'auswahl') {
    const farbe = v ? optFarbe(sp, v) : '';
    return `<td class="tp-zelle art-auswahl" ${lab}><select data-wert="${sp.id}" class="tp-auswahl ${v ? 'gesetzt' : ''}" ${farbe ? `style="--f:${farbe}"` : ''} aria-label="${esc(sp.name)}"><option value="">–</option>${(sp.optionen || []).map((o) => `<option value="${esc(o.wert)}" ${o.wert === v ? 'selected' : ''}>${esc(o.wert)}</option>`).join('')}${v && !(sp.optionen || []).some((o) => o.wert === v) ? `<option selected>${esc(v)}</option>` : ''}<option value="__neu">＋ Neuer Wert …</option></select></td>`;
  }
  if (sp.art === 'datum') return `<td class="tp-zelle art-datum" ${lab}><input type="date" data-wert="${sp.id}" value="${esc(v || '')}" aria-label="${esc(sp.name)}"></td>`;
  if (sp.art === 'zahl') return `<td class="tp-zelle art-zahl" ${lab}><input data-wert="${sp.id}" inputmode="decimal" value="${esc(v === undefined || v === '' ? '' : zahlText(v))}" aria-label="${esc(sp.name)}"></td>`;
  if (sp.art === 'haken') return `<td class="tp-zelle art-haken" ${lab}><label class="haken"><input type="checkbox" data-wert="${sp.id}" ${v ? 'checked' : ''} aria-label="${esc(sp.name)}"><span></span></label></td>`;
  if (sp.art === 'link') return `<td class="tp-zelle art-link" ${lab}><span class="tp-link"><input data-wert="${sp.id}" value="${esc(v || '')}" placeholder="https://…" aria-label="${esc(sp.name)}">${v ? `<a href="${esc(webLink(v))}" target="_blank" rel="noopener" class="icon-btn klein" title="Öffnen">${sym('link')}</a>` : ''}</span></td>`;
  return `<td class="tp-zelle art-text" ${lab}><textarea data-wert="${sp.id}" rows="1" aria-label="${esc(sp.name)}">${esc(v || '')}</textarea></td>`;
}
function tpZeile(l, e) {
  const st = e.erledigt ? '' : dringlichkeit(e.faellig);
  return `<tr class="tp-zeile ${e.erledigt ? 'erledigt' : ''} ${st ? 'd-' + st : ''}" data-id="${e.id}">
    <td class="tp-haken"><label class="haken"><input type="checkbox" data-erledigt ${e.erledigt ? 'checked' : ''} aria-label="Erledigt"><span></span></label></td>
    <td class="tp-zelle art-aufgabe" data-label="Aufgabe"><textarea data-feld="text" rows="1" aria-label="Aufgabe">${esc(e.text)}</textarea></td>
    ${tpSichtbar(l).map((sp) => tpZelle(l, e, sp)).join('')}
    <td class="tp-zelle art-faellig" data-label="Fällig"><span class="todo-meta">
      ${e.faellig ? `<span class="faellig ${st}" title="${relativ(e.faellig)}">${datumKurz(e.faellig)}</span>` : ''}
      <label class="datum-btn icon-btn klein" title="${e.faellig ? 'Fällig am ' + datumKurz(e.faellig) : 'Datum setzen'}">${sym('todo')}<input type="date" data-feld="faellig" value="${esc(e.faellig || '')}" aria-label="Fällig am"></label>
      <select data-feld="wiederholung" title="Wiederholung" aria-label="Wiederholung" class="${e.wiederholung ? 'an' : ''}">${Object.entries(WIEDERHOLUNG).map(([k, w]) => `<option value="${k}" ${e.wiederholung === k ? 'selected' : ''}>${w}</option>`).join('')}</select>
    </span></td>
    <td class="tp-aktionen">
      <button type="button" class="icon-btn klein glocke ${e.erinnerung ? 'an' : ''}" title="${e.erinnerung ? 'Erinnerung: ' + esc(erinnerungKurz(e.erinnerung)) : 'Erinnerung'}">${sym('glocke')}</button>
      <button type="button" class="icon-btn klein stern ${e.prio ? 'an' : ''}" title="Wichtig">${sym('stern')}</button>
      <button type="button" class="icon-btn klein weg" title="Zeile löschen">${sym('x')}</button>
    </td></tr>`;
}
function tpKopf(l, id, name, art) {
  const a = l.ansicht;
  const pfeil = a.sort === id ? (a.ab ? ' ↓' : ' ↑') : '';
  return `<button type="button" class="tp-kopf" data-kopf="${id}" title="${art ? SPALTEN_ARTEN[art].name + ' – klicken für Sortieren, Umbenennen …' : 'Sortieren'}">${esc(name)}<span class="tp-pfeil">${pfeil}</span></button>`;
}

function zeichneTodoPlus(c, l) {
  tpVorbereiten(l);
  const a = l.ansicht;
  const sichtbar = tpSichtbar(l);
  const offen = l.eintraege.filter((e) => !e.erledigt).length;
  const zeilen = tpZeilen(l);
  const auswahlSpalten = l.spalten.filter((s) => s.art === 'auswahl' && (s.optionen || []).length);
  const zahlSpalten = sichtbar.filter((s) => s.art === 'zahl');
  const breite = (s) => s.breite || SPALTEN_ARTEN[s.art].breite;
  const gesamt = 44 + (l.breiteText || 340) + sichtbar.reduce((x, s) => x + breite(s), 0) + 200 + 112;

  c.innerHTML = `${neuZeile(l, `<input type="date" name="faellig" aria-label="Fällig am" title="Fällig am">`, 'Neue Aufgabe …')}
    <div class="tabs tp-leiste">
      ${[['offen', `Offen (${offen})`], ['erledigt', `Erledigt (${l.eintraege.length - offen})`], ['alle', 'Alle']].map(([k, t]) => `<button type="button" data-tab="${k}" class="${a.tab === k ? 'aktiv' : ''}">${t}</button>`).join('')}
      <span class="tp-filter">${auswahlSpalten.map((s) => `<select data-filter="${s.id}" class="${a.filter[s.id] ? 'an' : ''}" title="Nur Zeilen mit diesem Wert zeigen"><option value="">${esc(s.name)}: alle</option>${s.optionen.map((o) => `<option value="${esc(o.wert)}" ${a.filter[s.id] === o.wert ? 'selected' : ''}>${esc(s.name)}: ${esc(o.wert)}</option>`).join('')}<option value="__leer" ${a.filter[s.id] === '__leer' ? 'selected' : ''}>${esc(s.name)}: leer</option></select>`).join('')}
        <span class="tp-suche">${sym('suche')}<input type="search" value="${esc(tpSuche)}" placeholder="In dieser Liste suchen" aria-label="In dieser Liste suchen"></span>
        ${a.sort ? `<button type="button" class="leise klein" data-sort-weg title="Wieder nach Fälligkeit sortieren">Sortierung aufheben</button>` : ''}
      </span>
      <span class="tp-knoepfe">
        <button type="button" class="icon-btn mit-text klein" data-spalten title="Spalten zeigen, ausblenden, ordnen">${sym('spalte')}<span>Spalten</span></button>
        <button type="button" class="icon-btn mit-text klein" data-spalte-neu title="Neue Spalte hinzufügen">${sym('plus')}<span>Spalte</span></button>
      </span>
    </div>
    <div class="tp-rahmen"><table class="tp" style="width:${gesamt}px">
      <colgroup><col style="width:44px"><col style="width:${l.breiteText || 340}px">${sichtbar.map((s) => `<col style="width:${breite(s)}px">`).join('')}<col style="width:200px"><col style="width:112px"></colgroup>
      <thead><tr><th class="tp-haken"></th>
        <th data-spalte="text">${tpKopf(l, 'text', 'Aufgabe')}<span class="tp-ziehen" data-breite="text"></span></th>
        ${sichtbar.map((s) => `<th data-spalte="${s.id}">${tpKopf(l, s.id, s.name, s.art)}<span class="tp-ziehen" data-breite="${s.id}"></span></th>`).join('')}
        <th>${tpKopf(l, 'faellig', 'Fällig')}</th>
        <th class="tp-aktionen"><button type="button" class="icon-btn klein" data-spalte-neu title="Neue Spalte">${sym('plus')}</button></th></tr></thead>
      <tbody>${zeilen.map((e) => tpZeile(l, e)).join('')}</tbody>
      ${zahlSpalten.length && zeilen.length ? `<tfoot><tr><td></td><td class="tp-summe-titel">Summe</td>${sichtbar.map((s) => `<td class="${s.art === 'zahl' ? 'tp-summe' : ''}">${s.art === 'zahl' ? zahlText(zeilen.reduce((x, e) => x + (Number(e.werte[s.id]) || 0), 0)) : ''}</td>`).join('')}<td></td><td></td></tr></tfoot>` : ''}
    </table>
    ${zeilen.length ? '' : `<div class="leer">${a.tab === 'offen' && !Object.values(a.filter).some(Boolean) && !tpSuche ? 'Nichts offen. 🎉' : 'Keine passenden Zeilen.'}</div>`}</div>
    <p class="hinweis tp-hinweis">Tipp: Spaltenkopf anklicken → sortieren, umbenennen, verschieben. Rand im Kopf ziehen → Breite. Enter springt eine Zeile tiefer, Umschalt+Enter macht einen Zeilenumbruch.</p>`;

  const neu = () => { const fokus = document.activeElement?.closest?.('.tp-suche') ? true : false; zeichneTodoPlus(c, l); if (fokus) { const s = $('.tp-suche input', c); s.focus(); s.setSelectionRange(s.value.length, s.value.length); } };

  // Neue Zeile(n) – gefilterte Werte (z. B. Wer = Papa) werden gleich übernommen
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = eingabeText(f); if (!t) return;
    const vor = {}; for (const [sid, w] of Object.entries(a.filter)) if (w && w !== '__leer') vor[sid] = w;
    for (const teil of t.split(/\n/).map((x) => x.replace(/^[-•*☐☑\s]+/, '').trim()).filter(Boolean)) {
      // aus Excel eingefügt: Tabs = Spalten (Aufgabe, dann die sichtbaren Spalten der Reihe nach)
      const zellen = teil.split('\t');
      const e = eintragNeu(l, zellen[0], { faellig: f.faellig.value, werte: Object.assign({}, vor) });
      zellen.slice(1).forEach((z, i) => { const sp = sichtbar[i]; if (sp && z.trim() && ['text', 'auswahl', 'link', 'zahl'].includes(sp.art)) e.werte[sp.id] = sp.art === 'zahl' ? zahl(z) : z.trim(); if (sp && sp.art === 'auswahl' && z.trim()) optionDazu(sp, z.trim()); });
      l.eintraege.push(e);
    }
    if (a.tab === 'erledigt') a.tab = 'offen';
    geaendert(l); neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);

  // Leiste
  $$('[data-tab]', c).forEach((b) => b.addEventListener('click', () => { a.tab = b.dataset.tab; geaendert(l); neu(); }));
  $$('[data-filter]', c).forEach((s) => s.addEventListener('change', () => { a.filter[s.dataset.filter] = s.value; geaendert(l); neu(); }));
  const such = $('.tp-suche input', c);
  such.addEventListener('input', () => { tpSuche = such.value; neu(); });
  $('[data-sort-weg]', c)?.addEventListener('click', () => { a.sort = ''; a.ab = false; geaendert(l); neu(); });
  $$('[data-spalte-neu]', c).forEach((b) => b.addEventListener('click', () => spalteNeu(l, neu)));
  $('[data-spalten]', c).addEventListener('click', () => spaltenVerwalten(l, neu));

  // Kopf: sortieren / Spaltenmenü
  $$('[data-kopf]', c).forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.kopf;
    const sp = l.spalten.find((s) => s.id === id);
    const sortieren = (ab) => { a.sort = id; a.ab = ab; geaendert(l); neu(); };
    if (!sp) { if (a.sort === id && !a.ab) sortieren(true); else if (a.sort === id) { a.sort = ''; a.ab = false; geaendert(l); neu(); } else sortieren(false); return; }
    const i = l.spalten.indexOf(sp);
    menue(b, [
      ['wiederholen', 'Aufsteigend sortieren (A → Z)', () => sortieren(false)],
      ['wiederholen', 'Absteigend sortieren (Z → A)', () => sortieren(true)],
      ['stift', 'Umbenennen …', () => spalteUmbenennen(l, sp, neu)],
      ...(sp.art === 'auswahl' ? [['liste', 'Werte bearbeiten …', () => werteBearbeiten(l, sp, neu)]] : []),
      ...(i > 0 ? [['zurueck', 'Nach links', () => { l.spalten.splice(i, 1); l.spalten.splice(i - 1, 0, sp); geaendert(l); neu(); }]] : []),
      ...(i < l.spalten.length - 1 ? [['zurueck', 'Nach rechts', () => { l.spalten.splice(i, 1); l.spalten.splice(i + 1, 0, sp); geaendert(l); neu(); }, 'rechts']] : []),
      ['spalte', 'Ausblenden', () => { sp.versteckt = true; geaendert(l); neu(); toast(`„${sp.name}“ ausgeblendet`, { label: 'Zeigen', tun: () => { sp.versteckt = false; geaendert(l); neu(); } }); }],
      ['papierkorb', 'Spalte löschen', async () => {
        if (!(await bestaetigen('Spalte löschen?', `„${sp.name}“ und alle Einträge darin werden gelöscht. Mit „Rückgängig“ kommt sie zurück.`))) return;
        mitRueckgaengig(`Spalte „${sp.name}“ gelöscht`, () => { l.spalten.splice(i, 1); for (const e of l.eintraege) delete e.werte[sp.id]; delete a.filter[sp.id]; if (a.sort === sp.id) a.sort = ''; l.geaendert = Date.now(); });
      }, 'gefahr'],
    ]);
  }));

  // Spaltenbreite ziehen
  $$('.tp-ziehen', c).forEach((z) => z.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const id = z.dataset.breite;
    const th = z.closest('th');
    const col = $$('col', c)[[...th.parentNode.children].indexOf(th)];
    const tabelle = $('.tp', c);
    const start = ev.clientX, w0 = th.offsetWidth, t0 = tabelle.offsetWidth;
    let w = w0;
    const bewegen = (m) => { w = Math.max(70, Math.min(900, w0 + m.clientX - start)); col.style.width = w + 'px'; tabelle.style.width = (t0 + w - w0) + 'px'; $$('textarea', c).forEach(wachsen); };
    const ende = () => {
      document.removeEventListener('pointermove', bewegen); document.removeEventListener('pointerup', ende);
      if (id === 'text') l.breiteText = w; else { const sp = l.spalten.find((s) => s.id === id); if (sp) sp.breite = w; }
      geaendert(l);
    };
    document.addEventListener('pointermove', bewegen); document.addEventListener('pointerup', ende);
  }));

  // Zeilen
  $$('tr[data-id]', c).forEach((z) => {
    const e = l.eintraege.find((x) => x.id === z.dataset.id);
    if (!e) return;
    $('[data-erledigt]', z).addEventListener('change', (ev) => { if (ev.target.checked) abhakenTodo(l, e); else { e.erledigt = false; e.erledigtAm = null; geaendert(l); neu(); } });
    $$('[data-feld]', z).forEach((f) => f.addEventListener(f.tagName === 'TEXTAREA' ? 'input' : 'change', () => {
      e[f.dataset.feld] = f.value;
      if (f.dataset.feld === 'text') { wachsen(f); geaendert(l); return; }
      if (f.dataset.feld === 'wiederholung' && f.value && !e.faellig) e.faellig = heuteISO();
      geaendert(l); neu();
    }));
    $$('[data-wert]', z).forEach((f) => {
      const sp = l.spalten.find((s) => s.id === f.dataset.wert);
      if (sp.art === 'auswahl') return f.addEventListener('change', async () => {
        if (f.value === '__neu') {
          const w = await wertFragen(sp);
          if (w) { optionDazu(sp, w); e.werte[sp.id] = w; geaendert(l); }
          neu(); return;
        }
        if (f.value) e.werte[sp.id] = f.value; else delete e.werte[sp.id];
        geaendert(l); neu();
      });
      if (sp.art === 'haken') return f.addEventListener('change', () => { e.werte[sp.id] = f.checked; geaendert(l); });
      if (sp.art === 'datum') return f.addEventListener('change', () => { if (f.value) e.werte[sp.id] = f.value; else delete e.werte[sp.id]; geaendert(l); });
      f.addEventListener('input', () => {
        if (f.tagName === 'TEXTAREA') wachsen(f);
        const v = sp.art === 'zahl' ? (f.value.trim() === '' ? '' : zahl(f.value)) : f.value;
        if (v === '' || (sp.art === 'zahl' && isNaN(v))) delete e.werte[sp.id]; else e.werte[sp.id] = v;
        geaendert(l);
      });
      if (sp.art === 'zahl' || sp.art === 'link') f.addEventListener('change', () => neu());
    });
    $$('[data-kontakt]', z).forEach((b) => b.addEventListener('click', () => kontaktBearbeiten(l, e, l.spalten.find((s) => s.id === b.closest('td').dataset.spid), neu)));
    $('.glocke', z).addEventListener('click', () => erinnerungSetzen(l, e, neu));
    $('.stern', z).addEventListener('click', () => { e.prio = !e.prio; geaendert(l); neu(); });
    $('.weg', z).addEventListener('click', () => { const i = l.eintraege.indexOf(e); l.eintraege.splice(i, 1); geaendert(l); neu(); toast(`„${e.text || 'Zeile'}“ gelöscht`, { label: 'Rückgängig', tun: () => { l.eintraege.splice(i, 0, e); geaendert(l); neu(); } }); });
  });
  $$('.datum-btn input', c).forEach((i) => i.addEventListener('click', (ev) => { try { ev.preventDefault(); i.showPicker(); } catch {} }));
  // Enter = eine Zeile tiefer (wie Excel), Umschalt+Enter = Zeilenumbruch
  $$('tbody textarea, tbody input:not([type=checkbox]):not([type=date])', c).forEach((f) => f.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey) return;
    ev.preventDefault();
    const td = f.closest('td'), tr = td.closest('tr');
    const i = [...tr.children].indexOf(td);
    const naechste = (ev.ctrlKey ? tr.previousElementSibling : tr.nextElementSibling)?.children[i]?.querySelector('textarea, input, select, button');
    if (naechste) naechste.focus(); else f.blur();
  }));
  $$('textarea', c).forEach(wachsen);
  requestAnimationFrame(() => $$('textarea', c).forEach(wachsen));   // nach dem Layout (Schrift, Bildlaufleiste) nochmal
}
// Fensterbreite ändert sich → Textfelder neu an den Inhalt anpassen
addEventListener('resize', () => { clearTimeout(wachsen.t); wachsen.t = setTimeout(() => $$('.tp textarea').forEach(wachsen), 120); });
function wachsen(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }

// ---------- Spalten verwalten ----------
function optionDazu(sp, wert) {
  sp.optionen = sp.optionen || [];
  if (!sp.optionen.some((o) => o.wert === wert)) sp.optionen.push({ wert, farbe: TP_FARBEN[sp.optionen.length % (TP_FARBEN.length - 1)] });
}
async function wertFragen(sp) {
  const { wert, form } = await dialog({ titel: `Neuer Wert für „${sp.name}“`, inhalt: `<label class="feld">Wert<input name="w" maxlength="60" placeholder="z. B. Papa"></label>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Hinzufügen', wert: true, primaer: true }] });
  return wert ? form.w.value.trim() : '';
}
async function spalteNeu(l, nachher) {
  const p = dialog({ titel: 'Neue Spalte', breit: true, inhalt: `
      <label class="feld">Name der Spalte<input name="name" maxlength="40" placeholder="z. B. Kontakt, Wer, Kosten, Unterlagen"></label>
      <div class="tp-arten">${Object.entries(SPALTEN_ARTEN).map(([k, v], i) => `<label class="tp-art"><input type="radio" name="art" value="${k}" ${i === 0 ? 'checked' : ''}><span><b>${v.name}</b><small>${v.hilfe}</small></span></label>`).join('')}</div>
      <label class="feld tp-optionen" hidden>Werte (durch Komma getrennt)<input name="optionen" placeholder="Papa, Mama, Kinder"></label>`,
    knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Spalte anlegen', wert: true, primaer: true }] });
  const opt = $('#dialog .tp-optionen');
  $$('#dialog [name=art]').forEach((r) => r.addEventListener('change', () => { opt.hidden = r.value !== 'auswahl' || !r.checked; }));
  // Name verrät oft die Art
  $('#dialog [name=name]').addEventListener('input', (ev) => {
    const n = ev.target.value.toLowerCase();
    const art = /kontakt|ansprech|firma|stelle|amt\b|behörde/.test(n) ? 'kontakt' : /kosten|preis|betrag|summe|€|anzahl|menge/.test(n) ? 'zahl' : /datum|termin|bis\b|am\b/.test(n) ? 'datum' : /link|url|webseite|formular/.test(n) ? 'link' : /wer\b|tko|status|land|kategorie|priorität/.test(n) ? 'auswahl' : null;
    if (art) { $(`#dialog [name=art][value=${art}]`).checked = true; opt.hidden = art !== 'auswahl'; }
  });
  const { wert, form } = await p;
  if (!wert || !form.name.value.trim()) return;
  const sp = { id: uid(), name: form.name.value.trim(), art: form.art.value };
  if (sp.art === 'auswahl') { sp.optionen = []; form.optionen.value.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).forEach((w) => optionDazu(sp, w)); }
  l.spalten.push(sp); geaendert(l); nachher();
  toast(`Spalte „${sp.name}“ angelegt`);
}
async function spalteUmbenennen(l, sp, nachher) {
  const { wert, form } = await dialog({ titel: 'Spalte umbenennen', inhalt: `<label class="feld">Name<input name="name" value="${esc(sp.name)}" maxlength="40"></label>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
  if (!wert || !form.name.value.trim()) return;
  sp.name = form.name.value.trim(); geaendert(l); nachher();
}
async function werteBearbeiten(l, sp, nachher) {
  const { wert, form } = await dialog({ titel: `Werte von „${sp.name}“`, breit: true, inhalt: `<textarea name="w" rows="8" class="mehrere-text">${esc((sp.optionen || []).map((o) => o.wert).join('\n'))}</textarea><p class="hinweis">Ein Wert pro Zeile, die Reihenfolge gilt auch fürs Sortieren. Umbenennen ändert die Zeilen mit.</p>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
  if (!wert) return;
  const neu = form.w.value.split('\n').map((x) => x.trim()).filter(Boolean);
  const alt = sp.optionen || [];
  // gleiche Position, anderer Name → umbenennen
  if (neu.length === alt.length) alt.forEach((o, i) => { if (o.wert !== neu[i]) for (const e of l.eintraege) if (e.werte[sp.id] === o.wert) e.werte[sp.id] = neu[i]; });
  sp.optionen = neu.map((w, i) => ({ wert: w, farbe: (alt.find((o) => o.wert === w) || alt[i] || {}).farbe || TP_FARBEN[i % (TP_FARBEN.length - 1)] }));
  geaendert(l); nachher();
}
async function spaltenVerwalten(l, nachher) {
  const p = dialog({ titel: 'Spalten', breit: true, inhalt: `<p class="hinweis">Haken = sichtbar. Mit ↑ ↓ die Reihenfolge ändern.</p>
    <ul class="tp-spalten-liste">${l.spalten.map((s, i) => `<li data-i="${i}"><label><input type="checkbox" name="s${i}" ${s.versteckt ? '' : 'checked'}> <b>${esc(s.name)}</b> <small>${SPALTEN_ARTEN[s.art].name}</small></label>
      <button type="button" class="icon-btn klein" data-hoch="${i}" ${i ? '' : 'disabled'} title="Nach oben">↑</button><button type="button" class="icon-btn klein" data-runter="${i}" ${i < l.spalten.length - 1 ? '' : 'disabled'} title="Nach unten">↓</button></li>`).join('')}</ul>
    ${l.spalten.length ? '' : '<p>Noch keine eigenen Spalten.</p>'}`,
    knoepfe: [{ label: 'Neue Spalte …', wert: 'neu' }, { label: 'Fertig', wert: true, primaer: true }] });
  const ordnung = l.spalten.slice();
  const ul = $('#dialog .tp-spalten-liste');
  const tauschen = (i, j) => { const lis = [...ul.children]; [ordnung[i], ordnung[j]] = [ordnung[j], ordnung[i]]; if (j < i) ul.insertBefore(lis[i], lis[j]); else ul.insertBefore(lis[j], lis[i]); [...ul.children].forEach((li, k) => { li.querySelector('[data-hoch]').disabled = k === 0; li.querySelector('[data-runter]').disabled = k === ordnung.length - 1; li.querySelector('[data-hoch]').dataset.hoch = k; li.querySelector('[data-runter]').dataset.runter = k; }); };
  ul?.addEventListener('click', (ev) => { const h = ev.target.closest('[data-hoch]'), r = ev.target.closest('[data-runter]'); if (h) tauschen(+h.dataset.hoch, +h.dataset.hoch - 1); if (r) tauschen(+r.dataset.runter, +r.dataset.runter + 1); });
  const { wert } = await p;
  if (!wert) return;
  const sichtbarNeu = new Map(l.spalten.map((s, i) => [s, $(`#dialog [name=s${i}]`)?.checked ?? !s.versteckt]));
  l.spalten = ordnung; for (const s of l.spalten) s.versteckt = !sichtbarNeu.get(s);
  geaendert(l); nachher();
  if (wert === 'neu') spalteNeu(l, nachher);
}

// ---------- To-Do → To-Do++ ----------
// Flagge vorne (🇩🇪) → Spalte „Land“, „… · Papa“ hinten → Spalte „Wer“; dazu Kontakt und Notiz
function zuTodoPlus(l) {
  const flagge = /^\s*((?:\p{Regional_Indicator}){2})\s*/u;
  const wer = /\s+·\s+([^·]{1,40})$/;
  const land = l.eintraege.some((e) => flagge.test(e.text)) ? { id: uid(), name: 'Land', art: 'auswahl', optionen: [], breite: 100 } : null;
  const werSp = l.eintraege.filter((e) => wer.test(e.text)).length >= Math.max(2, l.eintraege.length / 3) ? { id: uid(), name: 'Wer', art: 'auswahl', optionen: [] } : null;
  for (const e of l.eintraege) {
    e.werte = e.werte || {};
    let m;
    if (land && (m = flagge.exec(e.text))) {
      const code = [...m[1]].map((z) => String.fromCharCode(z.codePointAt(0) - 0x1F1E6 + 65)).join('');
      const w = code; optionDazu(land, w); e.werte[land.id] = w; e.text = e.text.slice(m[0].length);
    }
    if (werSp && (m = wer.exec(e.text))) { optionDazu(werSp, m[1].trim()); e.werte[werSp.id] = m[1].trim(); e.text = e.text.slice(0, m.index); }
  }
  l.typ = 'todoplus';
  l.spalten = [land, werSp || { id: uid(), name: 'Wer', art: 'auswahl', optionen: [] }, { id: uid(), name: 'Kontakt', art: 'kontakt' }, { id: uid(), name: 'Notiz', art: 'text' }].filter(Boolean);
  l.ansicht = { tab: 'offen', sort: '', ab: false, filter: {} };
  return l;
}

// ---------- Ausgabe: Teilen, Drucken, CSV ----------
function alsTextTodoPlus(l, z) {
  tpVorbereiten(l);
  z.push('');
  for (const e of l.eintraege.filter((x) => !x.erledigt).sort((a, b) => (a.faellig || '9').localeCompare(b.faellig || '9'))) {
    z.push(`☐ ${e.prio ? '❗ ' : ''}${e.text}${e.faellig ? ` (bis ${datumKurz(e.faellig)})` : ''}`);
    for (const s of tpSichtbar(l)) { const t = tpWertText(s, e.werte[s.id]); if (t) z.push(`   ${s.name}: ${t}`); }
  }
}
function druckTodoPlus(l) {
  tpVorbereiten(l);
  const sp = tpSichtbar(l);
  const zeilen = l.eintraege.slice().sort((a, b) => (a.erledigt - b.erledigt) || (a.faellig || '9').localeCompare(b.faellig || '9'));
  return `<table class="druck-tp"><thead><tr><th></th><th>Aufgabe</th>${sp.map((s) => `<th>${esc(s.name)}</th>`).join('')}<th>Fällig</th></tr></thead><tbody>${zeilen.map((e) => `<tr class="${e.erledigt ? 'fertig' : ''}"><td>${e.erledigt ? '☑' : '☐'}</td><td>${e.prio ? '❗ ' : ''}${esc(e.text)}</td>${sp.map((s) => `<td>${esc(tpWertText(s, e.werte[s.id]))}</td>`).join('')}<td>${e.faellig ? datumKurz(e.faellig) : ''}</td></tr>`).join('')}</tbody></table>`;
}
function alsCSV(l) {
  tpVorbereiten(l);
  const zelle = (v) => { const t = String(v ?? ''); return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const sp = l.spalten;
  const kopf = ['Erledigt', 'Aufgabe', ...sp.map((s) => s.name), 'Fällig', 'Wichtig', 'Wiederholung'];
  const zeilen = l.eintraege.map((e) => [e.erledigt ? 'ja' : '', e.text, ...sp.map((s) => (s.art === 'zahl' && e.werte[s.id] !== undefined ? String(e.werte[s.id]).replace('.', ',') : tpWertText(s, e.werte[s.id]))), e.faellig ? datumKurz(e.faellig) : '', e.prio ? 'ja' : '', WIEDERHOLUNG[e.wiederholung || ''] === 'Einmalig' ? '' : WIEDERHOLUNG[e.wiederholung || '']]);
  return '﻿' + [kopf, ...zeilen].map((r) => r.map(zelle).join(';')).join('\r\n');
}
