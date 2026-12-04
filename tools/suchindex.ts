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
//      direkt hinter der gesetzten Formel steht: „P(θ∣D)P(\theta \mid D)“,
//   5. der Ladehinweis über jeder App (<div class="ws-loading">: „Die App wird geladen. …“).
// Das Skript liest dazu die gebauten HTML-Seiten, sucht die Stellen dort (in Reihenfolge der
// Seite) und entfernt genau diesen Text aus den Einträgen der Seite. Einträge, die danach nur
// noch aus der Überschrift bestehen, fallen weg. Mehrfache Leerzeilen werden zusammengefasst.
// Die gesetzte Formel selbst steht im Index flachgelegt („SE=sn“ für s durch Wurzel aus n). Sie
// wird durch eine lesbare Zeile ersetzt (formelLesbar): Bruch mit „ / “, Wurzel „√(…)“, Hochzahl
// „²“ oder „^“, Tiefstellung „₁“ oder „_“, Rechenzeichen mit Leerzeichen, Beschriftungen über
// und unter einem Teil (\overset, \underset) und \phantom fallen weg: „SE = s / √n“. Was sich so
// nicht sicher darstellen lässt, steht als „(Formel)“ im Index.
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
type Art = "code" | "nav" | "label" | "tex" | "lade";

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

// ---------- Formeln lesbar (MathML, wie Pandoc es schreibt) ----------
type Knoten = { tag: string; attr: string; kinder: (Knoten | string)[] };
class KeineFormel extends Error {}

function mathBaum(html: string): Knoten {
  const wurzel: Knoten = { tag: "#", attr: "", kinder: [] };
  const stapel = [wurzel];
  const re = /<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w:-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[0].startsWith("<!--")) continue;
    const oben = stapel[stapel.length - 1];
    if (m[5] !== undefined) { oben.kinder.push(dekodieren(m[5])); continue; }
    if (m[1]) {
      while (stapel.length > 1 && stapel.pop()!.tag !== m[2]) { /* bis zum passenden Anfang */ }
      continue;
    }
    const k: Knoten = { tag: m[2], attr: m[3], kinder: [] };
    oben.kinder.push(k);
    if (!m[4]) stapel.push(k);
  }
  return wurzel;
}

function knotenText(k: Knoten | string): string {
  return typeof k === "string" ? k : k.kinder.map(knotenText).join("");
}

// Rechen- und Vergleichszeichen stehen zwischen Leerzeichen; ∣ (bedingt auf) bleibt eng: P(θ∣D)
const ZEICHEN = new Set(["=", "+", "−", "-", "⋅", "·", "×", "±", "≈", "≤", "≥", "<", ">", "≠", "/", "∝", "→", "⇒", "≡", "∼"]);
const HOCH: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const TIEF: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
const AKZENT: Record<string, string> = {
  "‾": "̄", "¯": "̄", "_": "̄", "̄": "̄", "̅": "̄",
  "~": "̃", "˜": "̃", "̃": "̃", "^": "̂", "ˆ": "̂", "̂": "̂", "˙": "̇", "̇": "̇",
};
// ein Wort, eine Zahl oder ein Zeichen mit Akzent, Hoch- oder Tiefzahl: braucht keine Klammer
const EINZELN = /^[\p{L}\p{N},.̀-ͯ¹²³⁰-₟_]+$/u;

function umschlossen(s: string): boolean {
  if (!s.startsWith("(") || !s.endsWith(")")) return false;
  let tiefe = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") tiefe++;
    else if (s[i] === ")" && --tiefe === 0 && i < s.length - 1) return false;
  }
  return tiefe === 0;
}
function klammer(s: string, noetig: boolean): string {
  return noetig && !umschlossen(s) ? `(${s})` : s;
}
const STRICH = / [=+−\-±≈≤≥<>≠∝→⇒≡∼] /; // Zeichen, die schwächer binden als Mal und Durch

