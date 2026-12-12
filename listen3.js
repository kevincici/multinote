/* MultiNote – Phase 3: Wunschliste, Rezept, Verliehen, Zählerstände.
   Wird vor app.js geladen; die Funktionen benutzen Hilfen aus app.js ($, $$, esc, sym, geaendert, toast, dialog …) erst beim Aufruf. */

const ANLAESSE = ['', 'Geburtstag', 'Weihnachten', 'Namenstag', 'Hochzeit', 'Taufe', 'Ostern', 'Einfach so'];
let verliehenFilter = 'offen';

// ---------- Neue Einträge ----------
function eintragNeu3(l, e, extra) {
  if (l.typ === 'wunsch') Object.assign(e, { fuer: '', anlass: '', preis: '', link: '' });
  if (l.typ === 'verliehen') Object.assign(e, { richtung: 'an', person: '', seit: heuteISO(), bis: '' });
  if (l.typ === 'rezept') {
    // „500 g Mehl“, „2 Eier“, „1,5 l Milch“, „Salz“
    const m = /^(\d+(?:[.,]\d+)?|\d+\/\d+|½|¼|¾)\s*(g|kg|ml|l|el|tl|stk\.?|prise|bund|dose|dosen|becher|pck\.?|packung|tasse|tassen|zehe|zehen|scheibe|scheiben)?\.?\s+(.+)$/i.exec(e.text);
    if (m) {
      const roh = { '½': '0.5', '¼': '0.25', '¾': '0.75' }[m[1]] || m[1];
      e.menge = roh.includes('/') ? roh.split('/')[0] / roh.split('/')[1] : Number(roh.replace(',', '.'));
      e.einheit = m[2] ? ({ el: 'EL', tl: 'TL' }[m[2].toLowerCase()] || m[2]) : '';
      e.text = m[3];
    } else { e.menge = ''; e.einheit = ''; }
  }
  return Object.assign(e, extra);
}

// ---------- Startseite: Vorschau ----------
function vorschau3(l) {
  const e = l.eintraege;
  if (l.typ === 'wunsch') {
    const offen = e.filter((x) => !x.erledigt);
    const summe = offen.reduce((s, x) => s + (Number(x.preis) || 0), 0);
    const leute = [...new Set(offen.map((x) => x.fuer).filter(Boolean))];
    return { zeile: offen.length ? `${offen.length} ${offen.length === 1 ? 'Idee' : 'Ideen'}${leute.length ? ' für ' + leute.slice(0, 3).join(', ') : ''}${summe ? ' · ' + euro(summe) : ''}` : 'Alles besorgt', anteil: e.length ? 1 - offen.length / e.length : null };
  }
  if (l.typ === 'rezept') return { zeile: e.length ? `${e.length} Zutaten · ${l.portionen || 4} Portionen: ${e.slice(0, 3).map((x) => x.text).join(', ')}${e.length > 3 ? ' …' : ''}` : 'Noch keine Zutaten', anteil: null };
  if (l.typ === 'verliehen') {
    const offen = e.filter((x) => !x.erledigt);
    const ueber = offen.filter((x) => x.bis && tageBis(x.bis) < 0).length;
    const an = offen.filter((x) => x.richtung !== 'von').length;
    return { zeile: offen.length ? `${an} verliehen · ${offen.length - an} geliehen${ueber ? ` · ${ueber} überfällig` : ''}` : 'Alles zurück', anteil: null, warn: ueber > 0 };
  }
  if (l.typ === 'zaehler') {
    return { zeile: e.length ? e.map((z) => { const a = letzteAblesung(z); return `${z.text}: ${a ? zahlText(a.stand) + ' ' + z.einheit : '–'}`; }).slice(0, 3).join(' · ') : 'Noch kein Zähler', anteil: null };
  }
  return null;
}

