// scripts/buchseiten.mjs
// Zweck: Erzeugt aus content/buecher/<slug>.json je Buch eine eigene statische Seite
//        dist/buch/<slug>/index.html — mit eigenem Titel, eigener Beschreibung und eigenem Vorschaubild.
// Warum nicht in der App: Die Bücher sind statische Seiten mit eigenem Aufbau, ohne React. (Bis #609 lief die App
//        mit einem Hash-Router, eine Unterseite hinter '#' erschien mit dem Titel der Startseite.)
// Aufbau der Seite: folgt der Vorlage von future-space.plinyoo.com (Hero, Lernkarte zum Ausprobieren, "Für wen",
//        "Was du bekommst", "So fängst du an", Fragen, dunkler Abschluss) — ohne deren Markenfarbe.
// Aufruf: läuft nach "vite build" (siehe package.json). Entwürfe ("draft": true) werden NICHT erzeugt,
//        außer mit BUCHSEITEN_DRAFT=1 (lokal testen). So kann kein Entwurf versehentlich live gehen.

import { readdir, readFile, writeFile, mkdir, copyFile, access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content', 'buecher');
const distDir = path.join(root, 'dist');
const SITE = 'https://www.plinyoo.com';
const LOGIN = 'https://app.plinyoo.com/login?redirect=%2Fdashboard';
const INSTA = 'https://www.instagram.com/plinyoo_path/';
const TWITTER = 'https://x.com/plinyoo_path';   // früher twitter.com, leitet auf x.com
// Logos als Inline-SVG (kein Nachladen von Dritten). Instagram nach dem Feather-Icon (MIT), X nach Simple Icons (CC0).
const ICO_INSTA = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>';
const ICO_X = '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>';
const mitEntwuerfen = process.env.BUCHSEITEN_DRAFT === '1';
// Link auf die Trainer-Seite in den Fußzeilen (spoonup #609, SEO-Vorschlag 4, Heiko frei auf E-523; Wortlaut
// "Für Trainer" vom Sprecher frei). Alle drei Fußzeilen hier sind deutsch, darum der deutsche Pfad aus
// content/seiten/fuer-trainer/de.json. Geprüft im gebauten HTML: tests/fuss-trainer-609.mjs.
const TRAINER_HREF = '/fuer-trainer/';
const TRAINER_TEXT = 'Für Trainer';
// Einstieg im Fuß (t_01065eaa): die übrigen Punkte des Kopf-Menüs, Über uns und Kontakt. „Für Trainer“ bleibt der einzige Link
// auf die Trainer-Seite (tests/fuss-trainer-609.mjs), darum steht „Für Kurator:innen“ hier nicht noch einmal.
const FUSS_EINSTIEG = '<a href="/fuer-lernende/">Für Lernende</a><a href="/fuer-teams/">Für Teams</a><a href="/lokale-ki-wissensdatenbank/">Beratung</a><a href="/#ueber-mich">Über uns</a><a href="/kontakt/">Kontakt</a>';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Wie esc, lässt aber die Inline-Auszeichnungen <strong>/<em> durch (für Beitragsabsätze mit Hervorhebungen).
// Buchlinks im Text: [[buch:slug|Anzeige]] wird zum Link auf die Buchseite (nie direkt zu Amazon).
const escInline = (s) =>
  esc(s).replace(/&lt;(\/?(?:strong|em))&gt;/g, '<$1>').replace(/\[\[buch:([a-z0-9-]+)\|([^\]]+)\]\]/g, '<a href="/buch/$1/">$2</a>');

const exists = async (p) => access(p).then(() => true, () => false);

// Strukturierte Daten (JSON-LD) braucht für datePublished ein ISO-Datum. Die Buchdateien schreiben "erschienen" frei:
// "2016", "20. März 2026", "Taschenbuch, erscheint am 19. November 2026". Gelesen werden Jahr allein oder
// "<Tag>. <Monat> <Jahr>" irgendwo im Text. Alles andere bricht den Bau ab — ein geratenes Datum wäre schlimmer als keins.
const MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
function isoDatum(s, slug) {
  const t = String(s).trim();
  if (/^\d{4}$/.test(t)) return t;
  const m = t.match(/(\d{1,2})\.\s*([A-Za-zÄÖÜäöü]+)\s+(\d{4})/);
  const monat = m ? MONATE.indexOf(m[2].toLowerCase()) + 1 : 0;
  if (!monat) throw new Error(`${slug}: "erschienen" (${t}) ist weder ein Jahr noch "<Tag>. <Monat> <Jahr>"`);
  return `${m[3]}-${String(monat).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

// Mehrere Namen in einem Feld ("Norbert Juraschitz und Hans Freundl") werden je eine Person.
const personen = (s) => String(s ?? '').split(/\s*,\s*|\s+und\s+|\s*&\s*/).map((n) => n.trim()).filter(Boolean).map((name) => ({ '@type': 'Person', name }));

// JSON-LD je Buchseite: Brotkrume (Startseite → Bücher → Buch), die Seite selbst und das Buch, um das sie geht.
// Nur Angaben aus der Buchdatei; fehlt eine, fehlt sie auch hier (nichts wird ergänzt oder geraten).
function buchLd(b, url, titel, coverUrl) {
  const buch = { '@type': 'Book', '@id': `${url}#buch`, name: b.titel };
  if (b.untertitel) buch.alternativeHeadline = b.untertitel;
  buch.author = personen(b.autor);
  if (b.uebersetzer) buch.translator = personen(b.uebersetzer);
  if (b.verlag) buch.publisher = { '@type': 'Organization', name: b.verlag };
  if (b.erschienen) buch.datePublished = isoDatum(b.erschienen, b.slug);
  if (b.isbn) buch.isbn = b.isbn;
  if (coverUrl) buch.image = coverUrl;
  const krumen = { '@type': 'BreadcrumbList', '@id': `${url}#krumen`, itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Startseite', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name: 'Bücher', item: `${SITE}/buch/` },
    { '@type': 'ListItem', position: 3, name: b.titel, item: url },
  ] };
  const webseite = { '@type': 'WebPage', '@id': url, url, name: titel, inLanguage: 'de', breadcrumb: { '@id': `${url}#krumen` }, about: { '@id': `${url}#buch` } };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [krumen, webseite, buch] }).replace(/</g, '\\u003c');
}

// Cover auf der Buchseite: angezeigt 160 CSS-px ab 660 px Fensterbreite (Spalte im Hero), darunter volle Breite
// des Inhalts (Fenster minus 2 × 20 px Rand von .wrap). Breiten für 1×–3× Pixeldichte; nie über die Datei hinaus.
const COVER_BREITEN = [320, 640, 1050];
const COVER_SIZES = '(min-width: 660px) 160px, calc(100vw - 40px)';

// Die drei Anreden: gleiche Texte wie in public/locales/de/translation.json (roles.*).
// Hier doppelt, weil die statischen Seiten keinen Zugriff auf die App-Texte haben.
const TUEREN = [
  { rolle: 'learner', titel: 'Du willst lernen?', label: 'Lernende:r',
    text: 'Lern, was dich weiterbringt — auf deinem Weg. Jede Karte, die du kannst, wird ein Stern in deinem Wissensuniversum.' },
  { rolle: 'curator', titel: 'Du willst die Welt klüger machen?', label: 'Kurator:in',
    text: 'Dein Wissen verdient ein Publikum. Du schreibst Karten, entwickelst Themen, die du mit Followern teilst, und machst die Welt so zu einem schlaueren und besseren Ort.' },
  { rolle: 'wegbereiter', titel: 'Du führst ein Team?', label: 'Wegbereiter:in',
    text: 'Dein Team wird gut, weil jede:r lernt, was für sie oder ihn wichtig ist. Du machst ein Thema auf und holst Leute per Link dazu. Wir glauben: Wer den eigenen Weg wählt, versteht auch das Pflichtprogramm besser.' },
];

const BEKOMMST = [
  { titel: 'Quellen unter jeder Karte', text: 'Jede Karte nennt ihre Quelle, und jede Frage belegt ihre Antwort mit einem Zitat. Du kannst alles gegenlesen.' },
  { titel: 'Jede Karte wird ein Stern', text: 'Was du kannst, leuchtet in deinem Wissensuniversum. Du siehst nicht, was dir noch fehlt, sondern was schon da ist.' },
  { titel: 'Du gehst deinen Weg', text: 'Karten verweisen aufeinander, nicht auf einen Kursplan. Wohin du abbiegst, entscheidest du.' },
];

const SCHRITTE = [
  { titel: 'Zugang anfragen', text: 'Sag uns kurz, wer du bist und was dich interessiert. Wir melden uns persönlich bei dir.' },
  { titel: 'Wir laden dich ein', text: 'Du bekommst einen Link, legst dein Konto an und startest mit der ersten Karte.' },
  { titel: 'Karte für Karte', text: 'Lies, antworte, sammle Sterne. Weitere Bücher folgen.' },
];

