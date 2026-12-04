/* Beyond p-values · Glossar-Tooltips
   Eine Datei für den Hub und die drei Workshops (dort byte-gleich unter
   assets/glossar.js, geschrieben von tools/glossar_export.py).

   Daten: Die Begriffe stehen in mkdocs.yml unter extra.glossary.
   - Im Hub schreibt overrides/main.html sie als JSON in jede Seite
     (<script id="bp-glossary-data">). Der Link im Tooltip führt auf die
     Glossar-Seite des Hubs, im selben Tab.
   - In den Workshops liegt dieselbe Liste als assets/glossar.json neben
     dieser Datei (gleiche Adresse, kein fremder Server). Der Link im Tooltip
     führt auf das Glossar des Hubs und öffnet einen neuen Tab.

   Regel für Lesende: Jeder Glossarbegriff wird in jedem Abschnitt (von einer
   h2-Überschrift bis zur nächsten, auf Seiten ohne h2 auf der ganzen Seite)
   beim ersten Vorkommen im Fließtext markiert, in jeder Wortform. Weitere
   Vorkommen im selben Abschnitt bleiben unmarkiert. Steht der Begriff im
   Abschnitt zuerst in einem zugeklappten Kasten, zählt das erste sichtbare
   Vorkommen; gibt es keines, wird das im Kasten markiert.

   Wortformen: Gepflegte Formen (term, forms, auch) haben Vorrang. Dazu
   erkennt der Abgleich selbst die deutschen Endungen -e, -en, -n, -s, -es,
   -er, -ern, -em (bei Abkürzungen nur -s), den großen Anfangsbuchstaben am
   Satzanfang, ’ statt ', geschützte Leerzeichen und weiche Trennstellen im
   Wort. Es zählen nur ganze Wörter: „Prior“ trifft nicht in „Priorität“.
   Längere Begriffe gehen vor kürzeren. In einem Bindestrich-Kompositum
   („Posterior-Verteilung“) bekommt nur der vordere Begriff einen Tooltip;
   soll das ganze Wort markiert werden, steht es als Form in mkdocs.yml.
   Ein Vorsatz aus Zahl und Prozent („95-%-Konfidenzintervall“) wird mit
   markiert. */
