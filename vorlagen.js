/* MultiNote – Listenarten, Symbole, fertige Vorlagen und Supermarkt-Abteilungen */
const SYM = {
  einkauf: '<path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/>',
  checkliste: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="m8 12.5 2.7 2.7L16.5 9"/>',
  todo: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="m9 14.8 2 2 4-4"/>',
  notiz: '<path d="M14.5 3.5h-8a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-10z"/><path d="M14.5 3.5v5h5M8.5 12.5h7M8.5 16h5"/>',
  kosten: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><rect x="8" y="5.5" width="8" height="3.5" rx=".6"/><path d="M8.6 13h.01M12 13h.01M15.4 13h.01M8.6 16.8h.01M12 16.8h.01M15.4 16.8h.01" stroke-width="2.4"/>',
  packliste: '<rect x="3.5" y="7" width="17" height="13" rx="2"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M8 7v13M16 7v13"/>',
  notizplus: '<path d="M13.5 3.5h-7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5"/><path d="M8 9h7M8 12.5h4"/><path d="M19.5 12.5l-4.6 4.6a1.8 1.8 0 0 0 2.5 2.5l4.7-4.7a3.2 3.2 0 0 0-4.5-4.5l-4.8 4.8"/>',
  anhang: '<path d="M20 11.5l-7.6 7.6a4.6 4.6 0 0 1-6.5-6.5l7.9-7.9a3.1 3.1 0 0 1 4.4 4.4l-7.9 7.9a1.5 1.5 0 0 1-2.2-2.2l7.3-7.3"/>',
  datei: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5"/>',
  ordner: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  liste: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1"/><circle cx="4.8" cy="12" r="1"/><circle cx="4.8" cy="17.5" r="1"/>',
  material: '<path d="M3.5 20.5h17M5 20.5V10l7-5.5 7 5.5v10.5"/><path d="M9.5 20.5v-6h5v6"/><path d="M14 3.5l2.5 2.5"/>',
  glocke: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  drucken: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="1.5"/><path d="M7 14h10v6.5H7z"/>',
  mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M8.5 21h7"/>',
  rechnen: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M7.5 8.5h3M9 7v3M13.5 8.5h3M7.5 15.5l3-3M10.5 15.5l-3-3M13.5 14h3M13.5 16.5h3"/>',
  wunsch: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19v-3.5h-19zM12 5.5v15"/><path d="M12 5.5C10.5 2.5 7 2.8 7.5 4.6 8 6 12 5.5 12 5.5zM12 5.5c1.5-3 5-2.7 4.5-.9C16 6 12 5.5 12 5.5z"/>',
  rezept: '<path d="M7 10.5a5 5 0 1 1 10 0"/><path d="M5 10.5h14v2.5a7 7 0 0 1-14 0z"/><path d="M8 4c0-1 1-1 1-2M12 4c0-1 1-1 1-2M16 4c0-1 1-1 1-2"/>',
  verliehen: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  zaehler: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5.5"/><circle cx="12" cy="17" r="1.4"/><path d="M4 20.5h16"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  stift: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11z"/><path d="M13.5 7l3.5 3.5"/>',
  handy: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>',
  haken: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  vorlage: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9h17M9 9v11.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  zurueck: '<path d="M15 5l-7 7 7 7"/>',
  suche: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  teilen: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.3 10.8 7.4-4M8.3 13.2l7.4 4"/>',
  mehr: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
  export: '<path d="M12 3.5v11M7.5 10 12 14.5 16.5 10"/><path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  import: '<path d="M12 14.5v-11M7.5 8 12 3.5 16.5 8"/><path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  papierkorb: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  griff: '<circle cx="9" cy="6.5" r="1"/><circle cx="15" cy="6.5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="17.5" r="1"/><circle cx="15" cy="17.5" r="1"/>',
  stern: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  pin: '<path d="M9 3.5h6M10 3.5v6l-3.5 4h11L14 9.5v-6M12 13.5v7"/>',
  wiederholen: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 0 1-13 5.1L4.5 15M4.5 19.5V15H9"/>',
  mond: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  kopieren: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  whatsapp: '<path d="M4 20l1.2-4.2A8 8 0 1 1 8.4 19z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z"/>',
  zuruecksetzen: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9"/>',
};
const sym = (n, k = '') => `<svg class="sym ${k}" viewBox="0 0 24 24" aria-hidden="true">${SYM[n] || ''}</svg>`;

