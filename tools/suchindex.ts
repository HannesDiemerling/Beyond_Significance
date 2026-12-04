// Suchindex bereinigen (Quarto post-render, siehe _quarto.yml → project: post-render).
// In allen drei Workshops byte-gleich.
//
// Quarto schreibt in search.json den ganzen Text jedes Abschnitts. Darin landen auch Dinge,
// die man auf der Seite nicht liest und nicht suchen will:
//   1. der Python-Code der Shinylive-Apps (<pre class="shinylive-python">),
//   2. die Kapitelnavigation am Seitenende (<nav class="workshop-nav">: „Zurück … Weiter …“),
//   3. das unsichtbare Wort vor jedem Kastentitel (<span class="screen-reader-only">Hinweis</span>,
//      im Index klebt es am Titel: „HinweisBegriff: …“),
//   4. der TeX-Quelltext jeder Formel (<annotation encoding="application/x-tex">), der im Index
//      direkt hinter der gesetzten Formel steht: „P(θ∣D)P(\theta \mid D)“.
// Das Skript liest dazu die gebauten HTML-Seiten, sucht die Stellen dort (in Reihenfolge der
// Seite) und entfernt genau diesen Text aus den Einträgen der Seite. Einträge, die danach nur
// noch aus der Überschrift bestehen, fallen weg. Mehrfache Leerzeilen werden zusammengefasst.
//
// Läuft mit dem Deno, das Quarto mitbringt (auch im Deploy), ohne Importe und ohne Netz.
// Idempotent: ein zweiter Lauf findet nichts mehr und ändert nichts. Bei einem Fehler bleibt
// search.json unverändert, das Skript warnt und beendet sich ohne Fehlercode.
// Von Hand: QUARTO_PROJECT_OUTPUT_DIR=_site quarto run tools/suchindex.ts

type Eintrag = {
  objectID?: string;
  href: string;
  title?: string;
  section?: string;
  text: string;
  crumbs?: string[];
};

type Schritt = { pos: number; art: Art; suche: string; ersatz: string; vor: string; nach: string };
type Art = "code" | "nav" | "label" | "tex";

const ENTITAETEN: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", shy: "­",
  ndash: "–", mdash: "—", hellip: "…", middot: "·", thinsp: " ",
  ensp: " ", emsp: " ", zwj: "‍", zwnj: "‌", times: "×",
  minus: "−", bdquo: "„", ldquo: "“", rdquo: "”", lsquo: "‘",
  rsquo: "’", sbquo: "‚", laquo: "«", raquo: "»", deg: "°",
  plusmn: "±", le: "≤", ge: "≥", ne: "≠", asymp: "≈",
  euro: "€", copy: "©", auml: "ä", ouml: "ö", uuml: "ü",
  Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß",
};

function dekodieren(s: string): string {
  return s.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return ENTITAETEN[e] ?? m;
  });
}

// Text eines HTML-Stücks wie im Index: Kommentare und Tags weg, Entitäten aufgelöst,
// spitze Klammern bleiben maskiert (so schreibt Quarto sie in search.json).
function textInhalt(html: string): string {
  return dekodieren(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, ""))
    .replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Die Stellen einer Seite, in Reihenfolge. Jede Stelle bekommt Text aus ihrer Umgebung
// (vorher bereits bereinigt, nachher bis zur nächsten Stelle, beides nur innerhalb der Zeile),
// damit kurze Formeln wie D nicht an fremder Stelle treffen und ein zweiter Lauf nichts findet.
function schritteFuerSeite(html: string): Schritt[] {
  // Nur der Hauptinhalt wird indexiert.
  const a = html.indexOf("<main");
  const b = html.lastIndexOf("</main>");
  const main = a >= 0 && b > a ? html.slice(a, b) : html;

  const re = new RegExp(
    [
      /<pre class="shinylive-[a-z]+"[^>]*>[\s\S]*?<\/pre>/.source,
      /<nav class="workshop-nav"[^>]*>[\s\S]*?<\/nav>/.source,
      /<span class="screen-reader-only">[^<]*<\/span>/.source,
      /<math\b[^>]*>[\s\S]*?<\/math>/.source,
    ].join("|"),
    "g",
  );
  const reAnn = /<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/;

  type Roh = { art: Art; suche: string; ersatz: string; von: number; bis: number };
  const roh: Roh[] = [];
  let sauber = ""; // bereinigter Text der Seite
  let zuletzt = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(main))) {
    sauber += textInhalt(main.slice(zuletzt, m.index));
    zuletzt = m.index + m[0].length;
    const s = m[0];
    let r: Omit<Roh, "von" | "bis"> | null = null;
    if (s.startsWith("<pre")) r = { art: "code", suche: textInhalt(s), ersatz: "" };
    else if (s.startsWith("<nav")) r = { art: "nav", suche: textInhalt(s).trim(), ersatz: "" };
    else if (s.startsWith("<span")) r = { art: "label", suche: textInhalt(s), ersatz: "" };
    else {
      const ann = reAnn.exec(s);
      const gesetzt = textInhalt(s.replace(reAnn, ""));
      if (ann && ann[1]) r = { art: "tex", suche: gesetzt + textInhalt(ann[1]), ersatz: gesetzt };
      else sauber += textInhalt(s);
    }
    if (r && r.suche.trim()) {
      roh.push({ ...r, von: sauber.length, bis: sauber.length + r.ersatz.length });
      sauber += r.ersatz;
    } else if (r) sauber += textInhalt(s);
  }
  sauber += textInhalt(main.slice(zuletzt));

  const KONTEXT = 24;
  return roh.map((r, i): Schritt => {
    // Ein Zeilenumbruch gehört mit zur Umgebung (Formel allein in einer Tabellenzelle).
    let vor = sauber.slice(Math.max(0, r.von - KONTEXT), r.von);
    if (vor.includes("\n")) vor = vor.slice(vor.lastIndexOf("\n"));
    const ende = i + 1 < roh.length ? roh[i + 1].von : sauber.length;
    let nach = sauber.slice(r.bis, Math.min(ende, r.bis + KONTEXT));
    if (nach.includes("\n")) nach = nach.slice(0, nach.indexOf("\n") + 1);
    return { pos: i, art: r.art, suche: r.suche, ersatz: r.ersatz, vor, nach };
  });
}

