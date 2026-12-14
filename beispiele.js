/* MultiNote – Vorführung: für jede Kachel eine ausgefüllte Beispiel-Liste.
   Läuft nur unter ?beispiel und hat einen eigenen Speicher – echte Listen bleiben unberührt. */
const Beispiel = {
  an: new URLSearchParams(location.search).has('beispiel'),
};

async function beispieleAnlegen() {
  const tag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const vor = (min) => Date.now() - min * 60000;          // „zuletzt geändert“ gestaffelt
  const fertig = (l, min, pin) => { l.geaendert = vor(min); l.erstellt = vor(min + 600); if (pin) l.angepinnt = true; return l; };
  const neu = (l, text, extra) => { const e = eintragNeu(l, text, extra); l.eintraege.push(e); return e; };
  const vorlage = (id) => ausVorlage(FERTIGE_VORLAGEN.find((v) => v.id === id));

  // 1 Einkaufsliste – mit Mengen, Abteilungen, Preisen, zwei schon im Wagen
  const ek = neueListe('einkauf', 'Wocheneinkauf');
  ek.preise = true;
  for (const [t, p, ok] of [['2 Milch', 1.19], ['Brot', 2.49, true], ['10 Eier', 2.99], ['500 g Hackfleisch', 4.49], ['1 kg Tomaten', 2.79], ['Gurke', 0.69, true], ['Bananen', 1.49], ['Kaffee', 6.99], ['Butter', 2.29], ['Toilettenpapier', 3.95]]) {
    const e = neu(ek, t); e.preis = p; if (ok) e.erledigt = true;
  }
  fertig(ek, 5, true);

  // 2 Checkliste
  const cl = neueListe('checkliste', 'Hausputz Samstag');
  ['Staubsaugen', 'Böden wischen', 'Bad putzen', 'Küche putzen', 'Betten beziehen', 'Müll rausbringen', 'Fenster putzen'].forEach((t, i) => { const e = neu(cl, t); if (i < 3) e.erledigt = true; });
  fertig(cl, 40);

  // 3 To-Do – überfällig, heute, bald, wiederkehrend, mit Erinnerung und Priorität
  const td = neueListe('todo', 'Haus & Garten');
  neu(td, 'Rasen mähen', { faellig: tag(-1) });
  neu(td, 'Handwerker wegen Dachrinne anrufen', { faellig: tag(0), prio: true, erinnerung: tag(0) + 'T17:00' });
  neu(td, 'Winterreifen aufziehen lassen', { faellig: tag(3) });
  neu(td, 'Zählerstände ablesen', { faellig: tag(9), wiederholung: 'monatlich' });
  neu(td, 'Hecke schneiden', { faellig: tag(20) });
  const er = neu(td, 'Müll-Kalender aufhängen'); er.erledigt = true; er.erledigtAm = vor(300);
  fertig(td, 15, true);

  // 3b To-Do++ – Spalten wie Excel: Wer, Kontakt, Kosten, Notiz
  const tp = tpVorbereiten(neueListe('todoplus', 'Gartenhaus bauen'));
  const [sWer, sKontakt] = tp.spalten;
  const sKosten = { id: uid(), name: 'Kosten', art: 'zahl' };
  tp.spalten.splice(2, 0, sKosten);
  ['Ich', 'Bruder', 'Firma'].forEach((w) => optionDazu(sWer, w));
  const zp = (text, faellig, wer, kontakt, kosten, notiz, prio) => { const e = neu(tp, text, { faellig: faellig === null ? '' : tag(faellig), prio: !!prio }); e.werte = {}; if (wer) e.werte[sWer.id] = wer; if (kontakt) e.werte[sKontakt.id] = kontakt; if (kosten) e.werte[sKosten.id] = kosten; if (notiz) e.werte[tp.spalten[3].id] = notiz; return e; };
  zp('Baugenehmigung klären', -2, 'Ich', { name: 'Bauamt', person: 'Frau Berger', tel: '0123 45678-0', mail: 'bauamt@example.org', info: 'Di und Do 8–12 Uhr' }, 0, 'Bis 30 m³ meist genehmigungsfrei', true);
  zp('Fundament gießen', 6, 'Firma', { name: 'Bau Müller GmbH', tel: '0123 98765', web: 'example.org' }, 850, 'Angebot liegt vor');
  zp('Holz bestellen', 9, 'Bruder', { name: 'Holzhandel Nord', tel: '0123 55555', adresse: 'Industriestraße 4' }, 2300);
  zp('Dachpappe und Schrauben kaufen', 14, 'Ich', null, 180);
  zp('Aufbau-Wochenende planen', 21, 'Bruder', null, 0, 'Grill und Getränke für die Helfer');
  fertig(tp, 20);

  // 4 Packliste – Vorlage Kroatien, teilweise gepackt
  const pk = vorlage('v-kroatien'); pk.titel = 'Kroatien Sommer';
  pk.eintraege.forEach((e, i) => { if (i % 3 === 0) e.erledigt = true; });
  fertig(pk, 90);

  // 5 Kostenrechner – Umbau mit Budget, teils bezahlt
  const ko = vorlage('v-umbau'); ko.titel = 'Umbau Bad';
  ko.eintraege.forEach((e, i) => { if (i < 2) { e.bezahlt = true; e.tatsaechlich = Math.round(e.menge * e.preis * 0.95); } });
  fertig(ko, 120);

  // 6 Materialrechner – Bad: Fliesen, Kleber, Farbe
  const ma = neueListe('material', 'Material Bad');
  ma.eintraege.push(
    { id: uid(), art: 'fliesen', titel: 'Bad Boden', w: { flaeche: '2,4*1,8', verschnitt: 10, paket: 1.44, preis: 39.9 } },
    { id: uid(), art: 'kleber', titel: 'Bad Boden', w: { flaeche: '4,32', verbrauch: 4, sack: 25, preis: 17.5 } },
    { id: uid(), art: 'farbe', titel: 'Decke und Wände', w: { flaeche: 28, anstriche: 2, ergiebig: 7, eimer: 10, preis: 49 } },
  );
  fertig(ma, 130);

  // 7 Wunschliste
  const wu = neueListe('wunsch', 'Weihnachtsgeschenke');
  neu(wu, 'Kochbuch Kroatische Küche', { fuer: 'Mama', anlass: 'Weihnachten', preis: 24.9 });
  neu(wu, 'Akkuschrauber-Bitset', { fuer: 'Papa', anlass: 'Weihnachten', preis: 29.99 });
  neu(wu, 'Lego Feuerwehr', { fuer: 'Luka', anlass: 'Weihnachten', preis: 39.99, link: 'https://www.lego.com' });
  const wg = neu(wu, 'Schal', { fuer: 'Ana', anlass: 'Weihnachten', preis: 19.95 }); wg.erledigt = true;
  fertig(wu, 200);

  // 8 Rezept – mit Zubereitung, umrechenbar, → Einkaufsliste
  const re = neueListe('rezept', 'Palatschinken');
  re.portionen = 4;
  ['250 g Mehl', '500 ml Milch', '3 Eier', '1 Prise Salz', '2 EL Zucker', '1 EL Öl', '1 Glas Marmelade'].forEach((t) => neu(re, t));
  re.text = 'Mehl, Milch, Eier, Salz und Zucker glatt rühren, 15 Minuten ruhen lassen.\nPfanne mit etwas Öl heiß machen, dünn ausbacken.\nMit Marmelade oder Nutella füllen und einrollen.';
  fertig(re, 260);

  // 9 Verliehen – an / von, eins überfällig
  const vl = neueListe('verliehen', 'Verliehen & geliehen');
  neu(vl, 'Bohrmaschine', { richtung: 'an', person: 'Marko', seit: tag(-30), bis: tag(-4) });
  neu(vl, 'Leiter 3 m', { richtung: 'an', person: 'Nachbar Huber', seit: tag(-6), bis: tag(8) });
  neu(vl, 'Buch „Der Medicus“', { richtung: 'von', person: 'Ana', seit: tag(-14), bis: '' });
  fertig(vl, 320);

  // 10 Zählerstände – mit Preisen und Ablesungen der letzten Monate
  const zs = vorlage('v-zaehler'); zs.titel = 'Zählerstände Haus';
  const verlauf = { Strom: [0.32, 18450, 11], Wasser: [2.6, 812, 0.35], Gas: [0.12, 5320, 6] };
  for (const z of zs.eintraege) {
    const [preis, start, proTag] = verlauf[z.text]; z.preis = preis;
    z.ablesungen = [150, 120, 90, 60, 30, 2].map((d, i) => ({ id: uid(), datum: tag(-d), stand: Math.round((start + (150 - d) * proTag * (0.9 + (i % 3) * 0.1)) * 10) / 10 }));
  }
  fertig(zs, 400);

  // 11 Notiz – mit Rechnen
  const no = neueListe('notiz', 'Urlaubskasse Kroatien');
  no.text = 'Ferienwohnung: 7 × 85\nEndreinigung: 1 × 60\nMaut hin und zurück: 2 × 38,50\nVignette Slowenien: 1 × 16\nSumme =\n\nPro Familie: 748 / 2\nTrinkgeld 10 % von 595';
  fertig(no, 25, true);

  // 12 Notiz++ – Text mit Anhängen (Skizze und Liste)
  const np = neueListe('notizplus', 'Gartenhaus planen');
  np.text = 'Fundament: 3 × 2,5 m, Punktfundamente.\nMaterial beim Baumarkt bestellen, Lieferung Samstag.\nSkizze und Angebot hängen unten dran.';
  const skizze = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#F7F6F1"/><rect x="150" y="120" width="300" height="200" fill="none" stroke="#4B5320" stroke-width="6"/><polygon points="130,120 300,40 470,120" fill="none" stroke="#4B5320" stroke-width="6"/><rect x="270" y="230" width="60" height="90" fill="#4B5320" opacity=".3"/><text x="300" y="360" font-family="sans-serif" font-size="22" text-anchor="middle" fill="#333">Gartenhaus 3 m × 2,5 m</text></svg>`;
  const angebot = 'Angebot Baumarkt\r\n\r\nKonstruktionsholz 9 × 9 cm, 12 Stk.   186,00 €\r\nOSB-Platten 22 mm, 14 Stk.             238,00 €\r\nDachpappe, 2 Rollen                    54,00 €\r\nSchrauben und Winkel                   61,50 €\r\n\r\nSumme                                  539,50 €\r\n';
  for (const [name, inhalt, typ] of [['Skizze Gartenhaus.svg', skizze, 'image/svg+xml'], ['Angebot Baumarkt.txt', angebot, 'text/plain']]) {
    const id = uid(); const blob = new Blob([inhalt], { type: typ });
    try { await Anhaenge.speichern(id, blob, name); np.anhaenge.push({ id, name, typ, groesse: blob.size, hinzugefuegt: Date.now() }); } catch {}
  }
  fertig(np, 60);

  Speicher.speichern();
}

