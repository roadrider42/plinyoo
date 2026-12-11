#!/usr/bin/env node
// ===========================================================================
// Karten-Block auf der Startseite ("Spiel die Karten durch") hat einen Ausweg.
//
//   node tests/karten-block-schliessen-ausstieg.mjs                 liest dist/ (nach npm run build)
//   node tests/karten-block-schliessen-ausstieg.mjs --dist <ordner>
//   PLAYWRIGHT_MODUL=<pfad zu playwright> node ...  (Vorgabe wie tests/menue-schliessen-615.mjs)
//
// Befund (Entscheidungsnotiz 30, 11.12.2026, Variante B): Die aufklappbare Kartenliste
// unter dem Wissensgraphen hatte keine Schließen-Funktion. Wer sie öffnete, hatte auf dem
// Handy rund 3,5 Bildschirme Liste und danach noch 13.000 px Seite vor sich, keinen Weg zurück.
//
// Gemessen auf "/" bei Handy (390 x 844, DPR 2) und Desktop (1280 x 800), de-DE.
// Verhalten laut Notiz: Kopfleiste im Block (sticky) mit "Karten schließen", Abschlusszeile
// "Fertig. Zurück zum Wissensgraphen", Escape, Fokus und Sicht zurück auf die Auslöser-
// Schaltfläche, Weg und Antworten bleiben erhalten.
//
// K1  Geschlossen: Auslöser mit aria-expanded=false und aria-controls, keine Kopfleiste.
// K2  Öffnen per Auslöser: Kopfleiste da, "Karten schließen" misst mind. 44 x 44, Fokus auf der
//     Überschrift der Liste, Wissensgraph springt nicht (obere Kante gleich), kein Seitwärts-Überlauf.
// K3  Nach 1500 px Scrollen haftet die Kopfleiste oben und ihre Schaltfläche liegt oben (elementFromPoint).
// K4  Pfad Auslöser -> 2 weitere Karten öffnen -> eine Frage beantworten -> ganz nach unten ->
//     "Fertig" (kein toter Endpunkt: die Abschlusszeile ist erreichbar und klickbar).
// K5  Nach "Fertig": Liste weg, Auslöser sichtbar im Fenster, Fokus auf dem Auslöser,
//     Wissensgraph an derselben Stelle (obere Kante gleich).
// K6  Wieder öffnen: die beantwortete Frage ist noch beantwortet (Fortschritt bleibt erhalten).
// K7  Escape aus der Liste (Fokus auf einer Karten-Schaltfläche, tief gescrollt) schließt, Fokus auf dem Auslöser.
// K8  Kopfleiste "Karten schließen" aus tiefer Scrollposition schließt, Auslöser sichtbar im Fenster.
// K9  Tab: keine Fokusfalle. Tab und Umschalt+Tab verlassen die Kopfleiste, Fokus bleibt nie hängen.
// K10 Stern antippen öffnet die Liste (bei vorhandenem Weg), Schließen lässt sie zu (Weg bleibt, Liste bleibt zu).
//
// Exit 0 grün, 1 rot, 2 nicht messbar.
// ===========================================================================
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distArg = process.argv.indexOf('--dist');
const DIST = distArg > 0 ? resolve(process.argv[distArg + 1] ?? '') : join(WURZEL, 'dist');
const nichtMessbar = (warum) => { console.log(`NICHT MESSBAR: ${warum}`); process.exit(2); };
if (!existsSync(join(DIST, 'index.html'))) { console.log(`ROT: ${DIST}/index.html fehlt -- erst npm run build`); process.exit(1); }

const kandidaten = [
  process.env.PLAYWRIGHT_MODUL,
  join(WURZEL, '../SpoonUp/apps/web/node_modules/playwright'),
  existsSync(join(WURZEL, 'node_modules')) ? join(realpathSync(join(WURZEL, 'node_modules')), '../../SpoonUp/apps/web/node_modules/playwright') : null,
].filter(Boolean).map((k) => resolve(k));
const PW = kandidaten.find((k) => existsSync(k)) ?? kandidaten[0];
let chromium;
try { ({ chromium } = createRequire(join(WURZEL, 'package.json'))(PW)); } catch (e) { nichtMessbar(`playwright nicht ladbar (${PW}): ${e.message.split('\n')[0]}`); }