// Sternenfeld: Jede Karte ist ein Stern, die Linien sind die Verweise zwischen den Karten (aus den Karten selbst),
// dahinter eine Wolke weiteren Wissens. Der Besucher zeichnet seinen eigenen Weg von Stern zu Stern.
// Anordnung: Federmodell (Fruchterman-Reingold), deterministisch aus dem Slug, damit jeder Bau dasselbe Bild ergibt.
function seedRnd(slug) {
  let seed = [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function anordnung(slug, n, kanten, W, H) {
  // Wenige Karten: fester Kreis. Die Kraft-Anordnung unten fällt bei vier Karten auf eine Linie am oberen Rand,
  // dann liegen zwei Sterne außerhalb des Sichtbaren (Befund Buch 04, 30.10.).
  if (n < 6) {
    return Array.from({ length: n }, (_, i) => {
      const w = Math.PI + (i / n) * Math.PI * 2; // erste Karte links, letzte unten (dort hängt die Brücke, Platz fürs Label)
      return { x: W / 2 + Math.cos(w) * 270, y: H / 2 + Math.sin(w) * 135 };
    });
  }
  const rnd = seedRnd(slug);
  const pos = Array.from({ length: n }, (_, i) => {
    const w = (i / n) * Math.PI * 2;
    const r = 90 + rnd() * 90;
    return { x: W / 2 + Math.cos(w) * r, y: H / 2 + Math.sin(w) * r * 0.7 };
  });
  const k = Math.sqrt((W * H) / n) * 0.62;
  for (let it = 0; it < 500; it++) {
    const t = 70 * (1 - it / 500) + 0.5;
    const f = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const rep = (k * k) / d;
      dx /= d; dy /= d;
      f[i].x += dx * rep; f[i].y += dy * rep; f[j].x -= dx * rep; f[j].y -= dy * rep;
    }
    for (const [a, b] of kanten) {
      let dx = pos[a].x - pos[b].x, dy = pos[a].y - pos[b].y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const att = (d * d) / k;
      dx /= d; dy /= d;
      f[a].x -= dx * att; f[a].y -= dy * att; f[b].x += dx * att; f[b].y += dy * att;
    }
    for (let i = 0; i < n; i++) {
      f[i].x += (W / 2 - pos[i].x) * 0.35; f[i].y += (H / 2 - pos[i].y) * 0.5; // sanfte Schwerkraft zur Mitte
      const m = Math.max(Math.hypot(f[i].x, f[i].y), 1);
      pos[i].x += (f[i].x / m) * Math.min(m, t);
      pos[i].y += (f[i].y / m) * Math.min(m, t);
    }
  }
  // auf die Fläche einpassen
  const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const mx = 70, my = 60;
  return pos.map((p) => ({
    x: Math.round(mx + ((p.x - x0) / Math.max(x1 - x0, 1)) * (W - 2 * mx)),
    y: Math.round(my + ((p.y - y0) / Math.max(y1 - y0, 1)) * (H - 2 * my)),
  }));
}

function universum(b) {
  const knoten = b.knoten ?? [];
  const kanten = (b.kanten ?? []).map(([x, y, t]) => [x, y, t]);
  const W = 800, H = 420;
  const pos = anordnung(b.slug, knoten.length, kanten, W, H);
  const rnd = seedRnd(b.slug + '-wolke');
  // Wolke weiteren Wissens: schwache Punkte ohne Verbindung, nicht auf den Karten-Sternen
  const wolke = [];
  while (wolke.length < 110) {
    const x = Math.round(rnd() * W), y = Math.round(rnd() * H);
    if (pos.some((p) => Math.hypot(p.x - x, p.y - y) < 34)) continue;
    wolke.push(`<circle cx="${x}" cy="${y}" r="${(0.9 + rnd() * 1.5).toFixed(1)}" opacity="${(0.25 + rnd() * 0.45).toFixed(2)}"/>`);
  }
  // Türen zu anderen Büchern: blasse Randsterne mit gestrichelter Linie, ein Klick führt auf die andere Buchseite
  // (b.bruecken: [{von: [Kartenindex, …], titel, url, ziel}]). Sie zählen nicht zum Weg und nicht zu den Karten.
  // Brücken: Position so suchen, dass Türen, Sterne und Beschriftungen sich nicht treffen (Befund Buch 04, 30.10.).
  // Erste Wahl bleibt, wenn sie frei ist; sonst Winkel, Abstand und Beschriftungsseite variieren.
  const tueren = [];
  const breiteText = (s) => Math.round(s.length * 7.2) + 12;
  const kreuzt = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
  for (const br of b.bruecken ?? []) {
    const von = [].concat(br.von);
    const ax = von.reduce((a, i) => a + pos[i].x, 0) / von.length, ay = von.reduce((a, i) => a + pos[i].y, 0) / von.length;
    const basis = Math.atan2(ay - H / 2, ax - W / 2);
    const text = `${br.titel} →`;
    let bestCost = Infinity, best = null;
    for (const r of [105, 130]) for (const off of [0, 20, -20, 40, -40, 60, -60, 90, -90, 120, -120, 150, -150, 180]) {
      const w = basis + (off * Math.PI) / 180;
      const rx = ax + Math.cos(w) * r, ry = ay + Math.sin(w) * r;
      const x = Math.round(Math.min(W - 40, Math.max(40, rx))), y = Math.round(Math.min(H - 40, Math.max(40, ry)));
      const basisCost = Math.abs(off) / 40 + (r - 105) / 30 + (Math.round(rx) !== x || Math.round(ry) !== y ? 3 : 0);
      const auto = ax > x; // wie bisher: Beschriftung nach außen
      for (const links of [auto, !auto]) {
        const bw = breiteText(text);
        const x0 = links ? x - 14 - bw : x + 14, x1 = links ? x - 14 : x + 14 + bw;
        const box = { x0, x1, y0: y - 11, y1: y + 7 };
        let c = basisCost + (links === auto ? 0 : 0.5);
        if (box.x0 < 4 || box.x1 > W - 4) c += 100;
        if (tueren.some((o) => kreuzt(box, o.box))) c += 30;
        if (pos.some((p) => p.x > box.x0 - 12 && p.x < box.x1 + 12 && p.y > box.y0 - 12 && p.y < box.y1 + 12)) c += 12;
        if (pos.some((p) => Math.hypot(p.x - x, p.y - y) < 34)) c += 15;
        if (tueren.some((o) => Math.hypot(o.x - x, o.y - y) < 60)) c += 15;
        if (c < bestCost) { bestCost = c; best = { x, y, links, box }; }
      }
    }
    tueren.push({ ...br, von, x: best.x, y: best.y, links: best.links, box: best.box });
  }
  const tuerKanten = tueren.map((t) => t.von.map((i) => `<line class="e bruecke" x1="${pos[i].x}" y1="${pos[i].y}" x2="${t.x}" y2="${t.y}"/>`).join('')).join('');
  const tuerSterne = tueren.map((t) =>
    `<g class="n tuer" tabindex="0" role="link" data-href="${esc(t.url)}" data-ziel="${esc(t.ziel || '')}" aria-label="Zu einem anderen Buch: ${esc(t.titel)}" transform="translate(${t.x} ${t.y})"><circle class="hit" r="24"/><circle class="k" r="7"/><text y="4" x="${t.links ? -14 : 14}" text-anchor="${t.links ? 'end' : 'start'}">${esc(t.titel)} →</text></g>`).join('');
  const kantenSvg = kanten.map(([x, y, t], i) =>
    `<line class="e ${t}" data-a="${x}" data-b="${y}" x1="${pos[x].x}" y1="${pos[x].y}" x2="${pos[y].x}" y2="${pos[y].y}"/>`).join('');
  const sterne = knoten.map((k, i) =>
    `<g class="n" data-i="${i}" tabindex="0" role="button" aria-label="Karte: ${esc(k.titel)}" transform="translate(${pos[i].x} ${pos[i].y})"><circle class="hit" r="24"/><circle class="k" r="8"/><text y="26" x="${pos[i].x > W - 190 ? 14 : pos[i].x < 190 ? -14 : 0}" text-anchor="${pos[i].x > W - 190 ? 'end' : pos[i].x < 190 ? 'start' : 'middle'}">${esc(k.titel)}</text></g>`).join('');
  const daten = JSON.stringify({ titel: knoten.map((k) => k.titel), kanten: kanten.map(([x, y]) => [x, y]) });
  return `<div class="uni" id="uni">
  <div class="uniscroll"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Sternenfeld: ${knoten.length} Karten und ihre Verweise. Mit Tab und Eingabetaste lässt sich ein Weg von Karte zu Karte bilden.">
    <g class="wolke">${wolke.join('')}</g>
    <g class="kanten">${kantenSvg}${tuerKanten}</g>
    <g class="sterne">${sterne}${tuerSterne}</g>
  </svg></div>
  <p class="weg" id="weg" aria-live="polite">Tippe einen Stern an, um deinen Weg zu beginnen.</p>
  <p class="wegtools"><button type="button" class="teilen" id="wegreset" hidden>Neu beginnen</button></p>
  <script type="application/json" id="uni-daten">${daten.replace(/</g, '\\u003c')}</script>
</div>`;
}

// Vorschaubild je Buch (1200×630 für og:image): Sternbild des Buchs als Hintergrund, Wortmarke, Titel, Autor, rechts das Cover.
// Titelzeile (#505): umgebrochen nach der gemessenen Breite, nicht nach Zeichen. Gemessen wird die Tinte der Zeile,
// so wie sharp/librsvg sie mit derselben Schrift rendert. Ein Titel wird nie gekürzt; passt ein Wort allein nicht
// in die Spalte, wird die Schrift kleiner. Erster Versuch 76 px (höchstens zwei Zeilen), dann 60 px, dann in 2-px-Schritten bis 36 px.
const TITEL_ABSTAND_COVER = 40; // Abstand rechte Tintenkante des Titels zur linken Kante des Covers
const TITEL_GROESSEN = [76, 60, 58, 56, 54, 52, 50, 48, 46, 44, 42, 40, 38, 36];
const TITEL_X = 80, TITEL_Y = 200, AUTOR_GRENZE = 500; // Autorzeile (34 px) muss über der Fußzeile (y 560) enden
const tintenCache = new Map();
async function tintenBreite(text, groesse, font) {
  const key = `${groesse}|${text}`;
  if (tintenCache.has(key)) return tintenCache.get(key);
  const w = 3000, h = Math.ceil(groesse * 1.6), yb = Math.round(groesse * 1.2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g ${font}><text x="0" y="${yb}" font-size="${groesse}" font-weight="700" fill="#FFFFFF">${esc(text)}</text></g></svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let rechts = -1;
  for (let y = 0; y < info.height; y++) for (let x = info.width - 1; x > rechts; x--) {
    if (data[(y * info.width + x) * info.channels + 3] > 0) { rechts = x; break; }
  }
  if (rechts < 0 && String(text).trim()) throw new Error(`Vorschaubild: Titelzeile „${text}“ ließ sich nicht messen (keine Tinte bei ${groesse} px)`);
  if (rechts >= w - 1) throw new Error(`Vorschaubild: Titelzeile „${text}“ breiter als die Messfläche (${w} px)`);
  const breite = rechts + 1;
  tintenCache.set(key, breite);
  return breite;
}
async function titelSatz(text, font, spalte) {
  const woerter = String(text).trim().split(/\s+/);
  for (const groesse of TITEL_GROESSEN) {
    let passt = true;
    for (const wort of woerter) if (await tintenBreite(wort, groesse, font) > spalte) { passt = false; break; }
    if (!passt) continue;
    const out = [];
    for (const wort of woerter) {
      const z = out.length ? out[out.length - 1] : null;
      if (z !== null && await tintenBreite(z + ' ' + wort, groesse, font) <= spalte) out[out.length - 1] = z + ' ' + wort;
      else out.push(wort);
    }
    if (groesse === TITEL_GROESSEN[0] && out.length > 2) continue;
    if (TITEL_Y + out.length * groesse * 1.1 + 14 > AUTOR_GRENZE) continue;
    return { zeilen: out, groesse };
  }
  throw new Error(`Vorschaubild: Titel „${text}“ passt in keiner Größe (${TITEL_GROESSEN.at(-1)}–${TITEL_GROESSEN[0]} px) in die linke Spalte (${spalte} px)`);
}
// Abschlussprüfung, unabhängig vom Satz: Jede Titelzeile endet mindestens TITEL_ABSTAND_COVER vor dem Cover,
// der Titel ist vollständig, und die Autorzeile bleibt über der Fußzeile. Sonst bricht der Bau ab und nennt den Titel.
async function titelPruefen(b, zeilenListe, groesse, font, coverX) {
  const grenze = coverX - TITEL_ABSTAND_COVER;
  if (zeilenListe.join(' ') !== String(b.titel).trim().split(/\s+/).join(' ')) throw new Error(`Vorschaubild ${b.slug}: Titel „${b.titel}“ unvollständig gesetzt („${zeilenListe.join(' | ')}“)`);
  for (const z of zeilenListe) {
    const rechts = TITEL_X + await tintenBreite(z, groesse, font);
    console.log(`  Vorschaubild ${b.slug}: Titelzeile „${z}“ ${groesse} px, x ${TITEL_X}…${rechts}, Grenze ${grenze}, Abstand zum Cover ${coverX - rechts} px`);
    if (rechts > grenze) throw new Error(`Vorschaubild ${b.slug}: Titel „${b.titel}“, Zeile „${z}“ reicht bei ${groesse} px bis x ${rechts}, Grenze x ${grenze} (Cover ab x ${coverX})`);
  }
  const autorY = TITEL_Y + zeilenListe.length * groesse * 1.1 + 14;
  if (autorY > AUTOR_GRENZE) throw new Error(`Vorschaubild ${b.slug}: Titel „${b.titel}“ schiebt die Autorzeile auf y ${autorY}, Grenze ${AUTOR_GRENZE}`);
}

async function vorschaubild(b, coverQuelle, ziel) {
  const W = 1200, H = 630, CH = 530, CW = Math.round(CH * (b.coverBreite || 691) / (b.coverHoehe || 1063)), CX = W - CW - 70, CY = (H - CH) / 2;
  const knoten = b.knoten ?? [];
  const kanten = b.kanten ?? [];
  const pos = knoten.length ? anordnung(b.slug, knoten.length, kanten, CX - 40, H) : [];
  const linien = kanten.map(([x, y]) => `<line x1="${pos[x].x}" y1="${pos[x].y}" x2="${pos[y].x}" y2="${pos[y].y}"/>`).join('');
  const punkte = pos.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${i % 4 === 0 ? 6 : 4.5}" fill="${i % 4 === 0 ? '#E3A72F' : '#6FB3B8'}"/>`).join('');
  const font = `font-family="Helvetica Neue, Helvetica, Arial, Liberation Sans, DejaVu Sans, sans-serif"`;
  const { zeilen: titel, groesse: tGroesse } = await titelSatz(b.titel, font, CX - TITEL_ABSTAND_COVER - 80);
  await titelPruefen(b, titel, tGroesse, font, CX);
  let y = TITEL_Y;
  const titelSvg = titel.map((z) => { const t = `<text x="${TITEL_X}" y="${y}" font-size="${tGroesse}" font-weight="700" fill="#F4F5F7">${esc(z)}</text>`; y += tGroesse * 1.1; return t; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#0F1419"/>
  <g opacity="0.25"><g stroke="#6FB3B8" stroke-width="1" opacity="0.6">${linien}</g>${punkte}</g>
  <g ${font}>${titelSvg}
  <text x="80" y="${y + 14}" font-size="34" fill="#BDE3E6">${esc(b.autor)}</text>
  <text x="80" y="${H - 70}" font-size="24" font-weight="600" fill="#E3A72F">Wissensgraphen mit Lernkarten <tspan fill="#FFFFFF">· made by plinyoo</tspan></text></g>
  <rect x="${CX + 6}" y="${CY + 10}" width="${CW}" height="${CH}" rx="6" fill="#000" opacity="0.5"/>
</svg>`;
  const cover = await sharp(coverQuelle).resize(CW, CH, { fit: 'cover' }).toBuffer();
  // JPEG statt PNG: 78–169 KB statt 108–596 KB, PSNR gegen das PNG >= 42,8 dB bei q95 und vollen Farbauflösung (4:4:4),
  // Schrift bleibt scharf. Gemessen #505 (SpoonUp claude/_seo-buch/bau/og-vergleich.txt).
  await sharp(Buffer.from(svg)).composite([{ input: cover, left: CX, top: CY }]).flatten({ background: '#0F1419' }).jpeg({ quality: 95, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(ziel);
}

// Karten zum Durchspielen — Konzept von future-space.plinyoo.com (echte Karte, Frage, Rückmeldung, Beleg, Quelle),
// auf alle Karten des Buchs ausgedehnt: Jede Karte ist aufklappbar, jede Frage einzeln beantwortbar (mit "Nochmal versuchen").
// Sind alle Fragen einer Karte richtig, leuchtet ihr Stern im Sternenfeld. Der Weg im Sternenfeld bestimmt die Reihenfolge:
// Die Karten der angetippten Sterne stehen zuerst. Ohne JavaScript stehen Antworten und Belege gleich da.
// Der Beleg nennt die Quelle beim Namen („die Quelle“ allein sagt Lesenden nichts): Titel bis zum ersten Doppelpunkt, höchstens 70 Zeichen.
function belegQuelle(q) {
  const titel = String((q && q.titel) || '').split(': ')[0].trim();
  if (!titel) return 'Beleg im Originaltext';
  return `Beleg aus „${titel.length > 70 ? titel.slice(0, 67) + '…' : titel}“`;
}

function frageBlock(f, i, j, gesamt, quelle) {
  const richtig = f.optionen.find((o) => o.ok);
  const id = `f-${i}-${j}`;
  return `<div class="frage" data-f="${j}">
    <p class="fl">Frage ${j + 1} von ${gesamt}</p>
    <p class="ft" id="${id}">${esc(f.frage)}</p>
    <div class="opts" role="group" aria-labelledby="${id}">
      ${f.optionen.map((o) => `<button type="button" class="opt" data-ok="${o.ok ? 1 : 0}" data-fb="${esc(o.fb)}">${esc(o.text)}</button>`).join('\n      ')}
    </div>
    <p class="rueck" aria-live="polite"></p>
    <div class="nachher">
      <p><strong>Richtig:</strong> ${esc(richtig.text)}</p>
      <p class="beleg"><span class="bl">${esc(belegQuelle(quelle))}:</span> „${esc(f.beleg)}“<br><span class="de">(eigene Übersetzung: „${esc(f.belegDe)}“)</span></p>
    </div>
    <button type="button" class="nochmal" hidden>Nochmal versuchen</button>
  </div>`;
}

function kartenBlock(k, i, maxFragen = 0) {
  const q = k.quelle;
  const qs = maxFragen > 0 ? k.fragen.slice(0, maxFragen) : k.fragen;
  return `<details class="kartek" data-i="${i}" data-slug="${esc(k.slug)}"${i === 0 ? ' open' : ''}>
  <summary><span class="ks" aria-hidden="true">✦</span><span class="kt">${esc(k.kurz)}</span><span class="kstatus">${qs.length === 1 ? '1 Frage' : `${qs.length} Fragen`}</span></summary>
  <article class="karte">
    <p class="kl">Lernkarte</p>
    <h3>${esc(k.titel)}</h3>
    <p>${esc(k.karte)}</p>
    ${k.buchLink ? `<p class="buchlink"><a href="${esc(k.buchLink.url)}">${esc(k.buchLink.titel)} →</a></p>` : ''}
  </article>
  ${qs.map((f, j) => frageBlock(f, i, j, qs.length, q)).join('\n  ')}
  <p class="quelle">Quelle: ${esc(q.titel)} — ${esc(q.herausgeber)}, abgerufen ${esc(q.abgerufen)}. <a href="${esc(q.url)}" rel="noopener">Zur Quelle</a></p>
</details>`;
}

// #715 (spoonup): Ein Buch mit eigenem Thema in der App führt nach der Anmeldung direkt in dessen Lernansicht.
// Die Themen-ID steht in der Buchdatei (appThema.id) und kommt aus der SQL-Datei, die das Thema anlegt oder (Richter, E-770:
// Thema besteht live, die Datei macht seine 36 Karten öffentlich) freigibt (appThema.sqlDatei);
// tests/app-thema-715.mjs hält beide gegeneinander. Ohne appThema kein Link.
// Wortlaut: Sprecher-Urteil b4d27e10 (GEÄNDERT, 12.12.2026). Nicht "Karten durchspielen": das steht auf den
// Themenseiten schon für den Sprung auf #probe (themenseiten.mjs:393), zwei Ziele, ein Wort.
const APP_THEMA_TEXT = 'In der App weiterlernen';
function appThemaLink(b) {
  const a = b.appThema;
  if (!a) return '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(a.id))) {
    throw new Error(`${b.slug}: appThema.id (${a.id}) ist keine uuid`);
  }
  const ziel = `https://app.plinyoo.com/login?redirect=${encodeURIComponent(`/themen/${a.id}/lernen`)}`;
  // Satz davor: Sprecher 12.12.2026, FREI in der Fassung des Gestalters (Paar Zeile + Schaltfläche). Ohne Konto endet der Link an der
  // Anmeldung, die öffentliche Registrierung ist zu. "Ich will dabei sein" ist Text-Link (keine zweite Schaltfläche) auf dieselbe
  // Adresse wie die Schaltfläche im Kopf; data-zugang lässt das Skript unten utm_* anhängen.
  const zugang = `/zugang/?buch=${encodeURIComponent(b.slug)}`;
  return `<p class="app-weiter-satz">Noch kein Konto? Frag über „<a data-zugang href="${zugang}">Ich will dabei sein</a>“ Zugang an.</p>
  <p class="app-weiter"><a class="btn haupt" id="app-weiter" data-app-thema href="${ziel}">${esc(APP_THEMA_TEXT)}</a></p>`;
}

function kartenSektion(b) {
  const karten = b.kartenvoll ?? [];
  if (karten.length === 0) return '';
  // Freier Zugang ist ein Teaser: höchstens TEASER_KARTEN Karten, je eine Frage (Heiko, 20.12.2026).
  // Das Sternbild oben zeigt weiterhin alle Karten und die Verbindungen über die Bücher; die volle
  // Erfahrung kommt nach der Anmeldung.
  const TEASER_KARTEN = 5;
  const teaser = karten.slice(0, TEASER_KARTEN);
  const hinweis = karten.length > teaser.length
    ? `<p class="teaser-hinweis">Der Rest der Karten und Fragen kommt mit der Anmeldung.</p>`
    : '';
  return `<section class="sek alt" id="probe" aria-labelledby="probe-h"><div class="wrap">
  <h2 id="probe-h">${esc(b.probeTitel || 'Gehe deinen eigenen Weg durch die Karten')}</h2>
  <p class="lead">Das Thema in kleinen Schritten: die Karten sind der leichtgewichtige Zugang. Tippe einen Stern an oder öffne eine Karte; wer alle richtig beantwortet, lässt den Stern leuchten.</p>
  <p class="stand" id="stand" aria-live="polite">Du kannst 0 von ${teaser.length} Karten.</p>
  <div id="kartenliste" data-gesamt="${teaser.length}">
  ${teaser.map((k, i) => kartenBlock(k, i, 1)).join('\n  ')}
  </div>
  ${hinweis}
  ${appThemaLink(b)}
</div></section>`;
}

// Der Beitrag zum Buch steht immer ausgeklappt (kein Klappen, damit er nicht überlesen wird), mit orangem Balken links,
// klar als Meinungsbeitrag gekennzeichnet. Ohne Feld grundlage steht der Zusatz „auf Grundlage von …“; grundlage: "" lässt ihn weg.
// Ist der Beitragstitel Zeichen für Zeichen die Leitfrage (die schon in der h1 steht), entfallen Titel UND Etikett:
// ein Etikett über nichts wäre ein Stummel (Sprecher 11.11.2026, #505 Z3). Weicht er auch nur in einem Zeichen ab
// (Marshall: „–“ statt „,“), bleibt beides: dort setzt das Etikett seinen Satz im Titel fort.
function beitragFalte(bt, buchTitel, buchAutor, leitfrage) {
  if (!bt || !bt.absaetze || bt.absaetze.length === 0) return '';
  const titelDoppelt = bt.titel === leitfrage;
  return `<section class="beitrag-fold" aria-label="Meinungsbeitrag">
    ${!titelDoppelt && bt.etikett ? `<p class="bk">${esc(bt.etikett)}</p>` : ''}
    ${titelDoppelt ? '' : `<p class="bt">${esc(bt.titel)}</p>`}
    ${bt.anreisser ? `<p class="anreisser">${esc(bt.anreisser)}</p>` : ''}
    <div class="lesetext">
      ${bt.absaetze.map((a) => `<p>${escInline(a)}</p>`).join('\n      ')}
      ${bt.grundlage === undefined ? `<p class="status">Meinungsbeitrag von ${esc(bt.autor)}: meine Meinung auf Basis meiner Markierungen der gelesenen Werke.</p>` : `<p class="status">Meinungsbeitrag von ${esc(bt.autor)}: meine Meinung auf Basis meiner Markierungen der gelesenen Werke.${bt.grundlage && !bt.grundlage.startsWith('Aus den Markierungen eines Lesers') ? ` ${esc(bt.grundlage)}` : ''}</p>`}
    </div>
  </section>`;
}

// Text der Kachel auf der Startseite und auf /buch/: "<n> Karten <kachelText>". Die Zahl kommt aus den Karten,
// damit sie nicht veraltet. Fehlt kachelText, steht die Einordnung des Buchs.
function kachelBeschreibung(b) {
  const n = (b.kartenvoll ?? []).length;
  return b.kachelText ? `${n} Karten ${b.kachelText}` : (b.einordnung || `${n} Karten`);
}

// Handtext "naechsteWoche": nur auf der Seite des neuesten Buchs (wie bisher; auf allen anderen stand dort der
// Neu-Kasten, der seit #505 im Abschnitt "Weiter in anderen Büchern" aufgeht, siehe weiterAuswahl()).
function ausblick(b, neu) {
  if (neu && neu.slug !== b.slug) return '';
  return b.naechsteWoche ? `<h2 style="margin-top:32px">Ausblick</h2><p>${esc(b.naechsteWoche)}</p>` : '';
}

// Ziel einer Brücke: "/buch/<slug>/" eines Buchs, das es gibt. Alles andere wäre ein toter Link und bricht den Bau
// (#505 Q2-6). Ein Buch, das es nur als Entwurf gibt, ist kein Fehler: die Brücke wird dann übergangen.
function brueckenZiel(b, br, alleSlugs) {
  const m = /^\/buch\/([a-z0-9-]+)\/$/.exec(String(br.url ?? ''));
  if (!m) throw new Error(`${b.slug}.json: Brücke „${br.titel}“ hat keine URL der Form /buch/<slug>/: ${br.url}`);
  if (!alleSlugs.has(m[1])) throw new Error(`${b.slug}.json: Brücke „${br.titel}“ zeigt auf ein Buch, das es nicht gibt: ${br.url}`);
  return m[1];
}

// Abschnitt "Weiter in anderen Büchern" (#505 B7, Entwurf Q2-1): 3–4 Bücher als echte Links, aus `sichtbar`
// (Reihenfolge wie /buch/), ohne das eigene Buch, ohne Doppelte, in dieser Folge:
// 1. das neueste Buch ("Neu"), 2. bis zu zwei Bücher aus den Brücken (mehr Brücken zuerst, sonst Reihenfolge wie /buch/),
// 3. immer das nächstältere Buch (zyklisch), damit jedes Buch einen eingehenden Link hat, 4. auffüllen auf mindestens 3.
// Liefert [{ buch, art: 'neu' | 'bruecke' | 'reihe', gruende: [Kartennamen] }]; bei weniger als zwei sichtbaren Büchern [].
function weiterAuswahl(b, sichtbar, alleSlugs) {
  const slugs = sichtbar.map((x) => x.slug);
  const zaehl = new Map();
  for (const br of b.bruecken ?? []) {
    const ziel = brueckenZiel(b, br, alleSlugs);
    if (ziel === b.slug || !slugs.includes(ziel)) continue;
    if (!zaehl.has(ziel)) zaehl.set(ziel, []);
    zaehl.get(ziel).push(String(br.titel).replace(/^[^:]+:\s*/, ''));
  }
  const i = slugs.indexOf(b.slug);
  if (i < 0 || slugs.length < 2) return [];
  const brueck = [...zaehl.keys()].sort((x, y) => zaehl.get(y).length - zaehl.get(x).length || slugs.indexOf(x) - slugs.indexOf(y));
  const ring = slugs.slice(i + 1).concat(slugs.slice(0, i));
  const wahl = [];
  const nimm = (s, art) => { if (s !== b.slug && !wahl.some((w) => w.slug === s)) wahl.push({ slug: s, art }); };
  if (slugs[0] !== b.slug) nimm(slugs[0], 'neu');
  for (const s of brueck.slice(0, 2)) nimm(s, 'bruecke');
  nimm(ring[0], 'reihe');
  for (const s of brueck.slice(2).concat(ring.slice(1))) {
    if (wahl.length >= 3) break;
    nimm(s, zaehl.has(s) ? 'bruecke' : 'reihe');
  }
  return wahl.slice(0, 4).map(({ slug, art }) => ({ buch: sichtbar[slugs.indexOf(slug)], art, gruende: [...new Set(zaehl.get(slug) ?? [])].slice(0, 2) }));
}

// Wortlaut T1–T4, Sprecher 11.11.2026 (#505, sprecher-freigaben.md Z. 11209). Grundzeile: mit Brücke die Kartennamen
// aus den Daten (höchstens zwei), sonst die Zahl der Lernkarten aus den Karten. Ein Buch ohne Karten bekäme "0 Lernkarten":
// das wäre ein Fehler, der wie eine Auskunft aussieht, darum bricht der Bau.
function weiterAbschnitt(b, sichtbar, alleSlugs, covers) {
  const wahl = weiterAuswahl(b, sichtbar, alleSlugs);
  if (!wahl.length) return '';
  // Ab 720 px stehen die Karten nebeneinander; das Etikett „Neu“ schöbe den Titel seiner Karte tiefer als die anderen
  // (Entwurf A5: Titel einer Reihe auf derselben Höhe). Die anderen Karten bekommen deshalb einen leeren, unsichtbaren
  // Platzhalter derselben Form; unter 720 px ist er weg. Kein Text im HTML: „Neu“ steht nur auf einer Karte (W3).
  // Titel „X — Y“: geschütztes Leerzeichen vor dem Gedankenstrich, sonst steht er bei 1440 allein auf einer Zeile.
  const mitNeu = wahl.some((w) => w.art === 'neu');
  const karten = wahl.map(({ buch: x, art, gruende }) => {
    const c = covers[x.slug];
    const bild = c
      ? `<span class="mc"><img src="/buch/${esc(x.slug)}/cover-klein.jpg" width="${c.w}" height="${c.h}" alt="" loading="lazy"></span>`
      : `<span class="mc"><span class="ohne" aria-hidden="true">${esc(x.symbol || '📚')}</span></span>`;
    let grund;
    if (gruende.length) grund = `Verbunden über: ${gruende.map((g) => `„${g}“`).join(', ')}`;
    else {
      const n = (x.kartenvoll ?? []).length;
      if (n === 0) throw new Error(`${b.slug}: Abschnitt „Weiter in anderen Büchern“ nennt ${x.slug}, das Buch hat keine Lernkarten`);
      grund = `${n} Lernkarten`;
    }
    return `<li><a class="mehr-karte" href="/buch/${esc(x.slug)}/" data-weiter="${esc(x.slug)}" data-art="${art}">${bild}<span class="mt">${art === 'neu' ? '<span class="mn">Neu</span>' : mitNeu ? '<span class="mn mn-platz" aria-hidden="true"></span>' : ''}<span class="mk">${esc(x.kachelTitel || x.titel).replace(/ — /g, ' — ')}</span><span class="ma">${esc(x.autor)}</span><span class="mg">${esc(grund)}</span></span></a></li>`;
  });
  return `<section class="sek" id="weiter" aria-labelledby="weiter-h"><div class="wrap">
  <h2 id="weiter-h">Weiter in anderen Büchern</h2>
  <ul class="mehr-liste">
  ${karten.join('\n  ')}
  </ul>
</div></section>`;
}

// Zeile "Alle Bücher" unter der Fußzeile der Startseite (#505 B7, Entwurf S2, Wortlaut T5). Die Startseite ist eine
// React-Seite mit leerem #root; diese Zeile steht deshalb beim Bau im HTML, damit Roboter ohne JavaScript /buch/ finden.
// Der Platzhalter muss genau einmal da sein, sonst fehlt die Zeile still oder steht doppelt: dann bricht der Bau.
const BUECHER_FUSS = '<!--BUECHER-FUSS-->';
async function buecherFuss(sichtbar) {
  const links = sichtbar.slice(0, 3).map((x) => `<a href="/buch/${esc(x.slug)}/">${esc((x.kachelTitel || x.titel).split(' — ')[0])}</a>`).join('');
  const zeile = sichtbar.length ? `<nav class="buecher-fuss" lang="de" aria-label="Bücher" style="background:#1C2A33;color:rgba(255,255,255,.7);font:14px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<style>.buecher-fuss .bf{max-width:72rem;margin:0 auto;padding:0 24px 28px;display:flex;flex-wrap:wrap;align-items:center;gap:0 18px}.buecher-fuss a{display:inline-flex;align-items:center;min-height:44px;color:rgba(255,255,255,.7);text-decoration:none}.buecher-fuss a:hover{color:#fff}.buecher-fuss .bt{color:#fff;font-weight:600}</style>
<div class="bf"><a class="bt" href="/buch/">Alle Bücher</a>${links}<a href="${TRAINER_HREF}">${TRAINER_TEXT}</a></div></nav>` : '';
  // #609: jede vorgerenderte Seite der App (src/routes/seiten.ts) trägt die Leiste, in jeder Sprache (Schritt 3), dazu
  // 404.html (Hülle). Die Leiste bleibt deutsch beschriftet (lang="de"): Die Bücher sind deutsch (Heiko E-536 "a").
  const { fassungen } = await import(path.join(root, 'src/routes/seiten.ts'));
  const { SPRACHEN } = await import(path.join(root, 'src/lib/sprachen.ts'));
  const dateien = [...fassungen(SPRACHEN).map((f) => path.join(...f.pfad.split('/').filter(Boolean), 'index.html')), '404.html'];
  for (const datei of dateien) {
    const p = path.join(distDir, datei);
    const html = await readFile(p, 'utf8');
    const anzahl = html.split(BUECHER_FUSS).length - 1;
    if (anzahl !== 1) throw new Error(`dist/${datei}: Platzhalter ${BUECHER_FUSS} steht ${anzahl}-mal da, erwartet genau einmal (index.html, nach <div id="root">)`);
    await writeFile(p, html.replace(BUECHER_FUSS, zeile), 'utf8');
  }
}

// Vorschaubild für /buch/ (#505 B10, Entwurf O3, Wortlaut T6–T9): 1200 × 630, links Titel und Zahl, rechts ein Fächer
// aus den Covern der vier neuesten Bücher (kleine Fassung, 480 px breit, hier 247 px: nie vergrößert), das neueste vorn.
// Unter zwei Büchern mit Cover entfällt das Bild (O3-4): dann das allgemeine /og/buchseite.png.
// Titel 67 statt 68 px: bei 68 misst „Lernkarten zu“ 441 px, die Grenze ist 440. Schatten nur nach unten versetzt,
// damit rechts 70 px frei bleiben (mit 6 px seitlich waren es 65).
const OG_UEBERSICHT_GRENZE = 300 * 1024;
async function uebersichtBild(sichtbar, covers, ziel) {
  const mit = sichtbar.filter((x) => covers[x.slug]).slice(0, 4);
  if (mit.length < 2) return null;
  const W = 1200, H = 630, CH = 380;
  const font = `font-family="Helvetica Neue, Helvetica, Arial, Liberation Sans, DejaVu Sans, sans-serif"`;
  // Abstand der Cover im Fächer: 105 px; ist das letzte Cover breit (Buch 10: Nr. 6 liegt an vierter Stelle, 269 px), wird der Abstand
  // gerade so weit verkleinert, dass rechts 70 px frei bleiben (15.11.2026; vorher brach der Bau mit „Cover reichen bis x 1144“ ab).
  const breiten = mit.map((x) => Math.round(CH * covers[x.slug].w / covers[x.slug].h));
  const schritt = mit.length > 1 ? Math.min(105, Math.floor((W - 70 - 560 - breiten[mit.length - 1]) / (mit.length - 1))) : 105;
  const lagen = mit.map((x, k) => ({ x, left: 560 + k * schritt, top: 125 + (k % 2) * 20, w: breiten[k] }));
  const rechts = Math.max(...lagen.map((l) => l.left + l.w));
  if (rechts > W - 70) throw new Error(`/buch/og.jpg: Cover reichen bis x ${rechts}, rechter Rand muss 70 px frei bleiben`);
  const schatten = lagen.map((l) => `<rect x="${l.left}" y="${l.top + 10}" width="${l.w}" height="${CH}" rx="6" fill="#000" opacity="0.5"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#0F1419"/>
  <g ${font}>
  <text x="80" y="214" font-size="67" font-weight="700" fill="#F4F5F7">Lernkarten zu</text>
  <text x="80" y="288" font-size="67" font-weight="700" fill="#F4F5F7">Büchern</text>
  <text x="80" y="352" font-size="34" fill="#BDE3E6">${sichtbar.length} Bücher zum Durchspielen</text>
  <text x="80" y="${H - 70}" font-size="24" font-weight="600" fill="#E3A72F">Wissensgraphen mit Lernkarten <tspan fill="#FFFFFF">· made by plinyoo</tspan></text></g>
  ${schatten}
</svg>`;
  // Hinten zuerst zeichnen: das neueste Cover liegt oben.
  const ebenen = [];
  for (const l of [...lagen].reverse()) {
    const input = await sharp(path.join(distDir, 'buch', l.x.slug, 'cover-klein.jpg')).resize(l.w, CH, { fit: 'cover' }).toBuffer();
    ebenen.push({ input, left: l.left, top: l.top });
  }
  const daten = await sharp(Buffer.from(svg)).composite(ebenen).flatten({ background: '#0F1419' }).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  if (daten.length > OG_UEBERSICHT_GRENZE) throw new Error(`/buch/og.jpg: ${daten.length} Bytes, Grenze ${OG_UEBERSICHT_GRENZE}`);
  await writeFile(ziel, daten);
  const zahl = ZAHLWORT[mit.length];
  return { url: `${SITE}/buch/og.jpg`, w: W, h: H, alt: `Die Cover der ${zahl} neuesten Bücher bei plinyoo neben dem Titel Lernkarten zu Büchern` };
}

// Übersichtsseite /buch/: alle veröffentlichten Bücher, das neueste zuerst, mit Cover (kleine Fassung, siehe main).
// og: Vorschaubild aus uebersichtBild() oder null (dann das allgemeine Bild, O3-4).
function uebersicht(buecher, covers, og) {
  const desc = `Aus jedem Buch wird ein Wissensgraph: Lernkarten, Verbindungen und Fragen zum Durchspielen. ${buecher.length} Bücher, das neueste zuerst.`;
  const bild = og || { url: `${SITE}/og/buchseite.png`, w: 1200, h: 630, alt: 'plinyoo' };
  const cover = (b, klasse) => {
    const c = covers[b.slug];
    if (!c) return `<div class="${klasse} ohne" aria-hidden="true"><span>${esc(b.symbol || '📚')}</span></div>`;
    return `<img class="${klasse}" src="/buch/${esc(b.slug)}/cover-klein.jpg" width="${c.w}" height="${c.h}" alt="Buchcover: ${esc(b.titel)} von ${esc(b.autor)}" loading="${klasse === 'cv gross' ? 'eager' : 'lazy'}">`;
  };
  const [neuestes, ...rest] = buecher;
  const gross = `<article class="gross-karte">
    <a class="cv-link" href="/buch/${esc(neuestes.slug)}/" tabindex="-1" aria-hidden="true">${cover(neuestes, 'cv gross')}</a>
    <div class="gross-text">
      <p class="neu-label">Neu</p>
      <h2><a href="/buch/${esc(neuestes.slug)}/">${esc(neuestes.kachelTitel || neuestes.titel)}</a></h2>
      <p class="autor">${esc(neuestes.autor)}</p>
      <p>${esc(kachelBeschreibung(neuestes))}</p>
      <p class="aktion"><a class="btn haupt" href="/buch/${esc(neuestes.slug)}/">Zur Buchseite</a></p>
    </div>
  </article>`;
  const kacheln = rest.map((b) => `<li class="karte">
    <a class="cv-link" href="/buch/${esc(b.slug)}/" tabindex="-1" aria-hidden="true">${cover(b, 'cv')}</a>
    <h2><a href="/buch/${esc(b.slug)}/">${esc(b.kachelTitel || b.titel)}</a></h2>
    <p class="autor">${esc(b.autor)}</p>
    <p class="text">${esc(kachelBeschreibung(b))}</p>
    <p class="aktion"><a class="btn" href="/buch/${esc(b.slug)}/">Zur Buchseite</a></p>
  </li>`).join('\n  ');
  const liste = buecher.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/buch/${b.slug}/`, name: b.kachelTitel || b.titel }));
  const krumen = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Startseite', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: 'Bücher', item: `${SITE}/buch/` }] };
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': [krumen, { '@type': 'CollectionPage', name: 'Alle Bücher bei plinyoo', url: `${SITE}/buch/`, mainEntity: { '@type': 'ItemList', itemListElement: liste } }] }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lernkarten zu Büchern: Wissensgraphen zum Durchspielen | plinyoo</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/buch/">
<meta property="og:site_name" content="plinyoo">
<meta property="og:type" content="website">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="Lernkarten zu Büchern: Wissensgraphen zum Durchspielen | plinyoo">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/buch/">
<meta property="og:image" content="${bild.url}">
<meta property="og:image:width" content="${bild.w}">
<meta property="og:image:height" content="${bild.h}">
<meta property="og:image:alt" content="${esc(bild.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="${esc(bild.alt)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://plausible.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://plausible.io; base-uri 'self'; form-action 'self'">
${CSS}
<style>
.uebersicht .kopf{padding:32px 0 8px}
.krumen{display:flex;align-items:center;gap:8px;margin:0 0 20px;font-size:15px;color:#5a6b77}
.krumen a{font-weight:600}
.uebersicht .kopf h1{margin:0 0 12px}
.uebersicht .kopf p{max-width:640px;margin:0;color:#3d4d58}
.gross-karte{display:grid;grid-template-columns:minmax(150px,240px) 1fr;gap:32px;align-items:center;margin:32px 0 40px;padding:28px;border:1px solid #d6e4e2;border-left:6px solid #e8a838;border-radius:14px;background:#fff;box-shadow:0 18px 50px -28px rgba(17,19,31,.45)}
.gross-text h2{margin:0 0 6px;font-size:26px;line-height:1.2}
.gross-text .autor,.karte .autor{margin:0 0 12px;color:#5a6b77}
.gross-text p{margin:0 0 12px}
.neu-label{display:inline-block;margin:0 0 10px!important;padding:3px 12px;border-radius:999px;background:#e8a838;color:#fff;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:24px;padding:0;margin:0;list-style:none}
.karte{display:flex;flex-direction:column;padding:22px;border:1px solid #d6e4e2;border-radius:12px;background:#fff;transition:box-shadow .2s,transform .2s}
.karte:hover{box-shadow:0 16px 40px -24px rgba(17,19,31,.5);transform:translateY(-2px)}
.karte h2{margin:16px 0 4px;font-size:19px;line-height:1.25}
.karte .text{flex-grow:1;margin:0 0 16px;font-size:16px;color:#3d4d58}
.karte .aktion,.gross-text .aktion{margin:0}
.cv-link{display:flex;align-items:center;justify-content:center;height:270px;text-decoration:none}
.gross-karte .cv-link{height:auto}
.cv{display:block;width:auto;max-width:100%;max-height:270px;height:auto;margin:0 auto;border:1px solid #d6e4e2;border-radius:6px;box-shadow:0 12px 28px -14px rgba(17,19,31,.55);background:#fff}
.cv.gross{width:100%;max-width:240px;max-height:none}
.cv.ohne{display:flex;align-items:center;justify-content:center;aspect-ratio:2/3;background:#e6f1ef;font-size:48px}
.abschluss{margin:48px 0 8px;padding:32px;border-radius:14px;background:#11131F;color:#fff;text-align:center}
.abschluss h2{margin:0 0 8px;color:#fff}
.abschluss p{margin:0 0 18px;color:#cbd5db}
@media(max-width:640px){.gross-karte{grid-template-columns:1fr;gap:20px;padding:20px;text-align:center}.cv.gross{max-width:200px}.gross-text h2{font-size:22px}}
</style>
<script type="application/ld+json">${ld}</script>
<script async src="https://plausible.io/js/pa--uQFBayBpH0z77zfdWY78.js"></script>
<script>window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()</script>
</head>
<body class="uebersicht">
<header class="top"><div class="wrap">
  <a class="logo" href="/" aria-label="plinyoo, zur Startseite">plinyoo</a>
  <nav aria-label="Hauptnavigation">
    <a class="login" href="${LOGIN}">Anmelden</a>
    <a class="btn haupt" href="/zugang/">Ich will dabei sein</a>
  </nav>
</div></header>
<main>
<section class="sek"><div class="wrap">
  <div class="kopf">
    <nav class="krumen" aria-label="Brotkrumen"><a href="/">← Startseite</a><span aria-hidden="true">›</span><span aria-current="page">Bücher</span></nav>
    <h1>Lernkarten zu Büchern</h1>
    <p>Aus jedem Buch wird ein Wissensgraph: Karten, Verbindungen und Fragen. Such dir ein Buch aus und spiel es durch. Das neueste steht oben.</p>
  </div>
  ${gross}
  ${rest.length ? `<ul class="raster">
  ${kacheln}
  </ul>` : ''}
  <div class="abschluss">
    <h2>Was willst du als Nächstes können?</h2>
    <p>Sag uns, was dich interessiert. Wir zeigen dir den Weg, allein oder mit deinem Team.</p>
    <p style="margin:0"><a class="btn haupt" href="/zugang/">Ich will dabei sein</a></p>
    <p style="margin:12px 0 0">Wir melden uns persönlich bei dir.</p>
  </div>
</div></section>
</main>
<footer><div class="wrap">
  <a href="/">Startseite</a><a href="${TRAINER_HREF}">${TRAINER_TEXT}</a>${FUSS_EINSTIEG}<a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a><a href="/urheberrecht/">Urheberrecht</a>
</div></footer>
</body>
</html>
`;
}

const CSS = `<style>
:root{--bg:#F4F5F7;--ink:#141A1F;--muted:#5B6672;--line:#D7DEE6;--teal:#6FB3B8;--teal-d:#3E8A90;--mist:#E6F0EF;--amber:#E3A72F;--graphite:#1C2A33;--surface2:#F8FAFC}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--graphite)}
.wrap{max-width:900px;margin:0 auto;padding:0 20px}
.entwurf{background:var(--amber);color:#1C2A33;text-align:center;padding:8px 12px;font-weight:600;font-size:14px}
header.top{border-bottom:1px solid var(--line);background:#fff}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;padding-bottom:12px}
header.top .logo{font-weight:700;font-size:20px;text-decoration:none;color:var(--graphite)}
header.top nav{display:flex;align-items:center;gap:10px}
.login{font-size:15px;color:var(--muted);text-decoration:none;padding:8px 6px}
.btn{display:inline-block;padding:12px 18px;border-radius:10px;border:2px solid var(--graphite);color:var(--graphite);font-weight:600;text-decoration:none;background:#fff;margin:0 10px 10px 0;line-height:1.3}
.btn:hover{background:var(--mist)}
.btn.haupt{background:var(--graphite);color:#fff}
.btn.haupt:hover{background:#12202a}
header.top .btn{margin:0;padding:8px 14px;font-size:15px}
.hero{padding:44px 0 36px}
.eyebrow{display:inline-block;margin:0 0 14px;padding:4px 12px;border-radius:999px;background:var(--mist);font-size:13px;font-weight:600;color:var(--teal-d)}
.eyebrow .nb{white-space:nowrap}
.hero h1{margin:0 0 14px;font-size:clamp(28px,5.2vw,42px);line-height:1.15;color:var(--graphite)}
.hero .grid{display:grid;grid-template-columns:1fr;gap:22px}
@media(min-width:660px){.hero .grid.mit-cover{grid-template-columns:1fr 160px;align-items:start}}
.meta{color:var(--muted);font-size:15px;margin:0 0 12px}
.hero .lead{font-size:18px;color:var(--muted);margin:0 0 20px}
figure.cover{margin:0}
figure.cover img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:4px;background:#fff}
figure.cover figcaption{font-size:12px;color:var(--muted);margin-top:6px}
.sek{padding:48px 0}
.sek.alt{background:var(--surface2);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.sek h2{margin:0 0 8px;font-size:clamp(22px,4vw,28px);color:var(--graphite)}
.sek .lead{color:var(--muted);margin:0 0 18px}
.karten3{display:grid;grid-template-columns:1fr;gap:14px;margin-top:18px}
@media(min-width:720px){.karten3{grid-template-columns:repeat(3,1fr)}}
.k3{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px;display:flex;flex-direction:column}
.k3 .rl{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--teal-d);margin:0 0 6px}
.k3 h3{margin:0 0 8px;font-size:18px;color:var(--graphite)}
.k3 p{margin:0 0 10px;font-size:15px;color:var(--muted)}
.k3 .weiter{margin-top:auto;font-weight:600;font-size:15px}
.schritt{counter-increment:s}
.schritt h3::before{content:counter(s);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-right:10px;border-radius:50%;background:var(--graphite);color:#fff;font-size:14px}
.schritte{counter-reset:s}
.uni{background:var(--graphite);border-radius:14px;padding:10px 10px 4px}
.uniscroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.uni svg{display:block;width:100%;height:auto}
@media(max-width:719px){.uni svg{min-width:620px}.uni .n .hit{transform:scale(1.35);transform-box:fill-box;transform-origin:center}}
.uni .wolke circle{fill:#9FB6C2}
.uni .e{stroke:#4C7A82;stroke-width:1.3;opacity:.75}
.uni .e.voraussetzung{stroke-width:1.8}
.uni .e.weg{stroke:var(--amber);stroke-width:3.2;opacity:1}
.uni .n{cursor:pointer;outline:none}
.uni .n .hit{fill:transparent}
.uni .e.bruecke{stroke:#9FB6C2;stroke-dasharray:5 5;opacity:.55}
.uni .n.tuer .k{fill:transparent;stroke:#BDE3E6;stroke-width:2;stroke-dasharray:3 3}
.uni .n.tuer:hover .k,.uni .n.tuer:focus-visible .k{fill:#BDE3E6}
.uni .n.tuer text{display:block;fill:#BDE3E6;font-size:12px}
.uni .n .k{fill:#BDE3E6;transition:fill .2s,r .2s;filter:drop-shadow(0 0 5px rgba(160,215,220,.55))}
.uni .n:hover .k,.uni .n:focus-visible .k{fill:#fff;r:10}
.uni .n:focus-visible .hit{stroke:#fff;stroke-width:1.5}
.uni .n.besucht .k{fill:var(--amber);filter:drop-shadow(0 0 7px rgba(227,167,47,.8))}
.uni .n.nachbar .k{stroke:var(--amber);stroke-width:2.5;animation:puls 1.6s ease-in-out infinite}
.uni .n text{display:none;fill:#E6F0EF;font-size:13px;pointer-events:none}
.uni .weg{margin:8px 6px 4px;color:#E6F0EF;font-size:16px;min-height:3.2em}
.uni .wegtools{margin:0 6px 8px}
.uni .teilen{color:#BDE3E6}
@keyframes puls{50%{stroke-opacity:.25}}
@media(prefers-reduced-motion:reduce){.uni .n.nachbar .k{animation:none}}
@media(min-width:720px){.uni .n.besucht text,.uni .n:hover text,.uni .n:focus-visible text{display:block}}
details.liste{margin-top:14px;border:0;padding:0}
details.liste summary{font-weight:500;font-size:15px;color:var(--muted)}
ol.karten{margin:14px 0 0;padding-left:22px}
ol.karten li{margin:4px 0}
.status{font-size:13px;color:var(--muted);margin-top:8px}
.karte{background:#fff;border:1px solid var(--line);border-left:4px solid var(--teal);border-radius:10px;padding:14px 18px;margin:14px 0}
.karte h3{margin:2px 0 8px;font-size:18px;color:var(--graphite)}
.karte p{margin:6px 0}
.kl,.fl{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--teal-d);margin:0}
.ft{font-weight:700;margin:6px 0 10px}
.opts{display:grid;gap:8px}
.opt{display:block;width:100%;text-align:left;padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:#fff;font:inherit;color:var(--ink);cursor:pointer}
.opt:hover:not(:disabled){background:var(--mist)}
.opt:disabled{cursor:default}
.opt.richtig{border-color:#2F7D4F;background:#E8F4EC}
.opt.falsch{border-color:#B3402F;background:#FBEAE7}
.rueck{margin:12px 0 0;font-size:15px}
.nachher{margin-top:12px}
.js .nachher{display:none}
.js .nachher.offen{display:block}
.nachher .beleg{font-size:14px;color:var(--muted);border-left:2px solid var(--teal);padding-left:12px}
.nachher .bl{font-weight:600;color:var(--ink)}
.nachher .de{font-size:13px}
.ohnejs{font-size:13px;color:var(--muted)}
.quelle{font-size:13px;color:var(--muted);margin-top:14px}
.stand{font-weight:600;color:var(--graphite);margin:0 0 14px}
#kartenliste{display:grid;gap:10px}
.app-weiter-satz{margin:20px 0 0}
.app-weiter-satz a{padding:12px 2px;text-decoration:underline;text-underline-offset:2px}
.app-weiter{margin:16px 0 0}
details.kartek,details.kartek:first-of-type{background:#fff;border:1px solid var(--line);border-radius:12px;padding:0 18px}
details.kartek[open]{padding-bottom:10px}
details.kartek.gewaehlt{border-left:4px solid var(--amber)}
details.kartek.gekonnt{border-color:#2F7D4F}
.kartek summary{display:flex;align-items:center;gap:10px;padding:14px 0;cursor:pointer;font-weight:600;color:var(--graphite);list-style:none}
.kartek summary::-webkit-details-marker{display:none}
.kartek .ks{color:var(--teal);font-size:18px}
.kartek.gekonnt .ks{color:var(--amber)}
.kartek .kt{flex:1}
.kartek .kstatus{font-weight:400;font-size:14px;color:var(--muted);white-space:nowrap}
.kartek.gekonnt .kstatus{color:#2F7D4F;font-weight:600}
.kartek .karte{margin-top:0}
.kartek .frage{margin:20px 0 4px;padding-top:20px;border-top:1px solid var(--line)}
.nochmal{margin-top:10px;background:none;border:0;padding:0;font:inherit;font-size:15px;color:var(--graphite);text-decoration:underline;cursor:pointer}
.uni .n.gekonnt .k{fill:#fff;stroke:var(--amber);stroke-width:3;filter:drop-shadow(0 0 8px rgba(255,255,255,.85))}
.uni .n.gekonnt.besucht .k{fill:var(--amber)}
.abschluss .rollen a{color:#fff}
.abschluss .rollen{font-size:15px}
.kauf{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px 20px 12px}
.kauf .meta{margin-bottom:12px}
.anzeige{display:inline-block;margin-left:8px;padding:1px 6px;border:1px solid var(--muted);border-radius:4px;font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;vertical-align:middle}
.hinweis{font-size:13px;color:var(--muted);margin:4px 0 0}
details.faq{border-bottom:1px solid var(--line);padding:14px 0}
details.faq:first-of-type{border-top:1px solid var(--line)}
summary{cursor:pointer;font-weight:600;color:var(--graphite)}
details.faq p{margin:10px 0 0;color:var(--muted)}
.abschluss{background:var(--graphite);color:#fff;padding:52px 0}
.abschluss h2{margin:0 0 10px;font-size:clamp(22px,4vw,28px);color:#fff}
.abschluss p{margin:0 0 18px;color:#D3DEE6}
.abschluss .btn{border-color:#fff;color:#fff;background:transparent}
.abschluss .btn:hover{background:rgba(255,255,255,.12)}
.abschluss .btn.haupt{background:#fff;color:var(--graphite)}
.abschluss .btn.haupt:hover{background:#E6F0EF}
.teilen-zeile{margin:22px 0 0;font-size:15px}
.teilen-zeile a{color:#fff}
.ico{width:1.1em;height:1.1em;vertical-align:-.2em;margin-right:.3em}
a.sozial{white-space:nowrap}
.teilen{background:none;border:0;padding:0;font:inherit;color:#fff;text-decoration:underline;cursor:pointer}
.lesetext{max-width:65ch}
.lesetext p{margin:0 0 24px;line-height:1.7}
.beitrag-fold{margin:18px 0 0;max-width:68ch;border-left:3px solid var(--amber);padding:2px 0 2px 14px;font-size:17px}
@media(min-width:768px){.beitrag-fold{font-size:18px}}
.beitrag-fold .bk{display:block;font-size:1em;font-weight:600;color:var(--teal-d);margin:0 0 2px}
.beitrag-fold .bt{display:block;font-size:1em;color:var(--graphite);font-weight:700;margin:0 0 4px}
.beitrag-fold .anreisser{display:block;font-size:1em;color:var(--ink);margin:0 0 14px}
.beitrag-fold .lesetext{max-width:none}
.beitrag-fold .lesetext p{font-size:1em;color:var(--ink);line-height:1.65}
.beitrag-fold .lesetext p.status{font-size:.8em;color:var(--muted);margin-top:6px}
.mehr-liste{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:12px}
.mehr-karte{display:flex;gap:14px;align-items:flex-start;height:100%;min-height:44px;padding:14px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);text-decoration:none}
.mehr-karte:hover{background:var(--mist)}
.mehr-karte:focus-visible{outline:3px solid var(--teal-d);outline-offset:2px}
.mehr-karte .mc{flex:none;display:flex;align-items:flex-end;justify-content:center;width:64px}
.mehr-karte .mc img,.mehr-karte .ohne{display:block;width:64px;height:auto;border:1px solid var(--line);border-radius:4px;background:#fff}
.mehr-karte .ohne{display:flex;align-items:center;justify-content:center;aspect-ratio:2/3;background:var(--mist);font-size:28px}
.mehr-karte .mt{display:block;min-width:0}
.mehr-karte .mk{display:block;font-weight:700;color:var(--graphite);line-height:1.3;text-decoration:underline;text-underline-offset:3px}
.mehr-karte .ma{display:block;margin-top:2px;font-size:15px;color:var(--muted)}
.mehr-karte .mg{display:block;margin-top:8px;font-size:14px;color:var(--muted);line-height:1.45}
.mehr-karte .mn{display:inline-block;margin:0 0 6px;padding:2px 10px;border-radius:999px;background:#E8A838;color:#1C2A33;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}
.mehr-karte .mn-platz{display:none}
@media(min-width:720px){.mehr-karte .mn-platz{display:inline-block;visibility:hidden}.mehr-karte .mn-platz::before{content:"Neu"}.mehr-liste{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}.mehr-karte{flex-direction:column}.mehr-karte .mc{width:96px;height:144px}.mehr-karte .mc img,.mehr-karte .ohne{width:auto;max-width:96px;max-height:144px;object-fit:contain}.mehr-karte .ohne{width:96px}}
footer{padding:22px 0 30px;font-size:14px;color:var(--muted)}
footer .wrap{display:flex;flex-wrap:wrap;gap:6px 14px}
footer a{color:var(--muted);display:inline-flex;align-items:center;min-height:44px}
@media(min-width:768px){
body{font-size:18px}
.meta{font-size:16px}
.k3 p,.rueck{font-size:16.5px}
.nachher .beleg{font-size:15.5px}
.nachher .de,.ohnejs,.quelle,.status,.hinweis{font-size:14.5px}
.kl,.fl,.k3 .rl{font-size:13px}
.login{font-size:16px}
footer{font-size:15px}
summary{font-size:18px}
}
</style>`;

// Beschreibung im Suchtreffer (meta description, og:description). Wortlaut je Buch im Feld suchBeschreibung,
// freigegeben vom Sprecher (11.11.2026, #505 Z2). Kartenzahl {n} und Fragenzahl {fragen} kommen aus kartenvoll,
// nie von Hand: sonst veraltet der Satz bei der nächsten Karte. Lässt sich die Fragenzahl nicht als Zahlwort
// sagen, entfällt sie („je mit Quelle und Fragen“). Was der Satz behauptet und die Daten nicht halten, bricht den Bau ab.
const ZAHLWORT = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht', 9: 'neun', 10: 'zehn' };
function suchBeschreibung(b) {
  const vorlage = b.suchBeschreibung;
  if (!vorlage) {
    if (b.draft) return b.leitfrage;
    throw new Error(`${b.slug}: Feld suchBeschreibung fehlt (Wortlaut vom Sprecher, mit {n} und {fragen})`);
  }
  const karten = b.kartenvoll ?? [];
  if (karten.length === 0) throw new Error(`${b.slug}: suchBeschreibung nennt Lernkarten, kartenvoll ist leer`);
  if (vorlage.split('{n}').length !== 2) throw new Error(`${b.slug}: suchBeschreibung braucht genau einmal {n}`);
  if (/je mit Quelle/.test(vorlage) && !karten.every((k) => k.quelle)) throw new Error(`${b.slug}: suchBeschreibung sagt „je mit Quelle“, eine Karte hat keine`);
  let text = vorlage.replace('{n}', String(karten.length));
  if (text.includes('{fragen}')) {
    const zahlen = karten.map((k) => (k.fragen ?? []).length);
    if (zahlen.some((z) => z === 0)) throw new Error(`${b.slug}: suchBeschreibung nennt Fragen, eine Karte hat keine`);
    const min = Math.min(...zahlen);
    const max = Math.max(...zahlen);
    const wort = min === max ? ZAHLWORT[min] : ZAHLWORT[min] && ZAHLWORT[max] ? `${ZAHLWORT[min]} bis ${ZAHLWORT[max]}` : undefined;
    text = wort ? text.replace('{fragen}', wort) : text.replace('{fragen} ', '');
  }
  if (/[{}]/.test(text)) throw new Error(`${b.slug}: suchBeschreibung hat einen unbekannten Platzhalter: ${text}`);
  return text;
}

// cover: null (ohne Cover) oder { w, h, srcset } aus main(); sichtbar/alleSlugs/covers für den Abschnitt „Weiter in anderen Büchern“.
function seite(b, cover, neu, sichtbar, alleSlugs, covers) {
  const mitCover = !!cover;
  const url = `${SITE}/buch/${b.slug}/`;
  const titelVoll = `${b.titel} — ${b.autor}`;
  // Vorschaubild beim Teilen: je Buch 1200 × 630 (vorschaubild()), sonst das allgemeine Bild, ebenfalls 1200 × 630.
  const ogBild = mitCover ? `${url}og.jpg` : `${SITE}/og/buchseite.png`;
  // Wortlaut Sprecher 11.11.2026 (#505 B5, GEÄNDERT): Titel und Autor aus den Buchdaten, nie von Hand.
  const ogAlt = mitCover ? `Lernkarten zu „${b.titel}“ von ${b.autor}, mit Buchcover` : 'plinyoo';
  // Wortlaut T-A, Sprecher 11.11.2026 (#505 Z1): für alle Bücher dieselbe Form, nie je Buch gemischt.
  const titel = `${b.titel} – ${b.autor} | plinyoo`;
  const desc = suchBeschreibung(b);
  const karten = b.karten ?? [];
  const slugQ = encodeURIComponent(b.slug);
  const zugang = `/zugang/?buch=${slugQ}`;

  const faq = [
    ['Stammen die Karten aus dem Buch?', `Nein. Das Buch ist der Anlass, nicht die Vorlage.`],
    ['Muss ich etwas installieren?', 'Nein. plinyoo läuft im Browser, auch auf dem Telefon.'],
    ['Was ist plinyoo?', 'Stell dir vor, alles, was ein Mensch weiß, wäre für jeden anderen begehbar: nicht als Kurs mit festem Gang, sondern als Landschaft, durch die man seinen eigenen Weg wählt. Das ist unser Ziel: Wissen von Kopf zu Kopf zu bringen, ohne dass der Weg dorthin länger, teurer oder dünner wird. plinyoo ist der erste Schritt. <a href="/">Mehr auf der Startseite</a>.'],
  ];

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${b.draft ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:site_name" content="plinyoo">
<meta property="og:type" content="article">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(titelVoll)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogBild}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="${esc(ogAlt)}">
<script type="application/ld+json">${buchLd(b, url, titel, mitCover ? `${url}cover.jpg` : '')}</script>
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://plausible.io 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://plausible.io; base-uri 'self'; form-action 'self'">
${CSS}
<script>document.documentElement.className+=' js';try{if('scrollRestoration' in history){history.scrollRestoration='manual'}}catch(e){}</script>
<script async src="https://plausible.io/js/pa--uQFBayBpH0z77zfdWY78.js"></script>
<script>window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()</script>
</head>
<body>
${b.draft ? '<div class="entwurf">ENTWURF — nicht veröffentlicht, Kartentitel sind Arbeitstitel</div>' : ''}
<header class="top"><div class="wrap">
  <a class="logo" href="/" aria-label="plinyoo, zur Startseite">plinyoo</a>
  <nav aria-label="Hauptnavigation">
    <a class="login" href="${LOGIN}">Anmelden</a>
    <a class="btn haupt" data-zugang href="${zugang}">Ich will dabei sein</a>
  </nav>
</div></header>

<main>
<section class="hero"><div class="wrap">
  <p style="margin:0 0 16px;font-size:15px"><a data-alle-buecher href="/buch/" style="font-weight:600">← Alle Bücher</a></p>
  <p class="eyebrow">${esc(b.titel)} · <span class="nb">${esc(b.autor)}</span></p>
  <div class="grid${mitCover ? ' mit-cover' : ''}">
    <div>
      <h1>${esc(b.leitfrage)}</h1>
      <p class="meta">${b.untertitel ? `${esc(b.untertitel)}<br>` : ''}
      ${b.uebersetzer ? `Aus dem Englischen von ${esc(b.uebersetzer)} · ` : ''}${esc(b.verlag)} · ${esc(b.erschienen)}${b.beitrag ? '' : ''}</p>
      ${b.einordnung ? `<p class="lead">${esc(b.einordnung)}</p>` : ''}
      ${beitragFalte(b.beitrag, b.titel, b.autor, b.leitfrage)}
    </div>
    ${mitCover ? `<figure class="cover"><img src="cover.jpg" srcset="${cover.srcset}" sizes="${COVER_SIZES}" width="${cover.w}" height="${cover.h}" alt="Buchcover: ${esc(b.titel)} von ${esc(b.autor)}"><figcaption>${esc(b.coverCredit || '')}</figcaption></figure>` : ''}
  </div>
</div></section>

${b.platzhalter ? `<section class="sek" aria-labelledby="bald-h"><div class="wrap">
  <h2 id="bald-h">Kommt demnächst</h2>
  <p class="lead">${esc(b.platzhalterText || 'Der Text zu diesem Buch kommt demnächst.')}</p>
</div></section>` : `<section class="sek" aria-labelledby="karten-h"><div class="wrap">
  <h2 id="karten-h">${esc(b.graphTitel || 'Der Wissensgraph zum Buch')}</h2>
  <p class="lead">Jeder Stern ist eine Karte, jede Linie ein Verweis. Such dir einen Stern und geh von dort, wohin es dich zieht: So erschließt du dir deinen eigenen Teil des Wissensuniversums.</p>
  ${universum(b)}
  ${b.kartenStatus ? `<p class="status">${esc(b.kartenStatus)}</p>` : ''}
  <p class="status">${esc(b.kartenIntro)}</p>
</div></section>`}

${kartenSektion(b)}

<section class="sek" aria-labelledby="start-h"><div class="wrap">
  <h2 id="start-h">So fängst du an</h2>
  <div class="karten3 schritte">
    ${SCHRITTE.map((t) => `<div class="k3 schritt"><h3>${esc(t.titel)}</h3><p>${esc(t.text)}</p></div>`).join('\n    ')}
  </div>
</div></section>

<section class="sek alt" id="fuerwen" aria-labelledby="fuerwen-h"><div class="wrap">
  <h2 id="fuerwen-h">Drei Rollen - Fragen?</h2>
  <div class="karten3">
    ${TUEREN.map((t) => `<div class="k3"><p class="rl">${esc(t.label)}</p><h3>${esc(t.titel)}</h3><p>${esc(t.text)}</p></div>`).join('\n    ')}
  </div>
</div></section>

<section class="sek" aria-labelledby="bekommst-h"><div class="wrap">
  <h2 id="bekommst-h">Was du bekommst</h2>
  <div class="karten3">
    ${BEKOMMST.map((t) => `<div class="k3"><h3>${esc(t.titel)}</h3><p>${esc(t.text)}</p></div>`).join('\n    ')}
  </div>
</div></section>

${b.platzhalter && !b.amazonUrl ? '' : `<section class="sek alt" aria-labelledby="buch-h"><div class="wrap">
  <h2 id="buch-h">Das Buch</h2>
  <div class="kauf" aria-label="Bezugsquellen">
    <p class="meta">${esc(b.verlag)} · ISBN ${esc(b.isbn)}</p>
    <p>
      ${b.verlagUrl ? `<a class="btn" data-kauf="verlag" href="${esc(b.verlagUrl)}" rel="noopener">Beim Verlag ansehen</a>` : ''}
      ${b.amazonUrl ? `<a class="btn" data-kauf="amazon" href="${esc(b.amazonUrl)}" rel="sponsored noopener" target="_blank">Bei Amazon bestellen<span class="anzeige">Anzeige</span></a>` : ''}
    </p>
    ${b.leseprobeUrl ? `<p><a data-kauf="leseprobe" href="${esc(b.leseprobeUrl)}" rel="noopener">Leseprobe beim Verlag (PDF)</a></p>` : ''}
    ${b.amazonUrl ? `<p class="hinweis">Der Amazon-Link ist ein Partnerlink (Werbung). Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.</p>` : ''}
  </div>
  ${ausblick(b, neu)}
</div></section>`}

${weiterAbschnitt(b, sichtbar, alleSlugs, covers)}

<section class="sek" aria-labelledby="faq-h"><div class="wrap">
  <h2 id="faq-h">Häufige Fragen</h2>
  ${faq.map(([f, a]) => `<details class="faq"><summary>${esc(f)}</summary><p>${a}</p></details>`).join('\n  ')}
</div></section>

<section class="abschluss" aria-labelledby="abschluss-h"><div class="wrap">
  <h2 id="abschluss-h">Hat dich das neugierig gemacht?</h2>
  <p>Das hier ist ein erster Schritt. Wir sammeln gerade Rückmeldungen: Was hat dir gefallen, was hat gefehlt, was würdest du dir für dich oder dein Team wünschen? Wer Interesse hat, meldet sich hier. Wir antworten persönlich.</p>
  <p><a class="btn haupt" data-zugang href="${zugang}">Ich will dabei sein</a><a class="btn" id="wasist" href="/">Was ist plinyoo?</a></p>
  <p class="rollen">Ich komme als
    ${TUEREN.map((t) => `<a data-rolle="${t.rolle}" href="${zugang}&rolle=${t.rolle}">${esc(t.label)}</a>`).join(' · ')}</p>
  <p class="teilen-zeile">Folge uns auf <a class="sozial" data-sozial="instagram" href="${INSTA}" rel="noopener me" target="_blank" aria-label="Instagram: @plinyoo_path">${ICO_INSTA}Instagram</a> und <a class="sozial" data-sozial="twitter" href="${TWITTER}" rel="noopener me" target="_blank" aria-label="X (Twitter): @plinyoo_path">${ICO_X}X (Twitter)</a>: @plinyoo_path. Oder schick die Seite an jemanden, der sie brauchen kann: <button class="teilen" id="teilen" type="button">Seite weitergeben</button></p>
</div></section>
</main>

<footer><div class="wrap">
  <a href="/">plinyoo.com</a><a href="${TRAINER_HREF}">${TRAINER_TEXT}</a>${FUSS_EINSTIEG}<a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a><a href="/urheberrecht/">Urheberrecht</a><a class="sozial" href="${INSTA}" rel="noopener me" target="_blank" aria-label="Instagram: @plinyoo_path">${ICO_INSTA}Instagram</a><a class="sozial" href="${TWITTER}" rel="noopener me" target="_blank" aria-label="X (Twitter): @plinyoo_path">${ICO_X}X (Twitter)</a>
</div></footer>

<script>
// Landingpage: ohne Sprungmarke immer oben beginnen. Der Browser würde sonst nach Zurück-Taste oder Tab-Wiederherstellung
// an der alten Stelle landen (gemessen: Pixel 3141 auf dem Handy = Abschnitt "13 Karten, viele Wege"), obwohl der Besucher oben beginnen soll.
if(!location.hash){window.scrollTo({top:0,left:0,behavior:'instant'})}
// Herkunft (utm_*) von dieser Seite an das Formular weiterreichen (/zugang/?buch=…&utm_…).
(function(){
  var q=new URLSearchParams(location.search), keep=new URLSearchParams();
  keep.set('buch',${JSON.stringify(b.slug)});
  ['utm_source','utm_medium','utm_campaign'].forEach(function(k){var v=q.get(k);if(v)keep.set(k,v)});
  document.querySelectorAll('[data-zugang],[data-rolle]').forEach(function(a){
    var r=a.getAttribute('data-rolle');
    a.href='/zugang/?'+keep.toString()+(r?'&rolle='+r:'');
  });
  // Karten zum Durchspielen: Fragen beantworten, "Nochmal versuchen", Stern leuchtet bei einer gekonnten Karte
  var liste=document.getElementById('kartenliste');
  var karten=liste?[].slice.call(liste.querySelectorAll('.kartek')):[];
  var gesamt=karten.length, gekonnt={};
  var sterneEls=document.querySelectorAll('#uni .n:not(.tuer)');
  function sternZu(i){return [].filter.call(sterneEls,function(g){return +g.getAttribute('data-i')===i})[0]}
  function ereignis(name,props){if(window.plausible)window.plausible(name,{props:props})}
  function stand(){
    var n=Object.keys(gekonnt).length, el=document.getElementById('stand');
    if(el)el.textContent=(n===gesamt&&gesamt>0)?'Du kannst alle '+gesamt+' Karten. Dein Wissensuniversum leuchtet.':'Du kannst '+n+' von '+gesamt+' Karten.';
  }
  function pruefeKarte(k){
    var bl=k.querySelectorAll('.frage'), i=+k.getAttribute('data-i'), richtig=0, beantwortet=0;
    [].forEach.call(bl,function(b){var st=b.getAttribute('data-status'); if(st)beantwortet++; if(st==='richtig')richtig++;});
    var ok=richtig===bl.length;
    k.classList.toggle('gekonnt',ok);
    var st=sternZu(i); if(st)st.classList.toggle('gekonnt',ok);
    k.querySelector('.kstatus').textContent=ok?'gekonnt ✓':(beantwortet?richtig+' von '+bl.length+' richtig':bl.length+' Fragen');
    if(ok&&!gekonnt[i]){gekonnt[i]=true;ereignis('Karte gekonnt',{karte:k.getAttribute('data-slug')});}
    if(!ok&&gekonnt[i]){delete gekonnt[i];}
    stand();
  }
  // Weitere Messpunkte (ohne Personenbezug): Beitrag gesehen (Hälfte des Textes im Bild), Kauf-Link geklickt
  var bf=document.querySelector('.beitrag-fold');
  if(bf&&'IntersectionObserver' in window){var bfIO=new IntersectionObserver(function(es){if(es[0].isIntersecting){bfIO.disconnect();ereignis('Beitrag gesehen',{});}},{threshold:0.5});bfIO.observe(bf);}
  document.querySelectorAll('[data-weiter]').forEach(function(a){
    a.addEventListener('click',function(){ereignis('Weiter geklickt',{ziel:a.getAttribute('data-weiter'),art:a.getAttribute('data-art')});});
  });
  document.querySelectorAll('[data-kauf]').forEach(function(a){
    a.addEventListener('click',function(){ereignis('Kauf-Link geklickt',{ziel:a.getAttribute('data-kauf')});});
  });
  document.querySelectorAll('.frage').forEach(function(block){
    var k=block.closest('.kartek');
    var opts=block.querySelectorAll('.opt');
    var rueck=block.querySelector('.rueck'), nachher=block.querySelector('.nachher'), nochmal=block.querySelector('.nochmal');
    opts.forEach(function(o){
      o.addEventListener('click',function(){
        var ok=o.getAttribute('data-ok')==='1';
        opts.forEach(function(x){x.disabled=true; if(x.getAttribute('data-ok')==='1')x.classList.add('richtig');});
        if(!ok)o.classList.add('falsch');
        rueck.textContent=(ok?'':'Nicht ganz. ')+o.getAttribute('data-fb');
        nachher.classList.add('offen');
        block.setAttribute('data-status',ok?'richtig':'falsch');
        nochmal.hidden=ok;
        pruefeKarte(k);
        ereignis('Frage beantwortet',{karte:k.getAttribute('data-slug'),frage:String(+block.getAttribute('data-f')+1),richtig:ok?'ja':'nein'});
      });
    });
    nochmal.addEventListener('click',function(){
      opts.forEach(function(x){x.disabled=false;x.classList.remove('richtig','falsch');});
      rueck.textContent='';nachher.classList.remove('offen');nochmal.hidden=true;block.removeAttribute('data-status');
      pruefeKarte(k);
    });
  });
  // Sternenfeld: Weg von Stern zu Stern entlang der Verweise
  (function(){
    var uni=document.getElementById('uni'); if(!uni)return;
    var D=JSON.parse(document.getElementById('uni-daten').textContent);
    var sterne=uni.querySelectorAll('.n:not(.tuer)'), linien=uni.querySelectorAll('.e:not(.bruecke)');
    var status=document.getElementById('weg'), reset=document.getElementById('wegreset');
    var nb=D.titel.map(function(){return []});
    D.kanten.forEach(function(k){nb[k[0]].push(k[1]);nb[k[1]].push(k[0]);});
    var scroller=uni.querySelector('.uniscroll');
    if(scroller)scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;
    function ordneKarten(){
      if(!liste)return;
      var gew=weg.map(function(i){return karten.filter(function(b){return +b.getAttribute('data-i')===i})[0]}).filter(Boolean);
      var rest=karten.filter(function(b){return weg.indexOf(+b.getAttribute('data-i'))<0});
      karten.forEach(function(b){b.classList.toggle('gewaehlt',weg.indexOf(+b.getAttribute('data-i'))>-1)});
      gew.concat(rest).forEach(function(b){liste.appendChild(b)});
      var letzte=gew[gew.length-1]; if(letzte)letzte.open=true;
    }
    var weg=[], gemeldet=false;
    function titel(i){return D.titel[i];}
    function zeichne(){
      var cur=weg.length?weg[weg.length-1]:-1;
      sterne.forEach(function(g){
        var i=+g.getAttribute('data-i');
        g.classList.toggle('besucht',weg.indexOf(i)>-1);
        g.classList.toggle('nachbar',cur>-1&&nb[cur].indexOf(i)>-1&&weg.indexOf(i)<0);
      });
      linien.forEach(function(l){
        var a=+l.getAttribute('data-a'),b=+l.getAttribute('data-b'),ia=weg.indexOf(a),ib=weg.indexOf(b);
        l.classList.toggle('weg',ia>-1&&ib>-1&&Math.abs(ia-ib)===1);
      });
      reset.hidden=weg.length===0;
      ordneKarten();
      if(cur<0){status.textContent='Tippe einen Stern an, um deinen Weg zu beginnen.';return;}
      var weiter=nb[cur].filter(function(i){return weg.indexOf(i)<0}).map(titel);
      // knapp halten: der Satz erscheint bei jedem Klick neu (die leuchtenden Sterne zeigen schon, was angetippt werden kann)
      status.textContent=weg.map(titel).join(' → ')+(weiter.length?' · weiter: '+weiter.join(', '):' · Ende dieses Wegs');
    }
    function waehle(i){
      var cur=weg.length?weg[weg.length-1]:-1;
      var pos=weg.indexOf(i);
      if(cur<0){weg=[i];}
      else if(pos>-1){weg=weg.slice(0,pos+1);}
      else if(nb[cur].indexOf(i)>-1){weg.push(i);}
      else{status.textContent='Kein direkter Verweis von „'+titel(cur)+'" zu „'+titel(i)+'".';return;}
      zeichne();
      if(!gemeldet&&window.plausible){gemeldet=true;window.plausible('Wissensuniversum erkundet');}
    }
    sterne.forEach(function(g){
      var i=+g.getAttribute('data-i');
      g.addEventListener('click',function(){waehle(i)});
      g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();waehle(i)}});
    });
    reset.addEventListener('click',function(){weg=[];zeichne();});
    // Türen zu anderen Büchern
    uni.querySelectorAll('.n.tuer').forEach(function(g){
      function los(){ereignis('Bruecke geklickt',{ziel:g.getAttribute('data-ziel')});setTimeout(function(){location.href=g.getAttribute('data-href')},120)}
      g.addEventListener('click',los);
      g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();los()}});
    });
  })();
  var w=document.getElementById('wasist');
  if(w)w.addEventListener('click',function(){if(window.plausible)window.plausible('Was ist plinyoo geklickt')});
  var t=document.getElementById('teilen');
  t.addEventListener('click',function(){
    ereignis('Seite weitergegeben',{});
    var u=location.origin+location.pathname;
    if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){})}
    else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){t.textContent='Link kopiert'})}
  });
})();
</script>
</body>
</html>
`;
}

async function main() {
  if (!(await exists(contentDir))) return;
  const dateien = (await readdir(contentDir)).filter((f) => f.endsWith('.json'));
  const alle = [];
  for (const f of dateien) {
    const b = JSON.parse(await readFile(path.join(contentDir, f), 'utf8'));
    for (const pflicht of ['slug', 'titel', 'autor', 'leitfrage']) {
      if (!b[pflicht]) throw new Error(`${f}: Feld "${pflicht}" fehlt`);
    }
    // Mindestens eine Bezugsquelle (Verlag oder Amazon), außer bei Platzhaltern
    if (!b.platzhalter && !b.verlagUrl && !b.amazonUrl) throw new Error(`${f}: Bezugsquelle fehlt (verlagUrl oder amazonUrl)`);
    if (!/^[a-z0-9-]+$/.test(b.slug)) throw new Error(`${f}: Slug nur a-z, 0-9, Bindestrich`);
    alle.push(b);
  }
  // Veröffentlichte Bücher, das neueste zuerst. Zuerst nach liveSeit (ISO-Datum, höchstes zuerst, Fallback leer),
  // dann nach nr (höchste zuerst, Fallback 0). So steuert liveSeit die chronologische Reihenfolge, auch wenn ein Buch mit
  // niedrigerer nr später live geht; Bücher ohne liveSeit fallen auf die nr-Reihenfolge zurück.
  const sichtbar = alle.filter((b) => !b.draft || mitEntwuerfen).sort((x, y) => {
    const d = (y.liveSeit ?? '').localeCompare(x.liveSeit ?? '');
    if (d !== 0) return d;
    return (y.nr ?? 0) - (x.nr ?? 0);
  });
  const neu = sichtbar[0];
  // Jede Brücke prüfen, auch die von Entwürfen: ein Ziel außerhalb /buch/<slug>/ oder ohne Buch bricht den Bau (#505 Q2-6).
  const alleSlugs = new Set(alle.map((b) => b.slug));
  for (const b of alle) for (const br of b.bruecken ?? []) brueckenZiel(b, br, alleSlugs);
  let erzeugt = 0, uebersprungen = 0;
  const covers = {};
  // Erst Bilder aller Bücher, dann die Seiten: der Abschnitt „Weiter in anderen Büchern“ braucht die Maße fremder Cover.
  const seiten = [];
  for (const b of alle) {
    if (b.draft && !mitEntwuerfen) { uebersprungen++; continue; }
    const out = path.join(distDir, 'buch', b.slug);
    await mkdir(out, { recursive: true });
    const coverQuelle = path.join(contentDir, b.slug, b.cover || 'cover.jpg');
    const mitCover = await exists(coverQuelle);
    let cover = null;
    if (mitCover) {
      await copyFile(coverQuelle, path.join(out, 'cover.jpg'));
      await vorschaubild(b, coverQuelle, path.join(out, 'og.jpg'));
      // Kleinere Fassungen für srcset, nur unterhalb der eigenen Breite (nie vergrößern); die Datei selbst ist die größte.
      // Eine Fassung, die nicht weniger Bytes hat als die Datei selbst, entfällt (GFK: 1050 px wären 193 KB, die Datei 1062 px hat 157 KB).
      const { width: cw, height: ch } = await sharp(coverQuelle).metadata();
      const cBytes = (await stat(coverQuelle)).size;
      const fassungen = [];
      for (const w of COVER_BREITEN.filter((x) => x < cw)) {
        const f = await sharp(coverQuelle).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
        if (f.length >= cBytes) continue;
        await writeFile(path.join(out, `cover-${w}.jpg`), f);
        fassungen.push(`cover-${w}.jpg ${w}w`);
      }
      fassungen.push(`cover.jpg ${cw}w`);
      cover = { w: cw, h: ch, srcset: fassungen.join(', ') };
      // Kleine Fassung für die Übersicht (480 px breit), damit die Seite schnell lädt
      const klein = await sharp(coverQuelle).resize({ width: 480, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer({ resolveWithObject: true });
      await writeFile(path.join(out, 'cover-klein.jpg'), klein.data);
      covers[b.slug] = { w: klein.info.width, h: klein.info.height };
    }
    seiten.push({ b, out, cover, mitCover });
  }
  for (const { b, out, cover, mitCover } of seiten) {
    await writeFile(path.join(out, 'index.html'), seite(b, cover, neu, sichtbar, alleSlugs, covers), 'utf8');
    erzeugt++;
    console.log(`Buchseite: /buch/${b.slug}/${mitCover ? ' (mit Cover)' : ' (ohne Cover)'}${b.draft ? ' [ENTWURF]' : ''}`);
  }
  await buecherFuss(sichtbar);
  if (sichtbar.length) {
    const og = await uebersichtBild(sichtbar, covers, path.join(distDir, 'buch', 'og.jpg'));
    await writeFile(path.join(distDir, 'buch', 'index.html'), uebersicht(sichtbar, covers, og), 'utf8');
    console.log(`Vorschaubild /buch/: ${og ? `og.jpg (${og.alt})` : 'kein eigenes, /og/buchseite.png (unter zwei Büchern mit Cover)'}`);
    // Liste für die Kacheln der Startseite (die App lädt sie zur Laufzeit; so veraltet nichts von Hand)
    const liste = sichtbar.map((b, i) => ({ nr: b.nr ?? null, slug: b.slug, titel: b.kachelTitel || b.titel, text: kachelBeschreibung(b), symbol: b.symbol || '📚', neu: i === 0 }));
    await writeFile(path.join(distDir, 'buecher.json'), JSON.stringify({ buecher: liste }), 'utf8');
    console.log(`Übersicht: /buch/ und buecher.json (${liste.length} Bücher, neuestes: ${neu.slug})`);
  }
  console.log(`Buchseiten: ${erzeugt} erzeugt, ${uebersprungen} Entwürfe übersprungen`);
}

main().catch((e) => { console.error(e); process.exit(1); });