function lin(k: Knoten | string): string {
  if (typeof k === "string") return "";
  const kinder = k.kinder.filter((x): x is Knoten => typeof x !== "string");
  const n = (i: number) => {
    if (!kinder[i]) throw new KeineFormel();
    return lin(kinder[i]).trim();
  };
  switch (k.tag) {
    case "#": case "math": case "semantics": case "mrow": case "mstyle": case "mpadded":
      return reihe(kinder);
    case "annotation": case "annotation-xml": case "mphantom":
      return "";
    case "mspace":
      return " ";
    case "mi": case "mn": case "mtext": case "ms": case "mo":
      return knotenText(k).replace(/\s+/g, " ");
    case "mfrac": {
      const z = n(0), ne = n(1);
      return `${klammer(z, STRICH.test(z))} / ${klammer(ne, / /.test(ne))}`;
    }
    case "msqrt": {
      const w = reihe(kinder).replace(/\s+/g, " ").trim();
      return EINZELN.test(w) ? `√${w}` : `√(${w})`;
    }
    case "msup":
      return hoch(n(0), n(1));
    case "msub":
      return tief(n(0), n(1));
    case "msubsup": {
      const s = tief(n(0), n(1));
      return hoch(/_/.test(s) ? `(${s})` : s, n(2));
    }
    case "mover": {
      const ueber = kinder[1];
      const a = ueber ? AKZENT[knotenText(ueber).trim()] : undefined;
      // Akzent (\bar, \tilde) am Zeichen, sonst ist es eine Beschriftung (\overset): weglassen
      return a && (/accent\s*=\s*"true"/.test(ueber!.attr) || ueber!.tag === "mo") ? n(0) + a : n(0);
    }
    case "munder": case "munderover":
      return n(0); // Beschriftung unter dem Teil (\underset, \underbrace): weglassen
    default:
      throw new KeineFormel(); // Tabelle, Wurzel mit Index, Umrandung …: nicht sicher lesbar
  }
}

function reihe(kinder: Knoten[]): string {
  let s = "", zuletzt: "start" | "zeichen" | "auf" | "wert" = "start";
  for (const k of kinder) {
    const t = lin(k);
    if (k.tag === "mo" && ZEICHEN.has(t.trim())) {
      // Vorzeichen (am Anfang, nach einem Zeichen oder einer Klammer) ohne Leerzeichen
      s += zuletzt === "wert" ? ` ${t.trim()} ` : t.trim();
      zuletzt = "zeichen";
    } else if (t !== "") {
      s += t;
      if (t.trim() !== "") zuletzt = k.tag === "mo" && /[(\[{]$/.test(t.trim()) ? "auf" : "wert";
    }
  }
  return s;
}

function hoch(b: string, e: string): string {
  const basis = klammer(b, / /.test(b));
  if (/^[0-9]+$/.test(e)) return basis + [...e].map((c) => HOCH[c]).join("");
  if (/^[′″‴]+$/.test(e)) return basis + e;
  return `${basis}^${EINZELN.test(e) ? e : `(${e})`}`;
}
function tief(b: string, s: string): string {
  const basis = klammer(b, / /.test(b));
  if (/^[0-9]+$/.test(s)) return basis + [...s].map((c) => TIEF[c]).join("");
  return `${basis}_${EINZELN.test(s) ? s : `(${s})`}`;
}

// Eine gesetzte Formel (<math>…</math>) als Textzeile für den Index, maskiert wie textInhalt
function formelLesbar(html: string): string {
  let t: string;
  try {
    t = lin(mathBaum(html));
  } catch (e) {
    if (e instanceof KeineFormel) return "(Formel)";
    throw e;
  }
  t = t.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim();
  if (t === "") return "(Formel)";
  return t.replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
      /<div class="ws-loading"[^>]*>[\s\S]*?<\/div>/.source,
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
    else if (s.startsWith("<div")) r = { art: "lade", suche: textInhalt(s).trim(), ersatz: "" };
    else {
      const ann = reAnn.exec(s);
      const gesetzt = textInhalt(s.replace(reAnn, ""));
      if (ann && ann[1]) r = { art: "tex", suche: gesetzt + textInhalt(ann[1]), ersatz: formelLesbar(s) };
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

  const zahl: Record<Art, number> = { code: 0, nav: 0, label: 0, tex: 0, lade: 0 };
  const fehlt: Record<Art, number> = { code: 0, nav: 0, label: 0, tex: 0, lade: 0 };
  const geaendert = new Set<Eintrag>();
  let formelErsatz = 0;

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
      const lang = s.art === "code" || s.art === "nav" || s.art === "lade" || s.suche.length >= 12;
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
      if (s.art === "tex" && s.ersatz === "(Formel)") formelErsatz++;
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
    // weiche Trennstellen (&shy;) raus, sonst findet die Suche das Wort nicht
    e.text = leerzeilenZusammenfassen(e.text).replace(/­/g, "");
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
      `Navigation ${zahl.nav}, Kastenwort ${zahl.label}, Ladehinweis ${zahl.lade}, TeX ${zahl.tex} ` +
      `(Formeln lesbar, davon als „(Formel)“ ${formelErsatz}), leere Einträge ${weg}` +
      (fehltText ? `; nicht im Index: ${fehltText}` : ""),
  );
}

try {
  await main();
} catch (err) {
  console.warn(`suchindex: search.json bleibt unverändert (${err instanceof Error ? err.message : err})`);
}