// ---------- Teilen / Drucken als Text ----------
function alsText3(l, z) {
  if (l.typ === 'wunsch') {
    const leute = [...new Set(l.eintraege.map((e) => e.fuer || ''))];
    for (const p of leute) {
      z.push('', `_${p || 'Ohne Person'}_`);
      for (const e of l.eintraege.filter((x) => (x.fuer || '') === p)) z.push(`${e.erledigt ? '☑' : '☐'} ${e.text}${e.anlass ? ` (${e.anlass})` : ''}${e.preis !== '' && e.preis !== undefined ? ' – ' + euro(e.preis) : ''}${e.link ? ' ' + e.link : ''}`);
    }
  }
  if (l.typ === 'rezept') {
    z.push('', `_Zutaten für ${l.portionen || 4} Portionen_`);
    for (const e of l.eintraege) z.push(`• ${e.menge !== '' ? zahlText(e.menge) + ' ' : ''}${e.einheit ? e.einheit + ' ' : ''}${e.text}`);
    if ((l.text || '').trim()) z.push('', '_Zubereitung_', l.text.trim());
  }
  if (l.typ === 'verliehen') {
    for (const [r, titel] of [['an', 'Verliehen'], ['von', 'Geliehen']]) {
      const es = l.eintraege.filter((e) => !e.erledigt && (e.richtung || 'an') === r);
      if (!es.length) continue;
      z.push('', `_${titel}_`);
      for (const e of es) z.push(`☐ ${e.text} – ${r === 'an' ? 'an' : 'von'} ${e.person || '?'} seit ${datumKurz(e.seit)}${e.bis ? `, zurück bis ${datumKurz(e.bis)}` : ''}`);
    }
  }
  if (l.typ === 'zaehler') {
    for (const zl of l.eintraege) {
      const a = sortierteAblesungen(zl);
      z.push('', `_${zl.text} (${zl.einheit})_`);
      a.slice(-6).forEach((x, i, arr) => { const v = i ? x.stand - arr[i - 1].stand : null; z.push(`• ${datumKurz(x.datum)}: ${zahlText(x.stand)}${v !== null ? ` (+${zahlText(Math.round(v * 100) / 100)})` : ''}`); });
      const h = hochrechnung(zl);
      if (h) z.push(`*≈ ${zahlText(Math.round(h.jahr))} ${zl.einheit} im Jahr${h.kosten ? ' · ' + euro(h.kosten) : ''}*`);
    }
  }
}