const TYPEN = {
  einkauf:    { name: 'Einkaufsliste', kurz: 'Nach Abteilungen sortiert, mit Menge und Preis', titel: 'Einkaufsliste' },
  checkliste: { name: 'Checkliste',    kurz: 'Abhaken und wiederverwenden', titel: 'Checkliste' },
  todo:       { name: 'To-Do',         kurz: 'Mit Datum, Priorität und Wiederholung', titel: 'To-Do' },
  packliste:  { name: 'Packliste',     kurz: 'Urlaub und Reisen, nach Gruppen', titel: 'Packliste Urlaub' },
  kosten:     { name: 'Kostenrechner', kurz: 'Budget, Material und Arbeit, Summen', titel: 'Kosten' },
  notiz:      { name: 'Notiz',         kurz: 'Freier Text', titel: 'Notiz' },
  material:   { name: 'Materialrechner', kurz: 'Fliesen, Farbe, Kleber, Laminat … wie viel kaufen?', titel: 'Material' },
  wunsch:     { name: 'Wunschliste',   kurz: 'Geschenkideen je Person, mit Anlass, Preis und Link', titel: 'Geschenkideen' },
  rezept:     { name: 'Rezept',        kurz: 'Zutaten mit Portionen, auf die Einkaufsliste', titel: 'Rezept' },
  verliehen:  { name: 'Verliehen',     kurz: 'Was ich verliehen oder geliehen habe', titel: 'Verliehen & geliehen' },
  zaehler:    { name: 'Zählerstände',  kurz: 'Strom, Wasser, Gas: Verbrauch und Hochrechnung', titel: 'Zählerstände' },
  notizplus:  { name: 'Notiz++',       kurz: 'Text mit Anhängen: PDF, Word, Excel, TXT …', titel: 'Notiz++' },
};
const TYP_REIHENFOLGE = ['einkauf', 'checkliste', 'todo', 'packliste', 'kosten', 'material', 'wunsch', 'rezept', 'verliehen', 'zaehler', 'notiz', 'notizplus'];

const ABTEILUNGEN = [
  ['Obst & Gemüse', 'apfel äpfel banane tomate gurke salat zwiebel kartoffel paprika karotte möhre zitrone limette orange mandarine knoblauch obst gemüse beere erdbeer himbeer traube pilz champignon zucchini aubergine avocado kräuter petersilie basilikum lauch brokkoli blumenkohl spinat kohl birne pfirsich melone kiwi ingwer radieschen sellerie mais'],
  ['Brot & Backwaren', 'brot brötchen semmel toast croissant brezel kuchen baguette fladenbrot zwieback'],
  ['Kühlregal', 'milch butter käse joghurt jogurt quark sahne eier ei schinken aufschnitt salami margarine frischkäse mozzarella feta parmesan schmand pudding kefir ajvar'],
  ['Fleisch & Fisch', 'fleisch hähnchen huhn hühner pute hack steak schnitzel kotelett bratwurst würstchen fisch lachs garnelen ćevapi cevapi speck'],
  ['Tiefkühl', 'tk tiefkühl eis pizza pommes spinat-tk fischstäbchen'],
  ['Vorrat', 'nudeln pasta spaghetti reis mehl zucker salz pfeffer öl olivenöl essig kaffee tee müsli haferflocken dose tomatensoße passata gewürz honig marmelade nutella konserve linsen bohnen kichererbsen brühe senf ketchup mayo backpulver hefe kakao schokolade chips kekse nüsse'],
  ['Getränke', 'wasser saft bier wein cola limo sprudel mineralwasser getränke sekt rakija'],
  ['Drogerie', 'shampoo duschgel zahnpasta zahnbürste deo seife creme sonnencreme rasier toilettenpapier klopapier taschentücher windeln watte pflaster tampons binden'],
  ['Haushalt', 'spülmittel waschmittel weichspüler müllbeutel müllsäcke schwamm putzmittel alufolie frischhaltefolie backpapier küchenrolle batterien glühbirne kerzen spültabs'],
  ['Sonstiges', ''],
].map(([name, woerter]) => ({ name, woerter: woerter.split(' ').filter(Boolean) }));

