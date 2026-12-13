#!/usr/bin/env node
// ===========================================================================
// #715 (spoonup) -- Buchseiten fuehren in das App-Thema ("In der App weiterlernen").
// Kein Browser, kein Netz. Liest das GEBAUTE HTML und die Buchdateien.
//
//   npm run build                          (ruft diese Pruefung am Ende auf)
//   node tests/app-thema-715.mjs           (dist/ dieses Repos)
//   node tests/app-thema-715.mjs <dist>    (anderer Bau, z. B. Gegenprobe)
//
// Eine Themen-ID in einem String prueft kein Uebersetzer. Steht sie falsch,
// landet der Besucher nach der Anmeldung auf "gibt es hier nicht". Darum:
//
// L  Die sieben Buecher von #715 tragen in content/buecher/<slug>.json ein Feld
//    appThema { id, sqlDatei }. Fehlt eines, ist das ROT.
//    Richter (E-770, Heiko): das Thema besteht live schon, die SQL-Datei macht
//    seine 36 Karten oeffentlich -- darum eigene Liste BESTEHT, siehe S.
// H  Je Buch: im gebauten dist/buch/<slug>/index.html genau ein
//    <a ... data-app-thema href="https://app.plinyoo.com/login?redirect=%2Frestaurant%2F<id>%2Flearn">.
//    Fehlt dist/, ist das ROT.
// S  Je Buch mit appThema: genau eine Zeile `c_thema constant uuid := '<id>'`
//    in der genannten SQL-Datei im SpoonUp-Repo, und dieselbe id. Die Buecher in
//    NEU legen das Thema an (`INSERT INTO public.restaurants (id, ...) VALUES
//    (c_thema, ...`); die in BESTEHT duerfen es NICHT anlegen (kein INSERT in
//    public.restaurants), sonst stuende ein zweites Thema neben dem echten.
//    Gelesen wird mit `git show <ref>:<datei>`, nicht aus der Arbeitskopie
//    (deren Zweig wechselt). Vorgabe: Repo ../SpoonUp neben diesem Repo,
//    Ref origin/main; umstellbar ueber --spoonup/--ref oder SPOONUP_REPO/SPOONUP_REF.
//    Solange die SQL-Datei nicht auf main ist, ist S damit ROT -- gewollt:
//    der Link soll nicht live gehen, bevor das Thema existiert.
//    Gibt es das SpoonUp-Repo gar nicht (GitHub-Rechner dieses Repos hat es
//    nie), meldet S "NICHT MESSBAR" und zaehlt nicht als gruen.
//
// Exit 0 gruen (S darf nicht messbar sein), 1 rot.
// ===========================================================================

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HIER = dirname(fileURLToPath(import.meta.url));
const WURZEL = join(HIER, '..');
// Aufruf: [<dist>] [--spoonup <repo>] [--ref <ref>]; Schalter vor Umgebung vor Vorgabe.
const argv = process.argv.slice(2);
const schalter = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : undefined; };
const SPOONUP_ARG = schalter('--spoonup');
const REF_ARG = schalter('--ref');
const DIST = resolve(argv[0] || join(WURZEL, 'dist'));
const INHALT = join(WURZEL, 'content', 'buecher');
// Festes Nachbarverzeichnis: liegt nur auf Heikos Mac. GitHub hat es nie -> S meldet "nicht messbar".
const SPOONUP = resolve(SPOONUP_ARG || process.env.SPOONUP_REPO || join(WURZEL, '..', 'SpoonUp'));
const REF = REF_ARG || process.env.SPOONUP_REF || 'origin/main';

const NEU = [
  'brown-das-merk-ich-mir',
  'ismail-exponential-organizations',
  'harnish-scaling-up',
  'kostolany-kunst-ueber-geld-nachzudenken',
  'isaacson-elon-musk',
  'zitelmann-zero-sum-mindset',
];
const BESTEHT = ['richter-dreihundert-maenner'];
const MIT_THEMA = [...NEU, ...BESTEHT];
const OHNE_THEMA = [];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const ziel = (id) => `https://app.plinyoo.com/login?redirect=%2Frestaurant%2F${id}%2Flearn`;

console.log(`Bau: ${DIST}`);
console.log(`SpoonUp: ${SPOONUP} @ ${REF}`);
let rot = 0;
let unmessbar = 0;
const melde = (stufe, was) => {
  console.log(`${stufe.padEnd(14)} ${was}`);
  if (stufe === 'ROT') rot++;
  if (stufe === 'NICHT MESSBAR') unmessbar++;
};

const buch = (slug) => JSON.parse(readFileSync(join(INHALT, `${slug}.json`), 'utf8'));