// =====================================================================
// Wunschliste
// =====================================================================
function zeichneWunsch(c, l) {
  const leute = [...new Set(l.eintraege.map((e) => e.fuer || ''))].sort((a, b) => (!a) - (!b) || a.localeCompare(b, 'de'));
  const alle = [...new Set(l.eintraege.map((e) => e.fuer).filter(Boolean))];
  const zeile = (e) => `<li class="zeile wunsch ${e.erledigt ? 'erledigt' : ''}" data-id="${e.id}">
    <label class="haken" title="Besorgt"><input type="checkbox" ${e.erledigt ? 'checked' : ''} aria-label="Besorgt"><span></span></label>
    <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Geschenkidee">
    <select data-feld="anlass" class="w-anlass ${e.anlass ? 'an' : ''}" title="Anlass" aria-label="Anlass">${ANLAESSE.map((a) => `<option value="${a}" ${e.anlass === a ? 'selected' : ''}>${a || 'Anlass'}</option>`).join('')}</select>
    <span class="w-preis"><input type="text" inputmode="decimal" data-feld="preis" value="${esc(geldText(e.preis))}" placeholder="Preis" aria-label="Preis"><small>€</small></span>
    ${e.link ? `<a class="icon-btn klein" href="${esc(e.link)}" target="_blank" rel="noopener" title="${esc(e.link)}">${sym('link')}</a>` : ''}
    <button type="button" class="icon-btn klein w-link" title="${e.link ? 'Link ändern' : 'Link hinzufügen (z. B. Shop)'}">${sym(e.link ? 'stift' : 'link')}</button>
    <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`;
  const summe = (es) => es.filter((e) => !e.erledigt).reduce((s, e) => s + (Number(e.preis) || 0), 0);
  c.innerHTML = `${neuZeile(l, `<input name="fuer" class="neu-person" placeholder="für wen?" list="w-leute" aria-label="Für wen"><datalist id="w-leute">${alle.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>`, 'Geschenkidee …')}
    ${l.eintraege.length ? leute.map((p) => {
      const es = l.eintraege.filter((e) => (e.fuer || '') === p);
      const s = summe(es);
      return `<section class="gruppe"><h3>${sym('wunsch')} ${esc(p || 'Ohne Person')} <span class="zahl">${es.filter((e) => e.erledigt).length}/${es.length}</span>${s ? `<span class="w-summe">noch ${euro(s)}</span>` : ''}</h3>
        <ul class="zeilen">${[...es.filter((e) => !e.erledigt), ...es.filter((e) => e.erledigt)].map(zeile).join('')}</ul></section>`;
    }).join('') + (summe(l.eintraege) ? `<div class="m-summe"><span>Noch zu besorgen <b>${euro(summe(l.eintraege))}</b></span></div>` : '')
    : '<div class="leer">Geschenkideen sammeln: oben eintippen, dazu für wen. Anlass, Preis und Link kannst du danach setzen.</div>'}`;
  const neu = () => zeichneWunsch(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = eingabeText(f); if (!t) return;
    for (const teil of t.split(/\n/).map((x) => x.replace(/^[-•*☐☑\s]+/, '').trim()).filter(Boolean)) l.eintraege.push(eintragNeu(l, teil, { fuer: f.fuer.value.trim() }));
    geaendert(l); const p = f.fuer.value; neu();
    $('.neu-eingabe [name=fuer]', c).value = p; $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  $$('.w-link', c).forEach((b) => b.addEventListener('click', async () => {
    const e = l.eintraege.find((x) => x.id === b.closest('[data-id]').dataset.id);
    const { wert, form } = await dialog({ titel: 'Link', inhalt: `<label class="feld">Adresse (z. B. vom Shop)<input name="url" value="${esc(e.link || '')}" placeholder="https://…"></label>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
    if (!wert) return;
    let u = form.url.value.trim();
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    e.link = u; geaendert(l); neu();
  }));
  $$('[data-feld=preis]', c).forEach((i) => i.addEventListener('change', () => { i.value = geldText(zahl(i.value)); neu(); }));
  $$('[data-feld=anlass]', c).forEach((s) => s.addEventListener('change', () => s.classList.toggle('an', !!s.value)));
  zeilenEreignisse(c, l, neu);
}

// =====================================================================
// Rezept
// =====================================================================
// Menge für andere Portionen; Zählbares (Eier, Dosen, Zehen …) wird auf ganze Stück aufgerundet
function skaliert(e, faktor) {
  if (e.menge === '' || e.menge === undefined) return '';
  const v = e.menge * faktor;
  const zaehlbar = !e.einheit || /^(stk|dose|dosen|becher|pck|packung|zehe|zehen|scheibe|scheiben|bund)\.?$/i.test(e.einheit);
  return faktor !== 1 && zaehlbar ? Math.ceil(v - 1e-9) : Math.round(v * 100) / 100;
}
const rezeptPortionen = {};   // angezeigte Portionen je Rezept (nur in dieser Sitzung)
function zeichneRezept(c, l) {
  l.portionen = l.portionen || 4;
  const p = rezeptPortionen[l.id] || l.portionen;
  const faktor = p / l.portionen;
  const menge = (e) => zahlText(skaliert(e, faktor));
  c.innerHTML = `<div class="rezept">
    <div class="rz-kopf">
      <span class="rz-portionen">${sym('rezept')} <button type="button" class="icon-btn klein" data-p="-1" title="Weniger">−</button><b>${zahlText(p)}</b><button type="button" class="icon-btn klein" data-p="1" title="Mehr">+</button> Portionen
        ${p !== l.portionen ? `<button type="button" class="text-btn" data-p="0">zurück auf ${zahlText(l.portionen)}</button><button type="button" class="text-btn" id="rz-fest" title="Das Rezept auf diese Portionen umstellen">so speichern</button>` : ''}</span>
      <button type="button" class="haupt klein" id="rz-einkauf">${sym('einkauf')} Auf die Einkaufsliste</button>
    </div>
    <div class="rz-spalten">
      <section><h3>Zutaten</h3>
        ${neuZeile(l, '', 'Zutat, z. B. 500 g Mehl …')}
        ${l.eintraege.length ? `<ul class="zeilen">${l.eintraege.map((e) => `<li class="zeile rz-zutat" data-id="${e.id}">
          <span class="griff" title="Verschieben">${sym('griff')}</span>
          <span class="rz-menge ${faktor !== 1 && e.menge !== '' ? 'skaliert' : ''}">${menge(e)} ${esc(e.einheit || '')}</span>
          <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Zutat">
          <button type="button" class="icon-btn klein rz-bearbeiten" title="Menge ändern">${sym('stift')}</button>
          <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`).join('')}</ul>` : '<div class="leer">Zutaten eintippen, z. B. „500 g Mehl“, „3 Eier“, „1 Prise Salz“. Mit „Mehrere“ auch gleich alle auf einmal.</div>'}
      </section>
      <section><h3>Zubereitung</h3><textarea id="rz-text" placeholder="1. Mehl und Eier verrühren …" spellcheck="true">${esc(l.text || '')}</textarea></section>
    </div></div>`;
  const neu = () => zeichneRezept(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const t = eingabeText(ev.currentTarget); if (!t) return;
    for (const teil of t.split(/\n/).map((x) => x.replace(/^[-•*☐☑\s]+/, '').trim()).filter(Boolean)) l.eintraege.push(eintragNeu(l, teil));
    geaendert(l); neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  const t = $('#rz-text', c);
  const hoehe = () => { t.style.height = 'auto'; t.style.height = Math.max(260, t.scrollHeight + 4) + 'px'; };
  t.addEventListener('input', () => { l.text = t.value; geaendert(l); hoehe(); });
  requestAnimationFrame(hoehe);
  $$('[data-p]', c).forEach((b) => b.addEventListener('click', () => {
    const d = Number(b.dataset.p);
    rezeptPortionen[l.id] = d === 0 ? l.portionen : Math.max(1, p + d);
    neu();
  }));
  $('#rz-fest', c)?.addEventListener('click', () => {
    for (const e of l.eintraege) if (e.menge !== '') e.menge = skaliert(e, faktor);
    l.portionen = p; delete rezeptPortionen[l.id]; geaendert(l); neu(); toast(`Rezept jetzt für ${p} Portionen`);
  });
  $$('.rz-bearbeiten', c).forEach((b) => b.addEventListener('click', async () => {
    const e = l.eintraege.find((x) => x.id === b.closest('[data-id]').dataset.id);
    const { wert, form } = await dialog({ titel: e.text, inhalt: `<p class="hinweis">Menge für ${zahlText(l.portionen)} Portionen</p><div class="zwei"><label class="feld">Menge<input name="menge" inputmode="decimal" value="${esc(zahlText(e.menge))}"></label><label class="feld">Einheit<input name="einheit" value="${esc(e.einheit || '')}" list="rz-einheiten"></label></div><datalist id="rz-einheiten">${['g', 'kg', 'ml', 'l', 'EL', 'TL', 'Stk.', 'Prise', 'Bund', 'Dose', 'Becher', 'Pck.', 'Tasse', 'Zehe'].map((x) => `<option value="${x}">`).join('')}</datalist>`, knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Speichern', wert: true, primaer: true }] });
    if (!wert) return;
    const m = zahl(form.menge.value);
    e.menge = form.menge.value.trim() === '' || isNaN(m) ? '' : m; e.einheit = form.einheit.value.trim();
    geaendert(l); neu();
  }));
  $('#rz-einkauf', c).addEventListener('click', () => rezeptInEinkauf(l, faktor));
  zeilenEreignisse(c, l, neu);
  ziehbar(c, l, neu);
}
async function rezeptInEinkauf(l, faktor) {
  if (!l.eintraege.length) { toast('Noch keine Zutaten'); return; }
  const ziele = aktive().filter((x) => x.typ === 'einkauf');
  const mengeText = (e) => (e.menge === '' ? '' : `${zahlText(skaliert(e, faktor))}${e.einheit ? ' ' + e.einheit : ''}`);
  const { wert, form } = await dialog({ titel: 'Auf die Einkaufsliste', inhalt: `<p class="hinweis">Haken weg bei allem, was du schon zu Hause hast.</p>
      <ul class="rz-auswahl">${l.eintraege.map((e) => `<li><label><input type="checkbox" name="z" value="${e.id}" checked> <span>${esc(mengeText(e))}</span> ${esc(e.text)}</label></li>`).join('')}</ul>
      <label class="feld">Einkaufsliste<select name="ziel">${ziele.map((z) => `<option value="${z.id}">${esc(z.titel)}</option>`).join('')}<option value="neu">+ Neue Einkaufsliste anlegen</option></select></label>`,
    knoepfe: [{ label: 'Abbrechen', wert: false }, { label: 'Hinzufügen', wert: true, primaer: true }] });
  if (!wert) return;
  const ids = [...form.querySelectorAll('[name=z]:checked')].map((x) => x.value);
  if (!ids.length) return;
  const ziel = form.ziel.value === 'neu' ? neueListe('einkauf', 'Einkaufsliste') : finde(form.ziel.value);
  let neuDazu = 0, zusammen = 0;
  for (const e of l.eintraege.filter((x) => ids.includes(x.id))) {
    const da = ziel.eintraege.find((x) => !x.erledigt && x.text.toLowerCase() === e.text.toLowerCase());
    const m = mengeText(e);
    if (da) { da.menge = [da.menge, m].filter(Boolean).join(' + '); zusammen++; continue; }
    const n = eintragNeu(ziel, e.text);
    n.menge = m; ziel.eintraege.push(n); neuDazu++;
  }
  geaendert(ziel);
  toast(`${neuDazu + zusammen} Zutaten auf „${ziel.titel}“${zusammen ? ` (${zusammen} schon drauf, Menge ergänzt)` : ''}`, { label: 'Öffnen', tun: () => oeffnen(ziel.id) });
}

// =====================================================================
// Verliehen / Geliehen
// =====================================================================
function zeichneVerliehen(c, l) {
  const offen = l.eintraege.filter((e) => !e.erledigt).sort((a, b) => (a.bis || '9999').localeCompare(b.bis || '9999') || (a.seit || '').localeCompare(b.seit || ''));
  const zurueck = l.eintraege.filter((e) => e.erledigt).sort((a, b) => (b.erledigtAm || 0) - (a.erledigtAm || 0));
  const personen = [...new Set(l.eintraege.map((e) => e.person).filter(Boolean))];
  const zeile = (e) => {
    const st = e.erledigt || !e.bis ? '' : dringlichkeit(e.bis);
    const tage = e.seit ? -tageBis(e.seit) : null;
    return `<li class="zeile verliehen ${e.erledigt ? 'erledigt' : ''} ${st ? 'd-' + st : ''}" data-id="${e.id}">
      <label class="haken" title="Zurück"><input type="checkbox" ${e.erledigt ? 'checked' : ''} aria-label="Zurück"><span></span></label>
      <input type="text" class="zeile-text" data-feld="text" value="${esc(e.text)}" aria-label="Gegenstand">
      <span class="v-wer ${e.richtung === 'von' ? 'von' : 'an'}">${e.richtung === 'von' ? 'von' : 'an'} <input type="text" data-feld="person" value="${esc(e.person || '')}" placeholder="wem?" list="v-leute" aria-label="Person"></span>
      <span class="v-seit" title="seit ${datumKurz(e.seit)}">${e.erledigt ? `zurück ${e.erledigtAm ? new Date(e.erledigtAm).toLocaleDateString('de-DE') : ''}` : tage === null ? '' : tage === 0 ? 'seit heute' : `seit ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}`}</span>
      ${e.bis ? `<span class="faellig ${st}" title="zurück bis ${datumKurz(e.bis)}">${tageBis(e.bis) < 0 ? `${-tageBis(e.bis)} ${tageBis(e.bis) === -1 ? "Tag" : "Tage"} überfällig` : "Rückgabe " + relativ(e.bis)}</span>` : ''}
      <label class="datum-btn icon-btn klein" title="${e.bis ? 'Zurück bis ' + datumKurz(e.bis) : 'Zurück bis … (optional)'}">${sym('todo')}<input type="date" data-feld="bis" data-neu value="${esc(e.bis || '')}" aria-label="Zurück bis"></label>
      <button type="button" class="icon-btn klein weg" title="Löschen">${sym('x')}</button></li>`;
  };
  const liste = verliehenFilter === 'offen' ? offen : verliehenFilter === 'zurueck' ? zurueck : [...offen, ...zurueck];
  const gruppe = (r, titel) => { const es = liste.filter((e) => (e.richtung || 'an') === r); return es.length ? `<section class="gruppe"><h3>${titel} <span class="zahl">${es.length}</span></h3><ul class="zeilen">${es.map(zeile).join('')}</ul></section>` : ''; };
  c.innerHTML = `${neuZeile(l, `<select name="richtung" aria-label="Richtung" title="Richtung"><option value="an">verliehen an</option><option value="von">geliehen von</option></select>
      <input name="person" class="neu-person" placeholder="wem / von wem?" list="v-leute" aria-label="Person">
      <label class="datum-btn icon-btn klein" title="Zurück bis … (optional)">${sym('todo')}<input type="date" name="bis" aria-label="Zurück bis"></label>`, 'Was? z. B. Bohrmaschine …')}
    <datalist id="v-leute">${personen.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>
    <div class="tabs">${[['offen', `Unterwegs (${offen.length})`], ['zurueck', `Zurück (${zurueck.length})`], ['alle', 'Alle']].map(([k, t]) => `<button type="button" data-tab="${k}" class="${verliehenFilter === k ? 'aktiv' : ''}">${t}</button>`).join('')}</div>
    ${liste.length ? gruppe('an', 'Verliehen – habe ich jemandem gegeben') + gruppe('von', 'Geliehen – muss ich zurückgeben') : `<div class="leer">${verliehenFilter === 'offen' ? 'Nichts unterwegs. Oben eintragen, was du verleihst oder dir leihst.' : 'Noch nichts.'}</div>`}`;
  const neu = () => zeichneVerliehen(c, l);
  $('.neu-eingabe', c).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget; const t = eingabeText(f); if (!t) return;
    for (const teil of t.split(/\n/).map((x) => x.trim()).filter(Boolean)) l.eintraege.push(eintragNeu(l, teil, { richtung: f.richtung.value, person: f.person.value.trim(), bis: f.bis.value }));
    geaendert(l); verliehenFilter = 'offen'; neu(); $('.neu-eingabe input[name=text]', c).focus();
  });
  einfuegenMehrzeilig(c);
  $$('.datum-btn input', c).forEach((i) => i.addEventListener('click', (ev) => { try { ev.preventDefault(); i.showPicker(); } catch {} }));
  $$('[data-tab]', c).forEach((b) => b.addEventListener('click', () => { verliehenFilter = b.dataset.tab; neu(); }));
  zeilenEreignisse(c, l, neu, (e, an) => {
    e.erledigt = an; e.erledigtAm = an ? Date.now() : null; geaendert(l); neu();
    if (an) toast(`„${e.text}“ ist zurück`, { label: 'Rückgängig', tun: () => { e.erledigt = false; e.erledigtAm = null; geaendert(l); neu(); } });
  });
}

// =====================================================================
// Zählerstände
// =====================================================================
const sortierteAblesungen = (z) => [...(z.ablesungen || [])].sort((a, b) => a.datum.localeCompare(b.datum));
const letzteAblesung = (z) => sortierteAblesungen(z).slice(-1)[0];
function hochrechnung(z) {
  const a = sortierteAblesungen(z);
  if (a.length < 2) return null;
  const tage = (new Date(a[a.length - 1].datum) - new Date(a[0].datum)) / 864e5;
  if (tage < 1) return null;
  const proTag = (a[a.length - 1].stand - a[0].stand) / tage;
  return { proTag, jahr: proTag * 365, kosten: z.preis ? proTag * 365 * z.preis : 0 };
}
function zaehlerDialog(z) {
  return dialog({ titel: z ? 'Zähler bearbeiten' : 'Neuer Zähler', inhalt: `
      <label class="feld">Name<input name="name" value="${esc(z?.text || '')}" placeholder="z. B. Strom, Wasser, Gas, Wärmepumpe"></label>
      <div class="zwei"><label class="feld">Einheit<input name="einheit" value="${esc(z?.einheit || 'kWh')}" list="z-einheiten"></label>
      <label class="feld">Preis pro Einheit (optional)<input name="preis" inputmode="decimal" value="${esc(z?.preis ? String(z.preis).replace('.', ',') : '')}" placeholder="z. B. 0,32 €"></label></div>
      <datalist id="z-einheiten"><option value="kWh"><option value="m³"><option value="l"><option value="Std."></datalist>`,
    knoepfe: [...(z ? [{ label: 'Zähler löschen', wert: 'weg', gefahr: true }] : []), { label: 'Abbrechen', wert: false }, { label: z ? 'Speichern' : 'Anlegen', wert: true, primaer: true }] });
}
function zeichneZaehler(c, l) {
  const karte = (z) => {
    const a = sortierteAblesungen(z);
    const h = hochrechnung(z);
    const perioden = a.slice(1).map((x, i) => { const v = x.stand - a[i].stand; const t = Math.max(1, (new Date(x.datum) - new Date(a[i].datum)) / 864e5); return { bis: x.datum, v, proTag: v / t }; });
    const max = Math.max(...perioden.map((p) => p.proTag), 0);
    const balken = perioden.slice(-12);
    return `<section class="m-karte z-karte" data-id="${z.id}">
      <div class="m-kopf"><span class="m-art">${sym('zaehler')} ${esc(z.text)}</span><small class="z-einheit">${esc(z.einheit)}${z.preis ? ' · ' + geldText(z.preis) + ' €' : ''}</small>
        <button type="button" class="icon-btn klein z-bearbeiten" title="Zähler bearbeiten">${sym('stift')}</button></div>
      <form class="z-neu" autocomplete="off"><input type="date" name="datum" value="${heuteISO()}" aria-label="Datum"><input name="stand" inputmode="decimal" placeholder="Stand ablesen …" aria-label="Zählerstand"><button type="submit" class="haupt klein">Eintragen</button></form>
      ${a.length ? `<div class="z-zahlen">
          <span>Letzter Stand <b>${zahlText(a[a.length - 1].stand)}</b> <small>${datumKurz(a[a.length - 1].datum)}</small></span>
          ${h ? `<span>pro Tag <b>${zahlText(Math.round(h.proTag * 100) / 100)}</b></span><span>aufs Jahr <b>≈ ${zahlText(Math.round(h.jahr))}</b>${h.kosten ? ` <small>≈ ${euro(h.kosten)}</small>` : ''}</span>` : '<span class="m-leer">Ab dem zweiten Stand rechne ich den Verbrauch aus.</span>'}
        </div>
        ${balken.length > 1 ? `<div class="z-balken" title="Verbrauch pro Tag je Zeitraum">${balken.map((p) => `<span style="height:${max ? Math.max(4, p.proTag / max * 100) : 4}%" title="bis ${datumKurz(p.bis)}: ${zahlText(Math.round(p.v * 100) / 100)} ${esc(z.einheit)} (${zahlText(Math.round(p.proTag * 100) / 100)} pro Tag)"></span>`).join('')}</div>` : ''}
        <details class="z-verlauf"><summary>Alle Stände (${a.length})</summary><table>${[...a].reverse().map((x, i, r) => { const vor = r[i + 1]; return `<tr><td>${datumKurz(x.datum)}</td><td class="r">${zahlText(x.stand)}</td><td class="r leise">${vor ? '+' + zahlText(Math.round((x.stand - vor.stand) * 100) / 100) : ''}</td><td><button type="button" class="icon-btn klein z-weg" data-a="${x.id}" title="Stand löschen">${sym('x')}</button></td></tr>`; }).join('')}</table></details>`
      : '<div class="m-leer">Noch kein Stand eingetragen.</div>'}
    </section>`;
  };
  c.innerHTML = `<div class="m-neu"><button type="button" class="leise klein" id="z-dazu">${sym('plus')} Zähler hinzufügen</button></div>
    ${l.eintraege.length ? `<div class="m-karten">${l.eintraege.map(karte).join('')}</div>` : '<div class="leer">Lege deine Zähler an (Strom, Wasser, Gas …) und trag ab und zu den Stand ein. Ich rechne den Verbrauch pro Tag und aufs Jahr hoch.</div>'}`;
  const neu = () => zeichneZaehler(c, l);
  $('#z-dazu', c).addEventListener('click', async () => {
    const { wert, form } = await zaehlerDialog(null);
    if (!wert || !form.name.value.trim()) return;
    l.eintraege.push({ id: uid(), text: form.name.value.trim(), einheit: form.einheit.value.trim() || 'kWh', preis: zahl(form.preis.value) || 0, ablesungen: [] });
    geaendert(l); neu();
  });
  $$('.z-karte', c).forEach((k) => {
    const z = l.eintraege.find((x) => x.id === k.dataset.id);
    $('.z-neu', k).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = ev.currentTarget; const s = zahl(f.stand.value);
      if (isNaN(s) || !f.datum.value) { toast('Bitte Datum und Zählerstand eingeben'); return; }
      const letzte = letzteAblesung(z);
      z.ablesungen = z.ablesungen || [];
      z.ablesungen.push({ id: uid(), datum: f.datum.value, stand: s });
      geaendert(l); neu();
      if (letzte && f.datum.value >= letzte.datum && s < letzte.stand) toast('Achtung: kleiner als der letzte Stand – Zähler getauscht oder vertippt?');
    });
    $('.z-bearbeiten', k).addEventListener('click', async () => {
      const { wert, form } = await zaehlerDialog(z);
      if (wert === 'weg') {
        if (!(await bestaetigen('Zähler löschen?', `„${z.text}“ mit allen ${(z.ablesungen || []).length} Ständen löschen?`))) return;
        l.eintraege.splice(l.eintraege.indexOf(z), 1); geaendert(l); neu(); return;
      }
      if (!wert) return;
      z.text = form.name.value.trim() || z.text; z.einheit = form.einheit.value.trim(); z.preis = zahl(form.preis.value) || 0;
      geaendert(l); neu();
    });
    $$('.z-weg', k).forEach((b) => b.addEventListener('click', () => {
      const i = z.ablesungen.findIndex((x) => x.id === b.dataset.a); const x = z.ablesungen[i];
      z.ablesungen.splice(i, 1); geaendert(l); neu();
      toast('Stand gelöscht', { label: 'Rückgängig', tun: () => { z.ablesungen.splice(i, 0, x); geaendert(l); neu(); } });
    }));
  });
}