// --- Server wie tests/menue-schliessen-615.mjs ---------------------------------------------
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain' };
const istDatei = (p) => { try { return statSync(p).isFile(); } catch { return false; } };
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const pfad = decodeURIComponent(u.pathname);
  const ziel = join(DIST, pfad);
  if (!ziel.startsWith(DIST)) { res.writeHead(400); return res.end(); }
  const senden = (datei, status = 200) => { res.writeHead(status, { 'content-type': TYP[extname(datei)] ?? 'application/octet-stream' }); res.end(readFileSync(datei)); };
  if (pfad.endsWith('/') && istDatei(join(ziel, 'index.html'))) return senden(join(ziel, 'index.html'));
  if (istDatei(ziel)) return senden(ziel);
  return senden(join(DIST, '404.html'), 404);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASIS = `http://127.0.0.1:${server.address().port}`;
console.log(`dist: ${DIST}, Server ${BASIS}, playwright ${PW}`);

const MIN = 44;
const AUSLOESER = '#wissensgraph button[aria-controls][aria-expanded="false"]';
const BAR = '#wissensgraph [role="group"][aria-label="Steuerung der Kartenliste"]';

// Im Seitenkontext: erstes SICHTBARES Element zu einem Selektor (alle Themen hängen gleichzeitig im DOM).
const sicht = `(sel) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0) || null`;
const lage = (arg) => {
  const sichtbar = (sel) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0) || null;
  const imFenster = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
  const aus = sichtbar(arg.AUSLOESER);
  const bar = sichtbar(arg.BAR);
  const zu = bar ? bar.querySelector('button') : null;
  const zr = zu ? zu.getBoundingClientRect() : null;
  const mitte = zr ? document.elementFromPoint(zr.left + zr.width / 2, zr.top + zr.height / 2) : null;
  const liste = bar ? bar.closest('section') : null;
  const wu = sichtbar('#wissensgraph .wu');
  const fertig = [...document.querySelectorAll('#wissensgraph button')].find((b) => b.getClientRects().length > 0 && /^Fertig\./.test(b.textContent.trim()));
  const ak = document.activeElement;
  return {
    ausloeser: !!aus,
    ausloeserExp: aus ? aus.getAttribute('aria-expanded') : null,
    ausloeserCtl: aus ? !!aus.getAttribute('aria-controls') : null,
    ausloeserImFenster: imFenster(aus),
    fokusAufAusloeser: !!aus && ak === aus,
    bar: !!bar,
    zuW: zr ? zr.width : 0, zuH: zr ? zr.height : 0,
    zuText: zu ? zu.textContent.trim() : null,
    barTop: bar ? bar.getBoundingClientRect().top : null,
    barOben: !!mitte && !!zu && (mitte === zu || zu.contains(mitte)),
    liste: !!liste,
    fokusAufUeberschrift: !!ak && ak.tagName === 'H3' && !!liste && liste.contains(ak),
    fokusInListe: !!ak && !!liste && liste.contains(ak),
    fertig: !!fertig,
    graphOben: wu ? Math.round(scrollY + wu.getBoundingClientRect().top) : null,
    ueberlauf: document.documentElement.scrollWidth > innerWidth + 1,
    beantwortet: [...(liste ? liste.querySelectorAll('article [role="group"] button:disabled') : [])].length,
    zaehler: bar ? bar.querySelector('span:not([aria-hidden])')?.textContent.trim() : null,
    weg: (sichtbar('#wissensgraph .wu-weg') || { textContent: '' }).textContent.trim().slice(0, 60),
  };
};

