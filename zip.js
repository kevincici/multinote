/* MultiNote – ZIP schreiben (ohne Kompression) und lesen (ohne und mit Kompression). Keine Zusatzpakete. */
const Zip = (() => {
  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const enc = new TextEncoder();

  /** dateien: [{name, inhalt: string | Uint8Array}] → Blob */
  function schreiben(dateien) {
    const teile = [], zentral = [];
    let pos = 0;
    const jetzt = new Date();
    const zeit = (jetzt.getHours() << 11) | (jetzt.getMinutes() << 5) | (jetzt.getSeconds() >> 1);
    const datum = ((jetzt.getFullYear() - 1980) << 9) | ((jetzt.getMonth() + 1) << 5) | jetzt.getDate();
    for (const d of dateien) {
      const name = enc.encode(d.name);
      const daten = typeof d.inhalt === 'string' ? enc.encode(d.inhalt) : d.inhalt;
      const crc = crc32(daten);
      const lokal = new DataView(new ArrayBuffer(30));
      lokal.setUint32(0, 0x04034b50, true); lokal.setUint16(4, 20, true); lokal.setUint16(6, 0x0800, true); // UTF-8-Namen
      lokal.setUint16(8, 0, true); lokal.setUint16(10, zeit, true); lokal.setUint16(12, datum, true);
      lokal.setUint32(14, crc, true); lokal.setUint32(18, daten.length, true); lokal.setUint32(22, daten.length, true);
      lokal.setUint16(26, name.length, true); lokal.setUint16(28, 0, true);
      teile.push(new Uint8Array(lokal.buffer), name, daten);
      const z = new DataView(new ArrayBuffer(46));
      z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x0800, true);
      z.setUint16(10, 0, true); z.setUint16(12, zeit, true); z.setUint16(14, datum, true);
      z.setUint32(16, crc, true); z.setUint32(20, daten.length, true); z.setUint32(24, daten.length, true);
      z.setUint16(28, name.length, true); z.setUint32(42, pos, true);
      zentral.push(new Uint8Array(z.buffer), name);
      pos += 30 + name.length + daten.length;
    }
    const groesse = zentral.reduce((s, t) => s + t.length, 0);
    const ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x06054b50, true); ende.setUint16(8, dateien.length, true); ende.setUint16(10, dateien.length, true);
    ende.setUint32(12, groesse, true); ende.setUint32(16, pos, true);
    return new Blob([...teile, ...zentral, new Uint8Array(ende.buffer)], { type: 'application/zip' });
  }

  /** ArrayBuffer → { name: Uint8Array } */
  async function lesen(buf) {
    const v = new DataView(buf), b = new Uint8Array(buf);
    let e = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Keine gültige ZIP-Datei');
    const anzahl = v.getUint16(e + 10, true);
    let p = v.getUint32(e + 16, true);
    const dec = new TextDecoder();
    const aus = {};
    for (let n = 0; n < anzahl; n++) {
      const art = v.getUint16(p + 10, true), gepackt = v.getUint32(p + 20, true);
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), kl = v.getUint16(p + 32, true);
      const lokal = v.getUint32(p + 42, true);
      const name = dec.decode(b.subarray(p + 46, p + 46 + nl));
      const start = lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true);
      const roh = b.subarray(start, start + gepackt);
      if (art === 0) aus[name] = roh;
      else if (art === 8) aus[name] = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      p += 46 + nl + xl + kl;
    }
    return aus;
  }
  return { schreiben, lesen };
})();