(function () {
  "use strict";

  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";

  // Zeichen, die zu einem Wort gehören. ­ (weiches Trennzeichen) zählt
  // mit: kein Treffer auf „Stichproben“ in „Stichproben&shy;qualität“.
  var WORT = "A-Za-z0-9_À-ɏ­̀-ͯ";
  var WORT_RE = new RegExp("[" + WORT + "]");
  var ENDUNGEN = ["ern", "en", "er", "es", "em", "e", "n", "s"];
  // „95-%-“, „89,5-%-“, „90 %-“ direkt vor einem Begriff
  var PROZENT_VOR = /\d+(?:[.,]\d+)?[-‑   ]?%[-‑]$/;

  // ============================================================
  // Ausnahmen: hier wird nie markiert
  // ============================================================
  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1, VAR: 1, TEXTAREA: 1,
    INPUT: 1, SELECT: 1, OPTION: 1, ABBR: 1, BUTTON: 1, IFRAME: 1, SVG: 1, svg: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1
  };
  var SKIP = [
    // beide Sites. Links: In einem Link (Textlink oder klickbare Karte) wird nie
    // markiert, ein Antippen dort folgt dem Link statt den Tooltip zu öffnen.
    // Für die Regel „erstes Vorkommen je Abschnitt“ zählt dann das nächste
    // Vorkommen außerhalb eines Links.
    "h1, h2, h3, h4, h5, h6", "code, pre, kbd, samp, abbr", "math, svg",
    "button, [role=\"button\"]", "summary", "th", "nav", "header", "footer",
    "a[href]", ".bp-no-tip", ".ws-zufall", ".ws-stell",
    // Hub: Kopf, Reiter, Navigation, Fußzeile, Suche
    ".md-header", ".md-tabs", ".md-footer", ".md-nav", ".md-search", ".md-sidebar",
    // Hub: Karten-Titel, Schilder, Zahlen, Knöpfe
    ".bp-card__title", ".bp-card__tag", ".bp-card__num", ".bp-card__meta",
    ".bp-pillar__num", ".bp-stat__num", ".bp-section-head__eyebrow", ".bp-hero__eyebrow",
    ".bp-pill", ".bp-question__icon", ".bp-question__chev",
    ".bp-question__text strong", ".bp-qlink__tag", ".bp-qlink__title", ".bp-qlink__meta",
    ".md-button", ".admonition-title", ".tabbed-labels",
    ".bp-person .role", ".bp-formula",
    ".bp-workshop__num", ".bp-workshop__eyebrow", ".bp-workshop__subtitle",
    ".bp-mode__head", ".bp-timeline__date", ".bp-btn",
    ".bp-glossary",                    // die Glossar-Seite erklärt die Begriffe selbst
    // Workshops: Kopf- und Fußzeile, Kapitelliste, Inhaltsverzeichnis, Titelblock
    "#quarto-header", ".nav-footer", "#quarto-sidebar", "#quarto-margin-sidebar", "#TOC",
    "#title-block-header", ".quarto-secondary-nav",
    // Workshops: Kästen-Titel, Begriff-Kästen, Pillen, Knöpfe
    ".callout-header", ".callout-title-container", ".bp-begriff-kasten",
    ".ws-pill", ".ws-meta", ".ws-eyebrow", ".ws-btn", ".ws-sprung", ".workshop-nav",
    // Workshops: Schritt-Leiste und die Liste, aus der sie gebaut wird, Apps
    ".ws-schritte", "#deine-aufgabe ol", ".ws-loading", ".ws-appbox",
    ".shinylive-wrapper", ".shinylive-python", ".cell-output", ".sourceCode"
  ].join(", ");

  // Zugeklappt, bis jemand klickt: das erste Vorkommen hier zählt nur, wenn
  // der Abschnitt außerhalb keines hat.
  var ZU = "details:not([open]), .callout-collapse.collapse:not(.show), .tabbed-block:not(:first-child)";

  // ============================================================
  // Daten
  // ============================================================
  var daten = null;      // { glossar_url, namen, begriffe }
  var nachForm = {};     // normalisierte Schreibweise -> Begriff
  var muster = null;     // RegExp über alle Formen
  var glossarUrl = "";
  var neuerTab = false;

  function norm(s) {
    return s.replace(/­/g, "").replace(/[  ]/g, " ").replace(/’/g, "'").replace(/‑/g, "-");
  }

  function grossAnfang(s) {
    var c = s.charAt(0);
    return c.toUpperCase() !== c ? c.toUpperCase() + s.slice(1) : null;
  }

  function teilMuster(form) {
    var out = "";
    for (var i = 0; i < form.length; i++) {
      var c = form.charAt(i), p;
      if (c === " ") p = "[ \\u00A0\\u202F]";
      else if (c === "'") p = "['\\u2019]";
      else if (c === "-") p = "[-\\u2011]";
      else p = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out += p;
      // weiches Trennzeichen zwischen zwei Buchstaben zulassen
      if (i < form.length - 1 && /[A-Za-zÀ-ɏ]/.test(c) && /[A-Za-zÀ-ɏ]/.test(form.charAt(i + 1))) out += "\\u00AD?";
    }
    var letztes = form.charAt(form.length - 1);
    if (/[a-zß-ɏ]/.test(letztes)) out += "(?:" + ENDUNGEN.join("|") + ")?";
    else if (/[A-Z]/.test(letztes)) out += "s?";   // Abkürzung: nur Plural-s (QRPs, RCTs)
    return out;
  }

  function laden(d) {
    daten = d || { begriffe: [] };
    nachForm = {};
    var formen = [];
    (daten.begriffe || []).forEach(function (g) {
      if (!g || !g.id || !g.text) return;
      (g.formen || []).forEach(function (f) {
        [f, grossAnfang(f)].forEach(function (v) {
          if (!v) return;
          var k = norm(v);
          // erste Zuordnung gewinnt: gepflegte Formen vor abgeleiteten
          if (!(k in nachForm)) { nachForm[k] = g; formen.push(v); }
        });
      });
    });
    formen.sort(function (a, b) { return b.length - a.length; });
    // Kein Lookbehind (?<!…): Safari vor 16.4 kennt ihn nicht und bricht beim
    // Laden ab. Die Wortgrenze vor dem Treffer prüft treffer() von Hand.
    muster = formen.length
      ? new RegExp("(?:" + formen.map(teilMuster).join("|") + ")(?![" + WORT + "])", "g")
      : null;
  }

  function begriffZu(wort) {
    var k = norm(wort);
    if (k in nachForm) return nachForm[k];
    for (var i = 0; i < ENDUNGEN.length; i++) {
      var e = ENDUNGEN[i];
      if (k.length > e.length && k.slice(-e.length) === e && (k.slice(0, -e.length) in nachForm)) {
        return nachForm[k.slice(0, -e.length)];
      }
    }
    return null;
  }

  // Alle Treffer in einem Text: [{ start, ende, wort, id }]
  function treffer(text) {
    var out = [];
    if (!muster) return out;
    var namen = (daten.namen || []).filter(Boolean);
    var sperre = [];
    namen.forEach(function (n) {
      var i = text.indexOf(n);
      while (i !== -1) { sperre.push([i, i + n.length]); i = text.indexOf(n, i + n.length); }
    });
    muster.lastIndex = 0;
    var m, letztesEnde = -2;
    while ((m = muster.exec(text)) !== null) {
      var s = m.index;
      // Wortgrenze davor: Steht ein Wortzeichen vor dem Treffer, ab der
      // nächsten Stelle weitersuchen (wie der frühere Lookbehind).
      if (s > 0 && WORT_RE.test(text.charAt(s - 1))) { muster.lastIndex = s + 1; continue; }
      if (sperre.some(function (r) { return s >= r[0] && s < r[1]; })) continue;
      // Bindestrich-Kompositum: Hängt der Treffer nur über einen Bindestrich
      // am vorigen Treffer („Posterior-Verteilung“), gehört er zu einem Wort.
      // Ein Wort bekommt höchstens einen Tooltip, den des vorderen Teils.
      // Ganze Komposita mit eigenem Tooltip stehen als Form in mkdocs.yml.
      if (s === letztesEnde + 1 && /[-‑]/.test(text.charAt(letztesEnde))) {
        letztesEnde = s + m[0].length;
        continue;
      }
      var g = begriffZu(m[0]);
      if (g) {
        // Vorsatz aus Zahl und Prozent („95-%-Konfidenzintervall“, „89-%-HDI“)
        // gehört zum Wort und wird mit markiert.
        var a = s, vor = PROZENT_VOR.exec(text.slice(Math.max(0, s - 14), s));
        if (vor && !(s - vor[0].length > 0 && WORT_RE.test(text.charAt(s - vor[0].length - 1)))) a = s - vor[0].length;
        out.push({ start: a, ende: s + m[0].length, wort: text.slice(a, s + m[0].length), id: g.id, begriff: g });
        letztesEnde = s + m[0].length;
      }
    }
    return out;
  }

  // ============================================================
  // Markieren: je Abschnitt und Begriff das erste Vorkommen
  // ============================================================
  function anwenden(root) {
    if (!muster || !root) return 0;
    // Begriff-Kästen der Workshops: der Kasten erklärt den Begriff selbst.
    // Quarto setzt vor den Titel ein unsichtbares „Hinweis“ für Vorleseprogramme.
    Array.prototype.forEach.call(root.querySelectorAll(".callout"), function (box) {
      var t = box.querySelector(".callout-title-container");
      if (!t) return;
      var titel = t.textContent, sr = t.querySelector(".screen-reader-only");
      if (sr) titel = titel.replace(sr.textContent, "");
      if (/^\s*Begriff\b/.test(titel)) box.classList.add("bp-begriff-kasten");
    });

    var abschnitt = 0;
    var kandidaten = {};   // "abschnitt|id" -> { offen: Treffer, zu: Treffer }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 1) {
        if (n.tagName === "H2") abschnitt++;
        continue;
      }
      var el = n.parentElement;
      if (!el || SKIP_TAGS[el.tagName] || el.closest(SKIP)) continue;
      var t = n.nodeValue;
      if (!t || t.length < 2) continue;
      var zu = !!el.closest(ZU);
      treffer(t).forEach(function (h) {
        var key = abschnitt + "|" + h.id;
        var k = kandidaten[key] || (kandidaten[key] = {});
        h.node = n;
        if (!zu && !k.offen) k.offen = h;
        if (zu && !k.zu) k.zu = h;
      });
    }

    // je Textknoten die gewählten Treffer sammeln, von hinten ersetzen
    var proKnoten = new Map();
    Object.keys(kandidaten).forEach(function (key) {
      var h = kandidaten[key].offen || kandidaten[key].zu;
      if (!proKnoten.has(h.node)) proKnoten.set(h.node, []);
      proKnoten.get(h.node).push(h);
    });
    var zahl = 0;
    proKnoten.forEach(function (liste, node) {
      liste.sort(function (a, b) { return a.start - b.start; });
      var text = node.nodeValue, frag = document.createDocumentFragment(), pos = 0;
      liste.forEach(function (h) {
        if (h.start < pos) return;
        if (h.start > pos) frag.appendChild(document.createTextNode(text.slice(pos, h.start)));
        var abbr = document.createElement("abbr");
        abbr.className = "bp-begriff";
        abbr.setAttribute("data-tip", h.begriff.text);
        abbr.setAttribute("data-glossar", h.id);
        abbr.setAttribute("tabindex", "0");
        abbr.textContent = h.wort;
        // Begriffe mit Bindestrich (p-Wert, Bayes-Faktor) nicht am Bindestrich
        // umbrechen: „p-“ allein am Zeilenende liest sich wie ein Fehler.
        if (/[-‑]/.test(h.wort)) abbr.classList.add("bp-nobreak");
        frag.appendChild(abbr);
        pos = h.ende;
        zahl++;
      });
      if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
    return zahl;
  }

  // ============================================================
  // Tooltip: eine einzige Box am <body> (position: fixed). So schneidet
  // keine Karte und kein Kasten sie ab, und sie liegt über Kopfzeile und App.
  // ============================================================
  var tip = null, tipText = null, tipLink = null, aktuell = null, timer = null;

  function tipBauen() {
    if (tip) return tip;
    tip = document.createElement("div");
    tip.className = "bp-tip";
    tip.id = "bp-tip";
    tip.setAttribute("role", "tooltip");
    tipText = document.createElement("span");
    tipText.className = "bp-tip__text";
    tipLink = document.createElement("a");
    tipLink.className = "bp-tip__link";
    tip.appendChild(tipText);
    tip.appendChild(document.createTextNode(" "));
    tip.appendChild(tipLink);
    document.body.appendChild(tip);
    tip.addEventListener("mouseover", function () { clearTimeout(timer); });
    tip.addEventListener("mouseout", function (e) {
      if (e.relatedTarget && (tip.contains(e.relatedTarget) || (aktuell && aktuell.contains(e.relatedTarget)))) return;
      spaeterVerstecken();
    });
    tipLink.addEventListener("focusout", function (e) {
      if (e.relatedTarget && aktuell && aktuell.contains(e.relatedTarget)) return;
      spaeterVerstecken();
    });
    return tip;
  }

  function linkFuer(id) {
    return glossarUrl ? glossarUrl + "#" + id : "";
  }

  function obereGrenze() {
    // Der Tooltip soll die Kopfzeile nicht verdecken: im Hub bleibt sie oben
    // stehen, in den Workshops nur, solange sie noch im Bild ist.
    var h = document.querySelector(".md-header") || document.getElementById("quarto-header");
    if (!h) return 12;
    var r = h.getBoundingClientRect();
    return Math.max(12, r.bottom > 0 ? r.bottom + 8 : 0);
  }

  function setzen(ziel) {
    var t = tip, rand = 12;
    t.style.left = "0px";
    t.style.top = "0px";
    var tr = t.getBoundingClientRect();
    var zr = ziel.getClientRects()[0] || ziel.getBoundingClientRect();
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var vh = window.innerHeight;
    var left = zr.left + zr.width / 2 - tr.width / 2;
    var top = zr.top - tr.height - 10;
    var lage = "top";
    if (top < obereGrenze()) {
      top = zr.bottom + 10;
      lage = "bottom";
      // passt auch unten nicht: dorthin, wo mehr Platz ist, im Fenster gehalten
      if (top + tr.height > vh - rand && zr.top - tr.height - 10 >= rand) {
        top = zr.top - tr.height - 10;
        lage = "top";
      }
    }
    left = Math.max(rand, Math.min(left, vw - tr.width - rand));
    t.style.left = left + "px";
    t.style.top = top + "px";
    t.dataset.placement = lage;
    var pfeil = Math.max(14, Math.min(tr.width - 14, zr.left + zr.width / 2 - left));
    t.style.setProperty("--bp-tip-arrow-x", pfeil + "px");
  }

  function zeigen(ziel) {
    var text = ziel.getAttribute("data-tip");
    if (!text) return;
    clearTimeout(timer);
    tipBauen();
    if (aktuell && aktuell !== ziel) aktuell.removeAttribute("aria-describedby");
    tipText.textContent = text;
    var href = linkFuer(ziel.getAttribute("data-glossar"));
    if (href) {
      tipLink.hidden = false;
      tipLink.href = href;
      if (neuerTab) {
        tipLink.textContent = "Mehr im Glossar ↗";
        tipLink.target = "_blank";
        tipLink.rel = "noopener";
        tipLink.setAttribute("aria-label", "Mehr im Glossar, öffnet in neuem Tab");
      } else {
        tipLink.textContent = "Mehr im Glossar →";
      }
    } else {
      tipLink.hidden = true;
    }
    tip.classList.remove("bp-tip--visible");
    setzen(ziel);
    aktuell = ziel;
    ziel.setAttribute("aria-describedby", "bp-tip");
    requestAnimationFrame(function () { tip.classList.add("bp-tip--visible"); });
  }

  function verstecken() {
    clearTimeout(timer);
    if (tip) tip.classList.remove("bp-tip--visible");
    if (aktuell) aktuell.removeAttribute("aria-describedby");
    aktuell = null;
  }

  function spaeterVerstecken() {
    clearTimeout(timer);
    timer = setTimeout(verstecken, 150);
  }

  function begriffAn(e) {
    return e.target && e.target.closest ? e.target.closest("abbr.bp-begriff") : null;
  }

  function ereignisseBinden() {
    if (document.body.dataset.bpTipsBound === "1") return;
    document.body.dataset.bpTipsBound = "1";

    document.addEventListener("mouseover", function (e) {
      var a = begriffAn(e);
      if (!a) return;
      clearTimeout(timer);
      if (aktuell !== a) zeigen(a);
    });
    document.addEventListener("mouseout", function (e) {
      var a = begriffAn(e);
      if (!a) return;
      if (e.relatedTarget && (a.contains(e.relatedTarget) || (tip && tip.contains(e.relatedTarget)))) return;
      spaeterVerstecken();
    });
    document.addEventListener("focusin", function (e) {
      var a = begriffAn(e);
      if (a) zeigen(a);
    });
    document.addEventListener("focusout", function (e) {
      var a = begriffAn(e);
      if (!a) return;
      if (e.relatedTarget && tip && tip.contains(e.relatedTarget)) return;
      spaeterVerstecken();
    });
    document.addEventListener("keydown", function (e) {
      if (!aktuell) return;
      if (e.key === "Escape") {
        verstecken();
      } else if (e.key === "Enter" && begriffAn(e) === aktuell && tipLink && !tipLink.hidden) {
        // Tastatur: Enter auf dem Begriff öffnet den Glossar-Eintrag
        e.preventDefault();
        tipLink.click();
      }
    });
    // Tippen (Touch) und Klicken: auf den Begriff öffnet, daneben schließt.
    document.addEventListener("click", function (e) {
      var a = begriffAn(e);
      if (a) { if (aktuell !== a) zeigen(a); return; }
      if (tip && e.target.closest && e.target.closest(".bp-tip")) return;
      verstecken();
    });
    // Beim Scrollen bleibt der Tooltip am Begriff, solange der im Bild ist.
    window.addEventListener("scroll", function () {
      if (!aktuell) return;
      var r = aktuell.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight || !aktuell.isConnected) verstecken();
      else setzen(aktuell);
    }, { passive: true });
    window.addEventListener("resize", verstecken);
  }

  // ============================================================
  // Start
  // ============================================================
  function wurzel() {
    return document.querySelector(".md-content") || document.querySelector("main.content") || null;
  }

  function seiteMarkieren() {
    var root = wurzel();
    if (!root || root.dataset.bpGlossaryApplied === "1") return;
    root.dataset.bpGlossaryApplied = "1";
    // Seiten, die die Begriffe selbst erklären (Glossar im Hub, Begriffe und
    // Formeln in den Workshops), bekommen keine Tooltips.
    if (document.body.classList.contains("bp-ohne-tips") || root.querySelector(".bp-glossary")) return;
    anwenden(root);
    ereignisseBinden();
  }

  function datenAusSeite() {
    var el = document.getElementById("bp-glossary-data");
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }

  function start() {
    var eingebettet = datenAusSeite();
    if (eingebettet) {
      // Hub: Glossar-Seite liegt eine Ebene über javascripts/
      laden(eingebettet);
      glossarUrl = SCRIPT_SRC ? new URL("../glossar/", SCRIPT_SRC).href : (eingebettet.glossar_url || "");
      neuerTab = false;
      if (typeof window.document$ !== "undefined" && window.document$.subscribe) {
        // Material „instant navigation“: jede neue Seite neu markieren
        window.document$.subscribe(function () {
          var root = wurzel();
          if (root) root.dataset.bpGlossaryApplied = "";
          seiteMarkieren();
        });
      } else {
        seiteMarkieren();
      }
      return;
    }
    // Workshops: assets/glossar.json neben dieser Datei
    if (!SCRIPT_SRC || !window.fetch) return;
    fetch(new URL("glossar.json", SCRIPT_SRC).href)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        laden(d);
        glossarUrl = d.glossar_url || "";
        neuerTab = true;
        seiteMarkieren();
      })
      .catch(function () { /* ohne Daten bleibt der Text, wie er ist */ });
  }

  // Für die Tests (tools/glossar_test.py) und die Prüfung der Abdeckung
  window.bpGlossar = { laden: laden, treffer: treffer, anwenden: anwenden, SKIP: SKIP, ZU: ZU };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