async function lauf(name, viewport, mobil) {
  const browser = await chromium.launch({ args: ['--single-process'] });
  const rot = [];
  const r = (s) => rot.push(s);
  try {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobil ? 2 : 1, locale: 'de-DE' });
    await ctx.route(/^(?!http:\/\/127\.0\.0\.1:)/, (x) => x.abort());
    const page = await ctx.newPage();
    await page.goto(BASIS + '/', { waitUntil: 'load' });
    await page.waitForSelector(AUSLOESER, { state: 'attached', timeout: 8000 });
    await page.waitForTimeout(1000);
    const jetzt = () => page.evaluate(lage, { AUSLOESER, BAR });
    const auslöser = () => page.locator(AUSLOESER + ':visible').first();
    const scrollZu = async (sel) => { await page.locator(sel + ':visible').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(150); };

    // K1
    await scrollZu(AUSLOESER);
    let z = await jetzt();
    const graphOben0 = z.graphOben;
    if (!z.ausloeser) r('K1 kein Auslöser sichtbar');
    if (z.ausloeserExp !== 'false') r(`K1 aria-expanded=${z.ausloeserExp}`);
    if (!z.ausloeserCtl) r('K1 Auslöser ohne aria-controls');
    if (z.bar) r('K1 Kopfleiste schon vorhanden, obwohl die Liste zu ist');

    // K2
    await auslöser().click();
    await page.waitForTimeout(300);
    z = await jetzt();
    if (!z.bar) r('K2 nach dem Öffnen keine Kopfleiste');
    if (z.zuW < MIN || z.zuH < MIN) r(`K2 "${z.zuText}" misst ${Math.round(z.zuW)} x ${Math.round(z.zuH)}, erwartet mind. ${MIN} x ${MIN}`);
    if (!z.fokusAufUeberschrift) r('K2 Fokus liegt nach dem Öffnen nicht auf der Überschrift der Liste');
    if (z.graphOben !== graphOben0) r(`K2 Wissensgraph sprang von ${graphOben0} auf ${z.graphOben}`);
    if (z.ueberlauf) r('K2 seitlicher Überlauf nach dem Öffnen');

    // K3
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(300);
    z = await jetzt();
    if (!z.bar) r('K3 Kopfleiste nach Scrollen weg');
    else {
      if (z.barTop < -1 || z.barTop > 4) r(`K3 Kopfleiste haftet nicht oben (top=${Math.round(z.barTop)})`);
      if (!z.barOben) r('K3 Schaltfläche in der Kopfleiste ist verdeckt');
    }

    // K4: zwei weitere Karten öffnen, eine Frage beantworten, ganz nach unten, "Fertig"
    const kopf = page.locator('#wissensgraph section article > button[aria-expanded]:visible');
    const nKoepfe = await kopf.count();
    if (nKoepfe < 3) r(`K4 nur ${nKoepfe} Karten in der Liste`);
    else {
      for (const i of [1, 2]) {
        const k = kopf.nth(i);
        if ((await k.getAttribute('aria-expanded')) !== 'true') { await k.scrollIntoViewIfNeeded(); await k.click(); }
      }
      const antwort = page.locator('#wissensgraph section article [role="group"] button:not([disabled]):visible').first();
      await antwort.scrollIntoViewIfNeeded();
      await antwort.click();
      await page.waitForTimeout(200);
    }
    z = await jetzt();
    if (z.beantwortet < 1) r('K4 Antwort wurde nicht gezählt (Test-Voraussetzung)');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const fertigKnopf = page.locator('#wissensgraph button:visible', { hasText: /^Fertig\./ }).first();
    await fertigKnopf.scrollIntoViewIfNeeded();
    z = await jetzt();
    if (!z.fertig) r('K4 keine Abschlusszeile "Fertig. Zurück zum Wissensgraphen" unter der letzten Karte');
    else {
      const b = await fertigKnopf.boundingBox();
      if (b.height < MIN) r(`K4 Abschlusszeile misst nur ${Math.round(b.height)} px Höhe`);
      await fertigKnopf.click();
      await page.waitForTimeout(400);
    }

    // K5
    z = await jetzt();
    if (z.liste) r('K5 Liste nach "Fertig" noch offen');
    if (!z.ausloeser) r('K5 Auslöser nach "Fertig" nicht sichtbar');
    else {
      if (!z.ausloeserImFenster) r('K5 Auslöser liegt nach "Fertig" außerhalb des Fensters (Nutzer steht nicht am Übersichtsbereich)');
      if (!z.fokusAufAusloeser) r('K5 Fokus nach "Fertig" nicht auf dem Auslöser');
    }
    if (z.graphOben !== graphOben0) r(`K5 Wissensgraph sprang von ${graphOben0} auf ${z.graphOben}`);
    const hoehe = await page.evaluate(() => document.documentElement.scrollHeight);
    if (hoehe > 14000) r(`K5 Seite nach dem Schließen noch ${hoehe} px hoch`);

    // K6
    await auslöser().click();
    await page.waitForTimeout(300);
    z = await jetzt();
    if (z.beantwortet < 1) r('K6 beantwortete Frage nach erneutem Öffnen verloren (Fortschritt sollte bleiben)');

    // K7: Escape mit Fokus in der Liste, tief gescrollt
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(200);
    await page.locator('#wissensgraph section article > button[aria-expanded]:visible').nth(3).focus();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    z = await jetzt();
    if (z.liste) r('K7 Escape schloss die Liste nicht');
    if (!z.ausloeserImFenster) r('K7 Auslöser nach Escape nicht im Fenster');
    if (!z.fokusAufAusloeser) r('K7 Fokus nach Escape nicht auf dem Auslöser');

    // K8: Kopfleiste aus tiefer Position
    await auslöser().click();
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 1800);
    await page.waitForTimeout(300);
    await page.locator(BAR + ' button:visible').first().click();
    await page.waitForTimeout(400);
    z = await jetzt();
    if (z.liste) r('K8 Kopfleiste schloss die Liste nicht');
    if (!z.ausloeserImFenster) r('K8 Auslöser nach dem Schließen nicht im Fenster');

    // K9: Tab ohne Falle
    await auslöser().click();
    await page.waitForTimeout(300);
    await page.locator(BAR + ' button:visible').first().focus();
    const wege = [];
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); wege.push(await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}:${(a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 25)}` : 'null'; })); }
    if (new Set(wege).size < 3) r(`K9 Tab wandert nicht weiter: ${JSON.stringify(wege)}`);
    await page.locator(BAR + ' button:visible').first().focus();
    await page.keyboard.press('Shift+Tab');
    z = await jetzt();
    if (z.fokusInListe) r('K9 Umschalt+Tab bleibt in der Liste hängen (Fokusfalle)');

    // K10: Stern antippen (Liste zu, Weg vorhanden), schließen, bleibt zu
    await page.locator(BAR + ' button:visible').first().click();
    await page.waitForTimeout(300);
    z = await jetzt();
    if (z.liste) r('K10 Voraussetzung: Liste ist nicht zu');
    const stern = page.locator('#wissensgraph g.wu-n circle.k:visible').first();
    await stern.scrollIntoViewIfNeeded();
    await stern.click({ force: true });
    await page.waitForTimeout(400);
    z = await jetzt();
    if (!z.liste) r('K10 Stern-Tipp öffnet die Liste nicht');
    if (!/Dein Weg/.test(z.weg)) r(`K10 kein Weg nach Stern-Tipp (${z.weg})`);
    await page.locator(BAR + ' button:visible').first().click();
    await page.waitForTimeout(400);
    z = await jetzt();
    if (z.liste) r('K10 Liste bleibt trotz vorhandenem Weg offen');
    if (!/Dein Weg/.test(z.weg)) r('K10 Weg ging beim Schließen verloren');
  } catch (e) {
    r(`Abbruch: ${e.message.split('\n')[0]}`);
  } finally {
    await browser.close();
  }
  console.log(`${rot.length ? 'ROT  ' : 'GRUEN'} ${name}${rot.length ? ' -- ' + rot.join('; ') : ''}`);
  return rot.length === 0;
}

const ergebnisse = [];
ergebnisse.push(await lauf('Handy 390 x 844', { width: 390, height: 844 }, true));
ergebnisse.push(await lauf('Desktop 1280 x 800', { width: 1280, height: 800 }, false));
server.close();
const rotZahl = ergebnisse.filter((x) => !x).length;
if (rotZahl) { console.log(`ROT: ${rotZahl} von ${ergebnisse.length} Größen`); process.exitCode = 1; }
else console.log(`GRUEN K1-K10: ${ergebnisse.length} Größen, Kopfleiste haftet, "Fertig" und Escape schließen, Fokus und Sicht zurück auf den Auslöser, Fortschritt bleibt`);