// L / R
for (const slug of MIT_THEMA) {
  const a = buch(slug).appThema;
  if (!a || !UUID.test(String(a.id)) || !a.sqlDatei) melde('ROT', `L ${slug}: appThema { id, sqlDatei } fehlt oder id ist keine uuid`);
  else melde('gruen', `L ${slug}: appThema ${a.id}`);
}
for (const slug of OHNE_THEMA) {
  if (buch(slug).appThema) melde('ROT', `R ${slug}: traegt appThema, soll keinen Link haben`);
  else melde('gruen', `R ${slug}: kein appThema`);
}

// H
for (const slug of [...MIT_THEMA, ...OHNE_THEMA]) {
  const datei = join(DIST, 'buch', slug, 'index.html');
  if (!existsSync(datei)) { melde('ROT', `H ${slug}: ${datei} fehlt (kein Bau)`); continue; }
  const html = readFileSync(datei, 'utf8');
  const links = html.match(/<a [^>]*data-app-thema[^>]*>/g) || [];
  const a = buch(slug).appThema;
  if (OHNE_THEMA.includes(slug)) {
    if (links.length) melde('ROT', `H ${slug}: ${links.length} Link(s) ins App-Thema, erwartet 0`);
    else melde('gruen', `H ${slug}: kein Link ins App-Thema`);
    continue;
  }
  if (!a) { melde('ROT', `H ${slug}: ${links.length} Link(s) ins App-Thema, ohne appThema nicht pruefbar`); continue; }
  const erwartet = `href="${ziel(a.id)}"`;
  if (links.length !== 1) melde('ROT', `H ${slug}: ${links.length} Links mit data-app-thema, erwartet 1`);
  else if (!links[0].includes(erwartet)) melde('ROT', `H ${slug}: ${links[0]} -- erwartet ${erwartet}`);
  else melde('gruen', `H ${slug}: ${links[0]}`);
  // Z: Satz vor der Schaltfläche (Sprecher 12.12.2026) zeigt ohne Konto den Weg zur Anfrage, Ziel mit Buch-Herkunft.
  const satz = html.match(/<p class="app-weiter-satz">([\s\S]*?)<\/p>/);
  const zugang = `href="/zugang/?buch=${encodeURIComponent(slug)}"`;
  if (!satz) melde('ROT', `Z ${slug}: Satz vor der Schaltfläche fehlt`);
  else if (!/<a [^>]*data-zugang[^>]*>Ich will dabei sein<\/a>/.test(satz[1]) || !satz[1].includes(zugang)) melde('ROT', `Z ${slug}: Link "Ich will dabei sein" mit ${zugang} fehlt im Satz`);
  else melde('gruen', `Z ${slug}: Satz mit ${zugang}`);
}

// S
const gitDa = existsSync(join(SPOONUP, '.git'));
for (const slug of MIT_THEMA) {
  const a = buch(slug).appThema;
  if (!a) continue;
  if (!gitDa) { melde('NICHT MESSBAR', `S ${slug}: kein SpoonUp-Repo unter ${SPOONUP}`); continue; }
  let sql;
  try {
    sql = execFileSync('git', ['-C', SPOONUP, 'show', `${REF}:${a.sqlDatei}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch {
    melde('ROT', `S ${slug}: ${a.sqlDatei} gibt es auf ${REF} nicht`);
    continue;
  }
  const konst = [...sql.matchAll(/c_thema\s+constant\s+uuid\s*:=\s*'([0-9a-f-]{36})'/gi)].map((m) => m[1]);
  const legtAn = /INSERT\s+INTO\s+public\.restaurants\s*\(\s*id\b[^)]*\)\s*VALUES\s*\(\s*c_thema\b/i.test(sql);
  const irgendeinInsert = /INSERT\s+INTO\s+public\.restaurants\b/i.test(sql);
  const besteht = BESTEHT.includes(slug);
  if (konst.length !== 1) melde('ROT', `S ${slug}: ${konst.length} Zeilen "c_thema constant uuid := ..." in ${a.sqlDatei}, erwartet 1`);
  else if (konst[0] !== a.id) melde('ROT', `S ${slug}: SQL nennt ${konst[0]}, Buchseite zeigt auf ${a.id}`);
  else if (besteht && irgendeinInsert) melde('ROT', `S ${slug}: ${a.sqlDatei} legt ein Thema in public.restaurants an, ${a.id} besteht schon`);
  else if (besteht) melde('gruen', `S ${slug}: ${a.sqlDatei} zielt auf das bestehende ${a.id}`);
  else if (!legtAn) melde('ROT', `S ${slug}: ${a.sqlDatei} legt c_thema nicht in public.restaurants an`);
  else melde('gruen', `S ${slug}: ${a.sqlDatei} legt ${a.id} an`);
}

console.log(rot ? `ROT: ${rot} Befund(e)` : unmessbar ? `GRUEN, ${unmessbar} nicht messbar (S)` : 'GRUEN');
process.exit(rot ? 1 : 0);