function leerzeilenZusammenfassen(t: string): string {
  return t.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim();
}

async function main() {
  const out = (Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") ?? "_site").replace(/[\\/]+$/, "");
  const datei = `${out}/search.json`;
  let roh: string;
  try {
    roh = await Deno.readTextFile(datei);
  } catch {
    return; // keine Suche in diesem Projekt, nichts zu tun
  }

  const eintraege = JSON.parse(roh) as Eintrag[];
  if (!Array.isArray(eintraege)) throw new Error("search.json ist keine Liste");

  // Einträge je Seite in Index-Reihenfolge
  const seiten = new Map<string, Eintrag[]>();
  for (const e of eintraege) {
    if (typeof e.text !== "string" || typeof e.href !== "string") continue;
    const seite = decodeURI(e.href.split("#")[0]);
    if (!seiten.has(seite)) seiten.set(seite, []);
    seiten.get(seite)!.push(e);
  }

  const zahl: Record<Art, number> = { code: 0, nav: 0, label: 0, tex: 0 };
  const fehlt: Record<Art, number> = { code: 0, nav: 0, label: 0, tex: 0 };
  const geaendert = new Set<Eintrag>();

  for (const [seite, liste] of seiten) {
    let html: string;
    try {
      html = await Deno.readTextFile(`${out}/${seite}`);
    } catch {
      continue;
    }
    const schritte = schritteFuerSeite(html);
    // Zeiger: Eintrag und Stelle darin. Die Stellen kommen in Seitenreihenfolge, gesucht
    // wird immer ab der letzten Fundstelle, damit kurze Formeln nicht woanders treffen.
    let ei = 0, pos = 0;
    const gefunden: Schritt[] = [];
    for (const s of schritte) {
      // Erst mit Umgebung auf beiden Seiten, dann mit einer. Ohne Umgebung nur App-Code und
      // Navigation: die sind lang und nach dem Bereinigen sicher nicht mehr im Text.
      // Kurze Stellen brauchen mindestens zwei Zeichen Umgebung.
      const lang = s.art === "code" || s.art === "nav" || s.suche.length >= 12;
      const muster: [string, number][] = [];
      for (const [v, n] of [[s.vor, s.nach], ["", s.nach], [s.vor, ""], ["", ""]]) {
        if (lang || v.length + n.length >= 2) muster.push([v + s.suche + n, v.length]);
      }
      let treffer = -1, tei = ei;
      suche: for (const [mu, versatz] of muster) {
        for (tei = ei; tei < liste.length; tei++) {
          const i = liste[tei].text.indexOf(mu, tei === ei ? Math.max(0, pos - versatz) : 0);
          if (i >= 0) { treffer = i + versatz; break suche; }
        }
      }
      if (treffer < 0) { fehlt[s.art]++; continue; }
      const e = liste[tei];
      e.text = e.text.slice(0, treffer) + s.ersatz + e.text.slice(treffer + s.suche.length);
      geaendert.add(e);
      zahl[s.art]++;
      gefunden.push(s);
      ei = tei;
      pos = treffer + s.ersatz.length;
    }
    // Ein erneuter Lauf findet nichts mehr; nur Seiten mit Treffern zählen als „nicht gefunden“.
    if (gefunden.length === 0) for (const s of schritte) fehlt[s.art]--;
  }

  let weg = 0;
  const neu: Eintrag[] = [];
  for (const e of eintraege) {
    if (typeof e.text !== "string") { neu.push(e); continue; }
    const vorher = e.text;
    e.text = leerzeilenZusammenfassen(e.text);
    if (e.text !== vorher) geaendert.add(e);
    const nurTitel = e.text === "" || e.text === (e.section ?? "").trim();
    if (geaendert.has(e) && nurTitel && e.href.includes("#")) { weg++; continue; }
    neu.push(e);
  }

  if (geaendert.size === 0 && weg === 0) {
    console.log("suchindex: nichts zu bereinigen");
    return;
  }

  const text = JSON.stringify(neu, null, 2);
  JSON.parse(text); // Selbstprüfung vor dem Schreiben
  const tmp = `${datei}.tmp`;
  await Deno.writeTextFile(tmp, text);
  await Deno.rename(tmp, datei);

  const fehltText = (Object.keys(fehlt) as Art[])
    .filter((k) => fehlt[k] > 0).map((k) => `${k} ${fehlt[k]}`).join(", ");
  console.log(
    `suchindex: ${roh.length} -> ${text.length} Zeichen; entfernt: App-Code ${zahl.code}, ` +
      `Navigation ${zahl.nav}, Kastenwort ${zahl.label}, TeX ${zahl.tex}, leere Einträge ${weg}` +
      (fehltText ? `; nicht im Index: ${fehltText}` : ""),
  );
}

try {
  await main();
} catch (err) {
  console.warn(`suchindex: search.json bleibt unverändert (${err instanceof Error ? err.message : err})`);
}