function abteilungRaten(text, gelernt) {
  const t = (text || '').toLowerCase().trim();
  if (gelernt && gelernt[t]) return gelernt[t];
  const woerter = t.split(/[\s,\-]+/);
  for (const a of ABTEILUNGEN) for (const w of a.woerter) if (woerter.some((x) => x.startsWith(w) || (w.length > 4 && x.includes(w)))) return a.name;
  return 'Sonstiges';
}

const KOSTEN_KATEGORIEN = ['Material', 'Arbeit', 'Werkzeug', 'Geräte', 'Sonstiges'];

// Fertige Vorlagen (eigene kommen dazu: „Als Vorlage speichern“)
const FERTIGE_VORLAGEN = [
  { id: 'v-urlaub', typ: 'packliste', titel: 'Packliste Urlaub', beschreibung: 'Für jede Reise: Dokumente, Kleidung, Hygiene, Technik, vor der Abfahrt', gruppen: {
    'Dokumente': ['Personalausweis / Reisepass', 'Führerschein', 'Krankenversicherungskarte', 'Bargeld und Karten', 'Buchungsbestätigungen', 'Impfpass'],
    'Kleidung': ['Unterwäsche', 'Socken', 'T-Shirts', 'Hosen / Shorts', 'Pullover / Jacke', 'Badesachen', 'Schlafsachen', 'Schuhe', 'Badelatschen'],
    'Hygiene': ['Zahnbürste und Zahnpasta', 'Duschgel und Shampoo', 'Deo', 'Rasierer', 'Sonnencreme', 'Medikamente', 'Reiseapotheke'],
    'Technik': ['Handy und Ladekabel', 'Powerbank', 'Kopfhörer', 'Laptop und Netzteil', 'Reiseadapter'],
    'Vor der Abfahrt': ['Kühlschrank leeren', 'Müll rausbringen', 'Fenster schließen', 'Pflanzen gießen', 'Heizung runterdrehen', 'Licht und Geräte aus'],
  } },
  { id: 'v-kroatien', typ: 'packliste', titel: 'Fahrt nach Kroatien', beschreibung: 'Speziell für die Autofahrt zum Haus: Vignetten, Maut, Warnwesten, Papiere, Hausschlüssel, Material', gruppen: {
    'Auto': ['Vignette Österreich', 'Vignette Slowenien', 'Mautkarte / ENC Kroatien', 'Warnwesten für alle', 'Verbandskasten', 'Warndreieck', 'Ersatzlampen', 'Reifendruck geprüft', 'Getankt'],
    'Papiere': ['Personalausweis', 'Führerschein', 'Fahrzeugschein', 'Grüne Versicherungskarte', 'Euro in bar'],
    'Haus': ['Hausschlüssel Kroatien', 'Werkzeug', 'Material für den Umbau', 'Bettwäsche'],
    'Unterwegs': ['Proviant', 'Wasser', 'Sonnenbrille', 'Ladekabel fürs Auto'],
  } },
  { id: 'v-wocheneinkauf', typ: 'einkauf', titel: 'Wocheneinkauf', beschreibung: 'Die üblichen Sachen: Milch, Brot, Eier, Obst, Nudeln, Kaffee …', punkte: ['Milch', 'Brot', 'Eier', 'Butter', 'Käse', 'Joghurt', 'Tomaten', 'Gurke', 'Äpfel', 'Bananen', 'Nudeln', 'Kaffee', 'Wasser', 'Toilettenpapier'] },
  { id: 'v-umbau', typ: 'kosten', titel: 'Umbau Untergeschoss', beschreibung: 'Beispiel mit Fliesen, Kleber, Fuge, Elektriker, Budget 5.000 €', budget: 5000, posten: [
    ['Fliesen', 'Material', 42, 'm²', 28], ['Fliesenkleber', 'Material', 12, 'Sack', 14], ['Fugenmasse', 'Material', 4, 'Sack', 9],
    ['Elektriker', 'Arbeit', 1, 'Pauschal', 1000], ['Trennscheiben', 'Werkzeug', 10, 'Stk.', 3],
  ] },
  { id: 'v-umzug', typ: 'todo', titel: 'Umzug', beschreibung: 'Die wichtigsten Aufgaben rund um einen Umzug – Datum selbst setzen', punkte: ['Alte Wohnung kündigen', 'Umzugstermin festlegen', 'Umzugswagen / Helfer organisieren', 'Kartons und Klebeband besorgen', 'Halteverbot beantragen', 'Nachsendeauftrag bei der Post', 'Strom und Internet ummelden', 'Adresse ändern: Bank, Versicherungen, Arbeitgeber', 'Wohnsitz ummelden (Bürgerbüro)', 'Übergabe alte Wohnung, Zählerstände notieren'] },
  { id: 'v-zaehler', typ: 'zaehler', titel: 'Zählerstände Haus', beschreibung: 'Strom (kWh), Wasser (m³) und Gas (m³) – Preise selbst eintragen', eintraege: [{ text: 'Strom', einheit: 'kWh', preis: 0, ablesungen: [] }, { text: 'Wasser', einheit: 'm³', preis: 0, ablesungen: [] }, { text: 'Gas', einheit: 'm³', preis: 0, ablesungen: [] }] },
  { id: 'v-hausputz', typ: 'checkliste', titel: 'Hausputz', beschreibung: 'Staubsaugen, wischen, Bad, Küche, Betten, Fenster', punkte: ['Staubsaugen', 'Böden wischen', 'Bad putzen', 'Küche putzen', 'Staub wischen', 'Betten beziehen', 'Müll rausbringen', 'Fenster putzen'] },
];