// Leiste oben in der Vorführung + Weg hinein (Fußzeile)
function beispielLeiste() {
  if (!Beispiel.an) {
    const f = document.querySelector('.fuss');
    if (f && !f.querySelector('.beispiel-link')) f.insertAdjacentHTML('beforeend', ' · <a class="beispiel-link" href="?beispiel#/">Vorführung mit Beispielen</a>');
    return;
  }
  document.body.classList.add('beispiel');
  if (document.querySelector('.beispiel-leiste')) return;
  document.body.insertAdjacentHTML('afterbegin', `<div class="beispiel-leiste"><span><b>Vorführung</b> – Beispiel-Listen, deine echten Listen sind davon getrennt.</span>
    <span class="beispiel-knoepfe"><button type="button" class="text-btn" id="beispiel-neu">Beispiele zurücksetzen</button><a class="text-btn" href="./#/">Zu meinen Listen</a></span></div>`);
  document.querySelector('#beispiel-neu').addEventListener('click', async () => {
    if (!(await bestaetigen('Beispiele zurücksetzen?', 'Alle Änderungen in der Vorführung gehen verloren, die Beispiel-Listen werden neu angelegt.', 'Zurücksetzen'))) return;
    for (const l of D().listen) for (const a of l.anhaenge || []) await Anhaenge.loeschen(a.id);
    Speicher.ersetzen({ version: 1, listen: [], vorlagen: [], gelernt: {}, einstellungen: {} });
    await beispieleAnlegen(); location.hash = '#/'; zeichnen(true); toast('Beispiele neu angelegt');
  });
}