// Materialrechner: was berechnet wird. Felder akzeptieren Zahlen oder kleine Rechnungen (4,2*3,5).
const MATERIAL = {
  fliesen: { name: 'Fliesen', felder: [['flaeche', 'Fläche', 'm²', ''], ['verschnitt', 'Verschnitt', '%', 10], ['paket', 'm² pro Paket', 'm²', 1.44], ['preis', 'Preis pro m²', '€', '']],
    rechne: (w) => { const mit = w.flaeche * (1 + w.verschnitt / 100); const pakete = Math.ceil(mit / w.paket); return { haupt: [pakete, 'Pakete'], zeilen: [['mit Verschnitt', mit, 'm²'], ['gekauft', pakete * w.paket, 'm²']], kosten: pakete * w.paket * w.preis, posten: { menge: pakete, einheit: 'Paket', preis: w.paket * w.preis } }; } },
  kleber: { name: 'Fliesenkleber', felder: [['flaeche', 'Fläche', 'm²', ''], ['verbrauch', 'Verbrauch', 'kg/m²', 4], ['sack', 'Sackgröße', 'kg', 25], ['preis', 'Preis pro Sack', '€', '']],
    rechne: (w) => { const kg = w.flaeche * w.verbrauch; const s = Math.ceil(kg / w.sack); return { haupt: [s, 'Säcke'], zeilen: [['Bedarf', kg, 'kg']], kosten: s * w.preis, posten: { menge: s, einheit: 'Sack', preis: w.preis } }; } },
  fuge: { name: 'Fugenmasse', felder: [['flaeche', 'Fläche', 'm²', ''], ['verbrauch', 'Verbrauch', 'kg/m²', 0.5], ['sack', 'Sackgröße', 'kg', 5], ['preis', 'Preis pro Sack', '€', '']],
    rechne: (w) => { const kg = w.flaeche * w.verbrauch; const s = Math.ceil(kg / w.sack); return { haupt: [s, 'Säcke'], zeilen: [['Bedarf', kg, 'kg']], kosten: s * w.preis, posten: { menge: s, einheit: 'Sack', preis: w.preis } }; } },
  farbe: { name: 'Wandfarbe', felder: [['flaeche', 'Wandfläche', 'm²', ''], ['anstriche', 'Anstriche', '×', 2], ['ergiebig', 'Ergiebigkeit', 'm²/l', 7], ['eimer', 'Eimergröße', 'l', 10], ['preis', 'Preis pro Eimer', '€', '']],
    rechne: (w) => { const l = w.flaeche * w.anstriche / w.ergiebig; const e = Math.ceil(l / w.eimer); return { haupt: [e, 'Eimer'], zeilen: [['Bedarf', l, 'l']], kosten: e * w.preis, posten: { menge: e, einheit: 'Eimer', preis: w.preis } }; } },
  boden: { name: 'Laminat / Parkett / Vinyl', felder: [['flaeche', 'Fläche', 'm²', ''], ['verschnitt', 'Verschnitt', '%', 8], ['paket', 'm² pro Paket', 'm²', 2.2], ['preis', 'Preis pro m²', '€', '']],
    rechne: (w) => { const mit = w.flaeche * (1 + w.verschnitt / 100); const p = Math.ceil(mit / w.paket); return { haupt: [p, 'Pakete'], zeilen: [['mit Verschnitt', mit, 'm²'], ['gekauft', p * w.paket, 'm²']], kosten: p * w.paket * w.preis, posten: { menge: p, einheit: 'Paket', preis: w.paket * w.preis } }; } },
  estrich: { name: 'Estrich / Beton', felder: [['flaeche', 'Fläche', 'm²', ''], ['dicke', 'Dicke', 'cm', 5], ['dichte', 'Bedarf', 'kg/m³', 2000], ['sack', 'Sackgröße', 'kg', 40], ['preis', 'Preis pro Sack', '€', '']],
    rechne: (w) => { const m3 = w.flaeche * w.dicke / 100; const kg = m3 * w.dichte; const s = Math.ceil(kg / w.sack); return { haupt: [s, 'Säcke'], zeilen: [['Volumen', m3, 'm³'], ['Gewicht', kg, 'kg']], kosten: s * w.preis, posten: { menge: s, einheit: 'Sack', preis: w.preis } }; } },
  tapete: { name: 'Tapete', felder: [['umfang', 'Wandlänge (Umfang)', 'm', ''], ['hoehe', 'Raumhöhe', 'm', 2.5], ['zugabe', 'Zugabe je Bahn', 'cm', 10], ['rolle', 'Rollenlänge', 'm', 10.05], ['breite', 'Rollenbreite', 'm', 0.53], ['preis', 'Preis pro Rolle', '€', '']],
    rechne: (w) => { const bahn = w.hoehe + w.zugabe / 100; const proRolle = Math.max(1, Math.floor(w.rolle / bahn)); const bahnen = Math.ceil(w.umfang / w.breite); const r = Math.ceil(bahnen / proRolle); return { haupt: [r, 'Rollen'], zeilen: [['Bahnen', bahnen, 'Stk.'], ['Bahnen pro Rolle', proRolle, 'Stk.']], kosten: r * w.preis, posten: { menge: r, einheit: 'Rolle', preis: w.preis } }; } },
};
