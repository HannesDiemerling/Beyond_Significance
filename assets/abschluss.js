/* =========================================================
   Beyond p-values: Abschluss-Parcours (Seite abschluss.qmd).
   Diese Datei ist in allen drei Workshop-Repos byte-gleich, wie assets/abschluss.css.

   Aufbau:
     1. Helfer (auch für die Stationen: WSP.h)
     2. Die drei alten Mechaniken (Kartenstapel, Einsortieren, Kurven-Bühne). Sie leben als
        Station „alt“ weiter: altMechanik(root, rahmen) startet sie in der Bühne.
     3. Rahmen: Strecke mit Halten und Zug, Stationskopf, Bühne, Fuß mit Einsicht und Knöpfen,
        Einstieg, Schlussbild; Anmeldung der Stationen über WSP.station(id, fn).
   Die Stationen eines Workshops stehen in assets/abschluss-w0N*.js, die Texte in abschluss.qmd.
   Nichts wird gezählt, gespeichert oder übertragen. Ohne JavaScript und im Druck bleibt das
   Markup als lesbare Liste stehen (assets/abschluss.css).
   Bauanleitung: Hub-Repo, Feedback/Parcours-Bauanleitung.md.
   ========================================================= */
(function () {
  "use strict";
  if (window.WSP) { return; }

  var WORT_PASST = "Passt";
  var WORT_NICHT = "Passt nicht ganz";
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ---------- kleine Helfer ---------- */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (html != null) { e.innerHTML = html; }
    return e;
  }
  function sv(tag, attrs, eltern) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) { Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) { e.setAttribute(k, attrs[k]); } }); }
    if (eltern) { eltern.appendChild(e); }
    return e;
  }
  function alle(sel, wo) { return Array.prototype.slice.call((wo || document).querySelectorAll(sel)); }
  function mischen(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function begrenzen(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function zw(a, b, t) { return a + (b - a) * t; }
  var ruhigMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function ruhig() { return !!(ruhigMQ && ruhigMQ.matches); }
  /* Handy-Ansicht des Rahmens: dieselbe Grenze wie @media (max-width: 760px) in abschluss.css
     (Bühne ohne feste Höhe, Fuß unter der Bühne). ctx.schmal() und buehneHolen() folgen ihr. */
  var handyMQ = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
  function handy() { return !!(handyMQ && handyMQ.matches); }
  /* Bewegungskurven: weich auslaufend und eine Feder mit leichtem Überschwingen (gut 8 %) */
  function weich(t) { return 1 - Math.pow(1 - t, 3); }
  function feder(t) { return t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(7.5 * t); }
  function animiere(dauer, kurve, schritt, fertig) {
    if (ruhig() || dauer <= 0) { schritt(1); if (fertig) { fertig(); } return function () {}; }
    var t0 = null, aus = false, id = 0;
    function f(ts) {
      if (aus) { return; }
      if (t0 === null) { t0 = ts; }
      var t = Math.min(1, (ts - t0) / dauer);
      schritt(kurve(t));
      if (t < 1) { id = requestAnimationFrame(f); } else if (fertig) { fertig(); }
    }
    id = requestAnimationFrame(f);
    return function () { aus = true; cancelAnimationFrame(id); };
  }
  function spaeter(ms, fn) { return window.setTimeout(fn, ruhig() ? Math.min(ms, 40) : ms); }
  /* Zahlen deutsch: Dezimalkomma, Tausenderpunkt, echtes Minus */
  function zahl(x, n) {
    var t = Math.abs(x).toFixed(n || 0).split(".");
    t[0] = t[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (x < 0 && Math.abs(x) >= Math.pow(10, -(n || 0)) / 2 ? "−" : "") + t.join(",");
  }
  /* Nach Maus, Finger oder Stift kein sichtbarer Fokusring am Knopf, der danach den Fokus bekommt;
     nach der Tastatur schon */
  var zeiger = false;
  document.addEventListener("pointerdown", function () { zeiger = true; }, true);
  document.addEventListener("keydown", function () { zeiger = false; }, true);
  function fokus(e) { if (e && e.focus) { try { e.focus({ preventScroll: true, focusVisible: !zeiger }); } catch (_) { e.focus(); } } }

  /* ---------- Symbole (eigene Zeichnungen, 24 x 24) ---------- */
  var BILDER = {
    pwert: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M10 8.3v9.4"/><circle cx="12.7" cy="11" r="2.7"/>',
    grenze: '<path d="M3 18h18"/><path d="M12 4v16" stroke-dasharray="2.2 2.4"/><circle class="f" cx="7.5" cy="12.5" r="2.2"/><circle class="f" cx="16.5" cy="12.5" r="2.2"/>',
    stichprobe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 4.8 4.8"/><circle class="f" cx="8.3" cy="9.2" r="1.1"/><circle class="f" cx="12.4" cy="8.6" r="1.1"/><circle class="f" cx="10.6" cy="12.6" r="1.1"/>',
    uhr: '<circle cx="12" cy="13.2" r="7.6"/><path d="M12 9.2v4l2.6 1.9"/><path d="M10 3h4M12 3v2.4"/>',
    glocken: '<path d="M2.5 18.5h19"/><path d="M2.5 18.3c3 0 4-9.6 6.6-9.6s3.6 9.6 6.6 9.6"/><path d="M8.3 18.3c3 0 4-9.6 6.6-9.6s3.6 9.6 6.6 9.6"/>',
    ziel: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle class="f" cx="12" cy="12" r="1.3"/>',
    schublade: '<rect x="3" y="10.5" width="18" height="9.5" rx="2.2"/><path d="M10 15.2h4"/><path d="M6.5 10.5V4.5h8l3 3v3"/>',
    zug: '<rect x="5.5" y="3" width="13" height="14" rx="4"/><path d="M5.5 10h13"/><circle class="f" cx="9" cy="13.6" r="1"/><circle class="f" cx="15" cy="13.6" r="1"/><path d="m8.5 21 2-3.5M15.5 21l-2-3.5"/>',
    wuerfel: '<rect x="4" y="4" width="16" height="16" rx="4.2"/><circle class="f" cx="8.6" cy="8.6" r="1.35"/><circle class="f" cx="12" cy="12" r="1.35"/><circle class="f" cx="15.4" cy="15.4" r="1.35"/>',
    trichter: '<path d="M4 5h16l-6.2 7.2v5.6L10.2 20v-7.8z"/>',
    gabel: '<path d="M12 21v-6.5"/><path d="M12 14.5 6.5 8.6M12 14.5l5.5-5.9"/><circle cx="6" cy="6.5" r="2"/><circle cx="18" cy="6.5" r="2"/>',
    plan: '<rect x="5" y="4.5" width="14" height="16.5" rx="2.6"/><path d="M9 4.8V3h6v1.8"/><path d="m8.8 13.2 2.2 2.2 4.4-4.6"/>',
    intervall: '<path d="M4 8v8M20 8v8M4 12h16"/><circle class="f" cx="12" cy="12" r="2.3"/>',
    kurve: '<path d="M2.5 18.5h19"/><path d="M2.5 18.3c4 0 5.5-12 9.5-12s5.5 12 9.5 12"/>',
    waage: '<path d="M12 4v16M7 20h10"/><path d="M5 7h14"/><path d="M5 7l-2.6 6h5.2zM19 7l-2.6 6h5.2z"/>',
    alarm: '<path d="M6 17V11a6 6 0 0 1 12 0v6"/><path d="M4 17h16"/><path d="M10.5 20h3"/><path d="M12 2.5v1.6M3.6 6.2l1.2 1M20.4 6.2l-1.2 1"/>',
    pfad: '<circle class="f" cx="5" cy="18" r="1.5"/><circle class="f" cx="10" cy="12" r="1.5"/><circle class="f" cx="15" cy="15" r="1.5"/><circle class="f" cx="19.5" cy="7" r="1.5"/><path d="M5 18l5-6 5 3 4.5-8"/>',
    links: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
    rechts: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    mischen: '<path d="M3 7h3.5c4 0 5.5 10 10 10H20"/><path d="M3 17h3.5c1.8 0 3-1.9 4-4.1M13.6 9.1c1-1.4 2-2.1 3.4-2.1H20"/><path d="m17.5 4.5 2.5 2.5-2.5 2.5M17.5 14.5l2.5 2.5-2.5 2.5"/>',
    weiter: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'
  };
  function bild(name, cls) {
    var s = sv("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", "class": cls || "wsa-bild" });
    s.innerHTML = BILDER[name] || BILDER.kurve;
    return s;
  }
  var MARKE = {
    ja: '<svg class="wsa-marke" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="10"/><path d="m5.9 10.4 2.7 2.7 5.5-5.9"/></svg>',
    /* wie im Baustein „Prüfe dich“: dunkler Sandkreis mit Kreuz */
    nein: '<svg class="wsa-marke" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="10"/><path d="m7.1 7.1 5.8 5.8M12.9 7.1l-5.8 5.8"/></svg>'
  };
  function urteil(passt, wort) {
    var s = el("span", "wsa-urteil " + (passt ? "wsa-urteil--passt" : "wsa-urteil--nicht"));
    var t = el("span", "wsp-urteil__wort");
    t.textContent = typeof wort === "string" && wort ? wort : (passt ? WORT_PASST : WORT_NICHT);
    s.innerHTML = passt ? MARKE.ja : MARKE.nein;
    s.appendChild(t);
    if (wort === true) { s.classList.add("wsa-urteil--band"); }
    return s;
  }
  /* Kartenrücken: Navy mit drei feinen Glockenkurven und einem Punkt am Gipfel */
  function muster() {
    var s = sv("svg", { "class": "wsa-muster", viewBox: "0 0 280 200", preserveAspectRatio: "xMidYMid meet", "aria-hidden": "true", focusable: "false" });
    var y = 150;
    function glocke(b, h) {
      var x0 = 140 - b / 2, x1 = 140 + b / 2;
      return "M" + x0 + " " + y + "C" + (x0 + b * 0.32) + " " + y + " " + (140 - b * 0.17) + " " + (y - h) + " 140 " + (y - h) +
        "S" + (x1 - b * 0.32) + " " + y + " " + x1 + " " + y;
    }
    sv("path", { "class": "glocke", d: "M30 " + y + "H250" }, s);
    [[190, 52, ""], [140, 78, ""], [96, 100, " glocke--hell"]].forEach(function (g) {
      sv("path", { "class": "glocke" + g[2], d: glocke(g[0], g[1]) }, s);
    });
    sv("circle", { "class": "punkt", cx: 140, cy: y - 100, r: 4.5 }, s);
    return s;
  }

  /* geschützter Bindestrich (U+2011): „p-“, „t-“, „d-“, „95-%-“ und „Bayes-“ stehen nie allein am
     Zeilenende. Für Text und für HTML (die Muster treffen keine Klassennamen oder Attribute). */
  function schuetzen(html) {
    return String(html)
      .replace(/(^|[^\wÄÖÜäöüß-])([ptd])-(?=[A-ZÄÖÜ])/g, "$1$2‑")
      .replace(/(\d+)-%-/g, "$1‑%‑")
      .replace(/\bBayes-(?=[A-ZÄÖÜ])/g, "Bayes‑");
  }
  /* dasselbe für alle Textknoten unter einem Knoten */
  function textSchuetzen(knoten) {
    var w = document.createTreeWalker(knoten, NodeFilter.SHOW_TEXT, null), n, neu;
    while ((n = w.nextNode())) {
      if (n.nodeValue.indexOf("-") < 0) { continue; }
      neu = schuetzen(n.nodeValue);
      if (neu !== n.nodeValue) { n.nodeValue = neu; }
    }
  }
  function textAus(html) { var d = el("div", null, html); return d.textContent.replace(/\s+/g, " ").trim(); }

  /* ===================================================================
     DIE DREI ALTEN MECHANIKEN als Station „alt“
     root: der Block .ws-abschluss (Kopie in der Bühne), R: { aktiv(), erreicht() }
     =================================================================== */
  function altMechanik(root, R) {
  var tot = false;
  var ART = root.getAttribute("data-art") || "wischen";

  function daten(name, ersatz) { var v = root.getAttribute("data-" + name); return v == null || v === "" ? ersatz : v; }

  /* Kapitelname aus der Kapitelliste der Seite: „Kapitel 2 · p-Wert und Stichprobengröße“ */
  function kapitelName(n) {
    var a = n ? document.querySelector('#quarto-sidebar a[href$="chap' + n + '.html"]') : null;
    var t = a ? a.textContent.replace(/\s+/g, " ").trim() : "";
    if (t) { return "Kapitel " + t; }
    return n ? "Kapitel " + n : "";
  }
  function kapZeile(n) {
    var p = el("p", "wsa-kap-zeile");
    p.textContent = kapitelName(n);
    /* Passt der Kapiteltitel nicht in die Zeile, steht nur „Kapitel N“ da (statt abgeschnitten) */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (n && p.isConnected && p.clientWidth > 0 && p.scrollWidth > p.clientWidth + 1) {
          p.title = p.textContent;
          p.textContent = "Kapitel " + n;
        }
      });
    });
    return p;
  }
  /* Glossar-Tooltips nur im Erklärtext (assets/glossar.js), nicht auf den Karten */
  function begriffe(knoten) {
    try { if (window.bpGlossar && knoten) { window.bpGlossar.anwenden(knoten); } } catch (_) {}
  }

  /* Eine Karte aus dem Markup: erster Absatz Aussage, zweiter Absatz Einordnung + Erklärung */
  function lesenKarte(d) {
    var ps = alle(":scope > p", d);
    var zweiter = ps[1] ? ps[1].cloneNode(true) : el("p");
    var ein = zweiter.querySelector(".wsa-einordnung");
    var einText = ein ? ein.textContent.replace(/[.:]\s*$/, "").trim() : "";
    if (ein) { ein.parentNode.removeChild(ein); }
    var kap = zweiter.querySelector(".wsa-kap");
    if (kap) { kap.parentNode.removeChild(kap); }
    return {
      ziel: d.getAttribute("data-ziel") || "",
      kapitel: d.getAttribute("data-kapitel") || "",
      bild: d.getAttribute("data-bild") || "kurve",
      thema: d.getAttribute("data-thema") || "",
      aussage: ps[0] ? schuetzen(ps[0].innerHTML.trim()) : "",
      aussageText: ps[0] ? ps[0].textContent.replace(/\s+/g, " ").trim() : "",
      erkl: zweiter.innerHTML.trim(),
      einordnung: einText
    };
  }

  /* ---------- Hülle: Bühne, Anleitung, Ansage ---------- */
  var spiel, buehne, ansage, quelle, neuGemischt = false;
  function huelleBauen() {
    root.classList.add("wsa-aktiv");
    quelle = el("div", "wsa-quelle bp-no-tip");
    while (root.firstChild) { quelle.appendChild(root.firstChild); }
    spiel = el("section", "wsa-spiel wsa-spiel--" + ART);
    spiel.setAttribute("aria-label", daten("titel", "Abschlussaufgabe"));
    var kopf = el("div", "wsa-kopf");
    var anl = el("p", "wsa-anleitung bp-no-tip");
    anl.innerHTML = daten("anleitung", "");
    kopf.appendChild(anl);
    buehne = el("div", "wsa-buehne");
    ansage = el("p", "visually-hidden wsa-ansage");
    ansage.setAttribute("aria-live", "polite");
    ansage.setAttribute("aria-atomic", "true");
    if (anl.innerHTML) { spiel.appendChild(kopf); }
    spiel.appendChild(buehne);
    spiel.appendChild(ansage);
    root.appendChild(spiel);
    root.appendChild(quelle);
  }
  var ansageTimer = 0;
  function ansagen(text) {
    ansage.textContent = "";
    clearTimeout(ansageTimer);
    ansageTimer = window.setTimeout(function () { ansage.textContent = text; }, 80);
  }
  /* Bühne leeren mit kurzer Blende, dann neu füllen */
  /* Tasten auf Seitenebene nur, wenn niemand tippt und die Bühne im Bild ist */
  /* Im Parcours beginnt die Mechanik mit der ersten Karte der Seite; gemischt wird erst nach „Noch einmal mischen“ */
  function reihenfolge(liste) { return neuGemischt ? mischen(liste.slice()) : liste.slice(); }
  function sindWirDran(ev) {
    if (tot || !R.aktiv() || !spiel.isConnected) { return false; }
    var t = ev.target;
    if (t && t.closest && t.closest("input, textarea, select, [contenteditable], .navbar, .nav-footer, #quarto-sidebar")) { return false; }
    /* im Parcours zählt auch der Stationstitel, der nach „Weiter“ den Fokus hat */
    if (t && t !== document.body && t.closest && !t.closest(".wsa-spiel") && !t.closest(".wsp-kopf__titel")) { return false; }
    var r = spiel.getBoundingClientRect();
    return r.top < window.innerHeight - 80 && r.bottom > 80;
  }
  function wechseln(fuellen) {
    if (ruhig() || !buehne.firstChild) { buehne.innerHTML = ""; fuellen(); return; }
    buehne.classList.add("wsa-buehne--weg");
    window.setTimeout(function () {
      buehne.innerHTML = "";
      buehne.classList.remove("wsa-buehne--weg");
      fuellen();
    }, 260);
  }


  /* ---------- Ende der Mechanik: Der Rahmen zeigt die Einsicht, hier bleibt ein ruhiges Schlussbild ---------- */
  function ende(neu) {
    spiel.classList.remove("wsa-spiel--erkl");
    R.erreicht();
    wechseln(function () {
      var box = el("div", "wsa-fertig");
      var kreis = el("div", "wsa-fertig__bild");
      kreis.setAttribute("aria-hidden", "true");
      kreis.appendChild(muster());
      var t = el("p", "wsa-fertig__text");
      t.textContent = daten("geschafft", "Alle Karten liegen") + ".";
      var nochmal = el("button", "wsa-knopf wsa-knopf--leise");
      nochmal.type = "button";
      nochmal.appendChild(bild("mischen"));
      nochmal.appendChild(document.createTextNode("Noch einmal mischen"));
      nochmal.addEventListener("click", function () { neuGemischt = true; neu(); });
      box.appendChild(kreis); box.appendChild(t); box.appendChild(nochmal);
      buehne.appendChild(box);
      ansagen(t.textContent);
    });
  }

  /* ===================================================================
     Workshop 01: Kartenstapel zum Wischen
     =================================================================== */
  function wischen() {
    var karten = alle(".wsa-aussage", quelle).map(lesenKarte);
    var LINKS = daten("links", "Stimmt so nicht"), RECHTS = daten("rechts", "Stimmt");
    var stapel, knopf = {}, deck = [], phase = "vorne", busy = false, zug = null;
    var andeutungOffen = true, andeutungTimer = [], tastenAn = false;

    function seitenKnopf(seite) {
      var b = el("button", "wsa-seite wsa-seite--" + seite);
      b.type = "button";
      var pf = el("span", "wsa-seite__pfeil");
      pf.setAttribute("aria-hidden", "true");
      pf.appendChild(bild(seite));
      var tx = el("span", "wsa-seite__text");
      tx.textContent = seite === "links" ? LINKS : RECHTS;
      var ta = el("span", "wsa-seite__taste");
      ta.setAttribute("aria-hidden", "true");
      ta.textContent = seite === "links" ? "Taste ←" : "Taste →";
      b.appendChild(pf); b.appendChild(tx); b.appendChild(ta);
      b.addEventListener("click", function () { entscheiden(seite, false); });
      return b;
    }

    function karteBauen(k) {
      var karte = el("div", "wsa-karte wsa-karte--neu");
      karte.setAttribute("data-seite", "rueck");
      var dreh = el("div", "wsa-karte__dreh");
      var vorne = el("div", "wsa-karte__seite wsa-karte__vorne bp-no-tip");
      var kopf = el("div", "wsa-karte__kopf");
      var sym = el("span", "wsa-karte__symbol");
      sym.appendChild(bild(k.bild));
      var th = el("span", "wsa-karte__thema");
      th.textContent = k.thema;
      kopf.appendChild(sym); kopf.appendChild(th);
      var p = el("p", "wsa-karte__aussage", k.aussage);
      var sr = el("span", "wsa-stempel wsa-stempel--rechts"); sr.textContent = RECHTS; sr.setAttribute("aria-hidden", "true");
      var sl = el("span", "wsa-stempel wsa-stempel--links"); sl.textContent = LINKS; sl.setAttribute("aria-hidden", "true");
      var wz = bild(k.bild, "wsa-bild wsa-karte__wasser");
      vorne.appendChild(wz);
      vorne.appendChild(kopf); vorne.appendChild(p); vorne.appendChild(sr); vorne.appendChild(sl);
      var hinten = el("div", "wsa-karte__seite wsa-karte__hinten");
      hinten.appendChild(muster());
      dreh.appendChild(vorne); dreh.appendChild(hinten);
      karte.appendChild(dreh);
      karte.setAttribute("aria-hidden", "true");
      return karte;
    }

    function klein(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
    function einordnungSatz(k, passt) {
      var z = el("p", "wsa-einordnung-zeile");
      var richtig = k.ziel === "links" ? LINKS : RECHTS, gewaehlt = k.ziel === "links" ? RECHTS : LINKS;
      if (!passt) { z.appendChild(document.createTextNode("Du hast „" + gewaehlt + "“ gewählt. ")); }
      z.appendChild(document.createTextNode("Die Aussage "));
      var st = el("strong"); st.textContent = klein(richtig);
      z.appendChild(st);
      z.appendChild(document.createTextNode("."));
      return z;
    }
    function erklBauen(k, passt) {
      var box = el("div", "wsa-karte__erkl " + (passt ? "wsa-karte__erkl--passt" : "wsa-karte__erkl--nicht"));
      box.appendChild(urteil(passt, true));
      box.appendChild(einordnungSatz(k, passt));
      var t = el("div", "wsa-erkl-text", k.erkl);
      box.appendChild(t);
      box.appendChild(kapZeile(k.kapitel));
      var fuss = el("div", "wsa-karte__fuss");
      var notiz = el("p", "wsa-karte__notiz");
      notiz.textContent = passt ? "" : "Die Karte kommt später noch einmal.";
      fuss.appendChild(notiz);
      var b = el("button", "wsa-knopf wsa-karte__weiter");
      b.type = "button";
      var letzte = passt && deck.length === 1;
      b.textContent = letzte ? "Zum Schluss" : "Nächste Karte";
      b.appendChild(bild("weiter"));
      b.addEventListener("click", weiter);
      fuss.appendChild(b);
      box.appendChild(fuss);
      return box;
    }

    function start() {
      deck = reihenfolge(karten).map(function (k) { return { k: k, el: null }; });
      phase = "vorne"; busy = false; zug = null;
      wechseln(function () {
        var w = el("div", "wsa-wisch");
        stapel = el("div", "wsa-stapel");
        knopf.links = seitenKnopf("links");
        knopf.rechts = seitenKnopf("rechts");
        w.appendChild(stapel); w.appendChild(knopf.links); w.appendChild(knopf.rechts);
        buehne.appendChild(w);
        stapelEreignisse();
        zeichnen(true);
      });
    }

    /* Die obersten drei Karten im Stapel zeigen, die oberste aufdecken */
    function zeichnen(ersteMal, nachFlug) {
      deck.forEach(function (e, i) {
        if (i < 3) {
          if (!e.el) { e.el = karteBauen(e.k); stapel.appendChild(e.el); }
          e.el.style.setProperty("--tiefe", i);
          e.el.setAttribute("data-tiefe", i);
          e.el.style.zIndex = String(10 - i);
        } else if (e.el) {
          e.el.parentNode.removeChild(e.el); e.el = null;
        }
      });
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          alle(".wsa-karte--neu", stapel).forEach(function (k) { k.classList.remove("wsa-karte--neu"); });
          var oben = deck[0] && deck[0].el;
          if (!oben) { return; }
          busy = true;
          spaeter(ersteMal ? 380 : (nachFlug ? 260 : 140), function () {
            oben.setAttribute("data-seite", "vorne");
            oben.removeAttribute("aria-hidden");
            oben.setAttribute("tabindex", "0");
            oben.setAttribute("role", "group");
            oben.setAttribute("aria-roledescription", "Karte");
            oben.setAttribute("aria-label", "Aussage: " + deck[0].k.aussageText);
            spaeter(300, function () {
              busy = false;
              if (!ersteMal || neuGemischt) { fokus(oben); }
              if (ersteMal && andeutungOffen) { andeutungStarten(oben); }
            });
          });
        });
      });
    }

    function andeutungStarten(oben) {
      andeutungOffen = false;
      if (ruhig()) { return; }
      andeutungTimer.push(spaeter(700, function () {
        if (phase !== "vorne" || busy || zug) { return; }
        oben.classList.add("wsa-karte--andeutung");
        var plan = [[200, "rechts", 0.7], [760, null, 0], [1240, "links", 0.7], [1760, null, 0]];
        plan.forEach(function (p) {
          andeutungTimer.push(window.setTimeout(function () {
            stapel.classList.toggle("wsa-stapel--zeigt-rechts", p[1] === "rechts");
            stapel.classList.toggle("wsa-stapel--zeigt-links", p[1] === "links");
            knopf.links.style.setProperty("--nah", p[1] === "links" ? p[2] * 0.6 : 0);
            knopf.rechts.style.setProperty("--nah", p[1] === "rechts" ? p[2] * 0.6 : 0);
          }, p[0]));
        });
        andeutungTimer.push(window.setTimeout(function () { oben.classList.remove("wsa-karte--andeutung"); }, 1950));
      }));
    }
    function andeutungStopp() {
      andeutungOffen = false;
      andeutungTimer.forEach(function (t) { clearTimeout(t); });
      andeutungTimer = [];
      if (stapel) {
        stapel.classList.remove("wsa-stapel--zeigt-rechts", "wsa-stapel--zeigt-links");
        alle(".wsa-karte--andeutung", stapel).forEach(function (k) { k.classList.remove("wsa-karte--andeutung"); });
      }
      if (knopf.links) { knopf.links.style.setProperty("--nah", 0); knopf.rechts.style.setProperty("--nah", 0); }
    }

    /* Ziehen mit Maus, Finger oder Stift */
    function stapelEreignisse() {
      stapel.addEventListener("pointerdown", function (ev) {
        var e = deck[0];
        if (!e || !e.el || busy || phase !== "vorne" || !e.el.contains(ev.target)) { return; }
        if (ev.pointerType === "mouse" && ev.button !== 0) { return; }
        andeutungStopp();
        zug = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dx: 0, dy: 0, spur: [{ x: ev.clientX, t: ev.timeStamp }], breite: e.el.offsetWidth || 300, karte: e.el };
        try { e.el.setPointerCapture(ev.pointerId); } catch (_) {}
        e.el.classList.remove("wsa-karte--feder");
        e.el.classList.add("wsa-karte--zieht");
      });
      stapel.addEventListener("pointermove", function (ev) {
        if (!zug || ev.pointerId !== zug.id) { return; }
        zug.dx = ev.clientX - zug.x0;
        zug.dy = ev.clientY - zug.y0;
        zug.spur.push({ x: ev.clientX, t: ev.timeStamp });
        if (zug.spur.length > 8) { zug.spur.shift(); }
        zugZeigen();
      });
      function los(ev, abbruch) {
        if (!zug || ev.pointerId !== zug.id) { return; }
        var z = zug;
        zug = null;
        try { z.karte.releasePointerCapture(z.id); } catch (_) {}
        z.karte.classList.remove("wsa-karte--zieht");
        var jetzt = ev.timeStamp || 0, alt = z.spur[0];
        z.spur.forEach(function (p) { if (jetzt - p.t <= 120 && p.t < alt.t + 1e9) { if (jetzt - alt.t > 120) { alt = p; } } });
        var dt = Math.max(16, jetzt - alt.t);
        var v = ((ev.clientX || z.x0 + z.dx) - alt.x) / dt;
        var weit = Math.abs(z.dx) > z.breite * 0.3;
        var schnell = Math.abs(v) > 0.6 && Math.abs(z.dx) > 32 && (v > 0) === (z.dx > 0);
        stempel(z.karte, 0, 0);
        if (!abbruch && (weit || schnell)) {
          entscheiden(z.dx > 0 ? "rechts" : "links", true);
        } else {
          zurueckfedern(z.karte);
        }
      }
      stapel.addEventListener("pointerup", function (ev) { los(ev, false); });
      stapel.addEventListener("pointercancel", function (ev) { los(ev, true); });
      stapel.addEventListener("lostpointercapture", function (ev) { if (zug && ev.pointerId === zug.id) { los(ev, false); } });
      if (!tastenAn) { document.addEventListener("keydown", tasten); tastenAn = true; }
    }
    function zugZeigen() {
      var k = zug.karte, s0 = zug.breite * 0.3, roh = zug.dx;
      var dx = Math.abs(roh) <= s0 ? roh : (roh > 0 ? 1 : -1) * (s0 + (Math.abs(roh) - s0) * 0.45);
      k.style.transform = "translate3d(" + dx + "px," + (zug.dy * 0.15) + "px,0) rotate(" + (dx / zug.breite * 13) + "deg)";
      var a = begrenzen(Math.abs(roh) / s0, 0, 1);
      stempel(k, dx > 0 ? a : 0, dx < 0 ? a : 0);
    }
    function stempel(k, r, l) {
      k.style.setProperty("--anteil-r", r);
      k.style.setProperty("--anteil-l", l);
      knopf.rechts.style.setProperty("--nah", r);
      knopf.links.style.setProperty("--nah", l);
      knopf.rechts.classList.toggle("wsa-seite--voll", r > 0.55);
      knopf.links.classList.toggle("wsa-seite--voll", l > 0.55);
    }
    function zurueckfedern(k) {
      k.classList.add("wsa-karte--feder");
      k.style.transform = "";
      spaeter(520, function () { k.classList.remove("wsa-karte--feder"); });
    }
    function tasten(ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || !stapel || !stapel.isConnected) { return; }
      if (!sindWirDran(ev)) { return; }
      if (phase === "vorne" && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
        if (ev.target && ev.target.closest && ev.target.closest(".wsa-karte__erkl")) { return; }
        ev.preventDefault();
        entscheiden(ev.key === "ArrowLeft" ? "links" : "rechts", false);
      }
    }

    function entscheiden(seite, ausZug) {
      var e = deck[0];
      if (!e || !e.el || busy || phase !== "vorne") { return; }
      andeutungStopp();
      busy = true; phase = "erkl";
      spiel.classList.add("wsa-spiel--erkl");
      knopf.links.setAttribute("tabindex", "-1"); knopf.rechts.setAttribute("tabindex", "-1");
      var k = e.k, karte = e.el, passt = seite === k.ziel;
      e.passt = passt; e.seite = seite;
      var hinten = karte.querySelector(".wsa-karte__hinten");
      hinten.innerHTML = "";
      hinten.classList.add("wsa-karte__hinten--erkl");
      var erkl = erklBauen(k, passt);
      hinten.appendChild(erkl);
      karte.style.setProperty("--dreh", seite === "links" ? "-180deg" : "180deg");
      karte.removeAttribute("tabindex");
      karte.setAttribute("aria-label", "Erklärung zur Aussage: " + k.aussageText);
      var kn = knopf[seite];
      kn.classList.add("wsa-seite--gewaehlt");
      spaeter(900, function () { kn.classList.remove("wsa-seite--gewaehlt"); });
      stempel(karte, 0, 0);
      function umdrehen() {
        karte.setAttribute("data-seite", "erkl");
        ansagen((passt ? WORT_PASST : WORT_NICHT) + ". " + erkl.querySelector(".wsa-einordnung-zeile").textContent + " " +
          textAus(k.erkl) + (passt ? "" : " Die Karte kommt später noch einmal."));
        spaeter(600, function () {
          karte.classList.remove("wsa-karte--schwung", "wsa-karte--zurueck");
          busy = false;
          fokus(erkl.querySelector(".wsa-karte__weiter"));
          begriffe(erkl.querySelector(".wsa-erkl-text"));
        });
      }
      if (!ausZug && !ruhig()) {
        /* Knopf oder Taste: kurzer Schwung zur gewählten Seite, dann umdrehen */
        var r = seite === "links" ? -1 : 1;
        karte.classList.add("wsa-karte--schwung");
        karte.style.transform = "translateX(" + (r * 58) + "px) rotate(" + (r * 4) + "deg)";
        spaeter(180, function () {
          karte.classList.remove("wsa-karte--schwung");
          karte.classList.add("wsa-karte--zurueck");
          karte.style.transform = "";
          umdrehen();
        });
      } else {
        karte.classList.add("wsa-karte--zurueck");
        karte.style.transform = "";
        umdrehen();
      }
    }

    function weiter() {
      if (busy || phase !== "erkl") { return; }
      busy = true;
      var e = deck.shift(), karte = e.el;
      if (e.passt) {
        var r = e.seite === "links" ? -1 : 1;
        karte.style.zIndex = "30";
        karte.classList.add("wsa-karte--weg");
        karte.style.transform = "translate(" + (r * 135) + "%, -6%) rotate(" + (r * 18) + "deg)";
        karte.style.opacity = "0";
      } else {
        /* zurück unter den Stapel, sie kommt später noch einmal */
        karte.style.zIndex = "1";
        karte.classList.add("wsa-karte--einstecken");
        deck.push({ k: e.k, el: null });
      }
      karte.setAttribute("aria-hidden", "true");
      spaeter(500, function () { if (karte.parentNode) { karte.parentNode.removeChild(karte); } });
      spiel.classList.remove("wsa-spiel--erkl");
      knopf.links.removeAttribute("tabindex"); knopf.rechts.removeAttribute("tabindex");
      if (!deck.length) {
        phase = "ende";
        spaeter(420, function () { ende(start); });
        return;
      }
      phase = "vorne";
      busy = false;
      zeichnen(false, e.passt);
    }

    /* Fenstergröße geändert, während gezogen wird: Karte federt zurück */
    window.addEventListener("resize", function () {
      if (zug) { var k = zug.karte; zug = null; k.classList.remove("wsa-karte--zieht"); stempel(k, 0, 0); zurueckfedern(k); }
    });

    start();
  }

  /* ===================================================================
     Workshop 02: Karten in Felder einsortieren
     =================================================================== */
  function sortieren() {
    var felder = alle(".wsa-feld", quelle).map(function (d, i) {
      var st = d.querySelector("strong");
      var titel = st ? st.textContent.replace(/[:.]\s*$/, "").trim() : "Feld " + (i + 1);
      var tipp = d.querySelector(".wsa-tipp");
      var tippText = tipp ? tipp.innerHTML.trim() : "";
      var p = d.querySelector("p");
      var unter = "";
      if (p) {
        var c = p.cloneNode(true);
        alle("strong, .wsa-tipp", c).forEach(function (x) { x.parentNode.removeChild(x); });
        unter = c.textContent.replace(/^[\s:.]+/, "").replace(/\s+/g, " ").trim();
      }
      return { id: d.getAttribute("data-feld"), bild: d.getAttribute("data-bild") || "kurve", titel: titel, unter: unter, tipp: tippText, nr: i + 1 };
    });
    var feldNach = {};
    felder.forEach(function (f) { feldNach[f.id] = f; });
    var faelle = alle(".wsa-fall", quelle).map(lesenKarte);

    var platz, hinweis, rueck, boxen = {}, deck = [], aktuell = null, karte = null;
    var phase = "karte", busy = false, zug = null, andeutungOffen = true, andeutungTimer = [];

    function start() {
      deck = reihenfolge(faelle).map(function (k) { return { k: k, versuche: 0 }; });
      phase = "karte"; busy = false; zug = null; aktuell = null; karte = null;
      wechseln(function () {
        var s = el("div", "wsa-sort");
        var q = el("div", "wsa-sort__quelle");
        platz = el("div", "wsa-sort__platz");
        hinweis = el("div", "wsa-sort__hinweis");
        rueck = el("div", "wsa-sort__rueck");
        rueck.setAttribute("aria-hidden", "true");
        q.appendChild(platz); q.appendChild(hinweis); q.appendChild(rueck);
        var fd = el("div", "wsa-sort__felder");
        fd.setAttribute("role", "group");
        fd.setAttribute("aria-label", "Felder zum Einsortieren");
        boxen = {};
        felder.forEach(function (f) {
          var b = el("button", "wsa-box bp-no-tip");
          b.type = "button";
          b.setAttribute("data-feld", f.id);
          b.setAttribute("aria-label", "Hier einsortieren: " + f.titel + ". " + f.unter);
          var kopf = el("span", "wsa-box__kopf");
          var sym = el("span", "wsa-box__symbol");
          sym.appendChild(bild(f.bild));
          var nr = el("span", "wsa-box__nr");
          nr.setAttribute("aria-hidden", "true");
          nr.textContent = String(f.nr);
          kopf.appendChild(sym); kopf.appendChild(nr);
          var ti = el("span", "wsa-box__titel"); ti.textContent = f.titel;
          var un = el("span", "wsa-box__unter"); un.textContent = f.unter;
          var ab = el("span", "wsa-box__ablage"); ab.setAttribute("aria-hidden", "true");
          b.appendChild(bild(f.bild, "wsa-bild wsa-box__wasser"));
          b.appendChild(kopf); b.appendChild(ti); b.appendChild(un); b.appendChild(ab);
          b.addEventListener("click", function () { ablegen(f.id, false); });
          b.addEventListener("keydown", boxTasten);
          fd.appendChild(b);
          boxen[f.id] = b;
        });
        s.appendChild(q); s.appendChild(fd);
        buehne.appendChild(s);
        naechste(true);
      });
    }

    function rueckseiten() {
      alle(".wsa-sort__rueckseite", platz).forEach(function (x) { x.parentNode.removeChild(x); });
      for (var n = Math.min(2, deck.length); n >= 1; n--) {
        var r = el("div", "wsa-sort__rueckseite");
        r.style.setProperty("--n", n);
        r.setAttribute("aria-hidden", "true");
        r.appendChild(muster());
        platz.insertBefore(r, platz.firstChild);
      }
    }

    function naechste(ersteMal) {
      if (!deck.length) { phase = "ende"; spaeter(200, function () { ende(start); }); return; }
      aktuell = deck.shift();
      rueckseiten();
      karte = el("div", "wsa-kk wsa-kk--neu bp-no-tip");
      karte.setAttribute("tabindex", "0");
      karte.setAttribute("role", "group");
      karte.setAttribute("aria-roledescription", "Karte");
      karte.setAttribute("aria-label", "Situation: " + aktuell.k.aussageText + ". Mit den Tasten 1 bis " + felder.length + " einsortieren.");
      var kopf = el("div", "wsa-kk__kopf");
      var sym = el("span", "wsa-kk__symbol");
      sym.appendChild(bild(aktuell.k.bild));
      var griff = el("span", "wsa-kk__griff", "<i></i><i></i><i></i><i></i><i></i><i></i>");
      griff.setAttribute("aria-hidden", "true");
      kopf.appendChild(sym); kopf.appendChild(griff);
      karte.appendChild(kopf);
      karte.appendChild(el("p", "wsa-kk__text", aktuell.k.aussage));
      platz.appendChild(karte);
      karteEreignisse(karte);
      hinweisStart();
      var k = karte;
      requestAnimationFrame(function () { requestAnimationFrame(function () { k.classList.remove("wsa-kk--neu"); }); });
      phase = "karte";
      if (!ersteMal || neuGemischt) { fokus(karte); }
      if (ersteMal && andeutungOffen) { andeutungStarten(); }
    }

    function hinweisStart() {
      hinweis.className = "wsa-sort__hinweis";
      hinweis.innerHTML = "";
      var p = el("p", "wsa-sort__hinweis-start");
      var grob = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      p.appendChild(el("span", "wsa-sort__hinweis-bild", '<svg class="wsa-bild" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle class="f" cx="12" cy="16.9" r="1"/></svg>'));
      p.appendChild(document.createTextNode((grob ? "" : "Tastatur: Tasten 1 bis " + felder.length + ". ") + "Passt eine Karte nicht ganz, steht hier eine Frage, die weiterhilft."));
      hinweis.appendChild(p);
    }

    function andeutungStarten() {
      andeutungOffen = false;
      if (ruhig()) { return; }
      andeutungTimer.push(spaeter(900, function () {
        if (!karte || phase !== "karte" || busy || zug) { return; }
        var ziel = boxen[felder[0].id];
        var kr = karte.getBoundingClientRect(), br = ziel.getBoundingClientRect();
        karte.style.setProperty("--ax", ((br.left + br.width / 2 - (kr.left + kr.width / 2)) * 0.32) + "px");
        karte.style.setProperty("--ay", ((br.top + br.height / 2 - (kr.top + kr.height / 2)) * 0.32) + "px");
        karte.classList.add("wsa-kk--andeutung");
        andeutungTimer.push(window.setTimeout(function () { ziel.classList.add("wsa-box--andeutung"); }, 450));
        andeutungTimer.push(window.setTimeout(function () { ziel.classList.remove("wsa-box--andeutung"); }, 1150));
        andeutungTimer.push(window.setTimeout(function () { if (karte) { karte.classList.remove("wsa-kk--andeutung"); } }, 1650));
      }));
    }
    function andeutungStopp() {
      andeutungOffen = false;
      andeutungTimer.forEach(function (t) { clearTimeout(t); });
      andeutungTimer = [];
      if (karte) { karte.classList.remove("wsa-kk--andeutung"); }
      Object.keys(boxen).forEach(function (id) { boxen[id].classList.remove("wsa-box--andeutung"); });
    }

    /* Ziehen: Die Karte wird beim Aufnehmen kleiner (0,62) und bleibt mit der Greifstelle am Zeiger,
       damit man das Feld darunter lesen kann. Lage in k._tx, k._ty, k._s für den Flug ins Feld. */
    function lage(k, tx, ty, s, dreh) {
      k._tx = tx; k._ty = ty; k._s = s;
      k.style.transform = "translate3d(" + tx + "px," + ty + "px,0) rotate(" + (dreh || 0) + "deg) scale(" + s + ")";
    }
    function karteEreignisse(k) {
      var raf = 0;
      function zeigen() {
        if (!zug) { return; }
        var t = Math.min(1, (performance.now() - zug.t0) / 180);
        var sk = 1 - 0.38 * weich(ruhig() ? 1 : t);
        lage(k, zug.dx + zug.ox * (1 - sk), zug.dy + zug.oy * (1 - sk), sk, begrenzen(zug.dx / 40, -4, 4));
        if (t < 1) { raf = requestAnimationFrame(zeigen); }
      }
      k.addEventListener("pointerdown", function (ev) {
        if (busy || phase !== "karte" || k !== karte) { return; }
        if (ev.pointerType === "mouse" && ev.button !== 0) { return; }
        andeutungStopp();
        var kr = k.getBoundingClientRect();
        zug = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dx: 0, dy: 0, ueber: null,
          ox: ev.clientX - (kr.left + kr.width / 2), oy: ev.clientY - (kr.top + kr.height / 2), t0: performance.now() };
        try { k.setPointerCapture(ev.pointerId); } catch (_) {}
        k.classList.remove("wsa-kk--feder");
        k.classList.add("wsa-kk--zieht");
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(zeigen);
      });
      k.addEventListener("pointermove", function (ev) {
        if (!zug || ev.pointerId !== zug.id) { return; }
        zug.dx = ev.clientX - zug.x0;
        zug.dy = ev.clientY - zug.y0;
        zeigen();
        var treffer = null;
        Object.keys(boxen).forEach(function (id) {
          var r = boxen[id].getBoundingClientRect();
          if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) { treffer = id; }
        });
        if (treffer !== zug.ueber) {
          if (zug.ueber) { boxen[zug.ueber].classList.remove("wsa-box--ueber"); }
          if (treffer) { boxen[treffer].classList.add("wsa-box--ueber"); }
          zug.ueber = treffer;
        }
      });
      function los(ev, abbruch) {
        if (!zug || ev.pointerId !== zug.id) { return; }
        var z = zug;
        zug = null;
        cancelAnimationFrame(raf);
        try { k.releasePointerCapture(z.id); } catch (_) {}
        k.classList.remove("wsa-kk--zieht");
        if (z.ueber) { boxen[z.ueber].classList.remove("wsa-box--ueber"); }
        if (!abbruch && z.ueber) { ablegen(z.ueber, true); } else { federn(); }
      }
      k.addEventListener("pointerup", function (ev) { los(ev, false); });
      k.addEventListener("pointercancel", function (ev) { los(ev, true); });
      k.addEventListener("lostpointercapture", function (ev) { if (zug && ev.pointerId === zug.id) { los(ev, false); } });
      k.addEventListener("keydown", function (ev) {
        if (ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
        var n = parseInt(ev.key, 10);
        if (n >= 1 && n <= felder.length) { ev.preventDefault(); ablegen(felder[n - 1].id, false); return; }
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") { ev.preventDefault(); fokus(boxen[felder[0].id]); }
      });
    }
    function federn() {
      if (!karte) { return; }
      var k = karte;
      k.classList.add("wsa-kk--feder");
      k._tx = 0; k._ty = 0; k._s = 1;
      k.style.transform = "";
      spaeter(540, function () { k.classList.remove("wsa-kk--feder"); });
    }
    function boxTasten(ev) {
      var liste = felder.map(function (f) { return boxen[f.id]; });
      var i = liste.indexOf(ev.currentTarget), spalten = window.innerWidth > 760 || felder.length < 3 ? 2 : 2;
      var ziel = -1;
      if (ev.key === "ArrowRight") { ziel = i + 1; }
      if (ev.key === "ArrowLeft") { ziel = i - 1; }
      if (ev.key === "ArrowDown") { ziel = i + spalten; }
      if (ev.key === "ArrowUp") { ziel = i - spalten; }
      if (ev.key === "Escape" && karte) { ev.preventDefault(); fokus(karte); return; }
      var n = parseInt(ev.key, 10);
      if (n >= 1 && n <= felder.length) { ev.preventDefault(); ablegen(felder[n - 1].id, false); return; }
      if (ziel >= 0 && ziel < liste.length) { ev.preventDefault(); fokus(liste[ziel]); }
    }

    function ablegen(id, ausZug) {
      if (busy || phase !== "karte" || !karte || !aktuell) { return; }
      andeutungStopp();
      busy = true;
      var k = karte, f = feldNach[id], box = boxen[id], passt = id === aktuell.k.ziel;
      /* Mitte der Karte ohne Verschiebung, daraus der Weg ins Feld (echte Rechtecke) */
      var kr = k.getBoundingClientRect(), tx0 = k._tx || 0, ty0 = k._ty || 0;
      var bx = kr.left + kr.width / 2 - tx0, by = kr.top + kr.height / 2 - ty0;
      var ablage = box.querySelector(".wsa-box__ablage"), ab = ablage.getBoundingClientRect();
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      var n = ablage.children.length, cw = 2.4 * rem, ch = 3.1 * rem;
      var zx = ab.left + n * 1.7 * rem + cw / 2, zy = ab.bottom - ch / 2;
      if (passt) {
        /* Text blendet aus, die Karte landet als kleine Karte im Fächer des Feldes */
        var sk = cw / (k.offsetWidth || 300);
        requestAnimationFrame(function () {
          k.classList.add("wsa-kk--flug", "wsa-kk--landet");
          lage(k, zx - bx, zy - by, sk, (n - 1) * 3);
        });
        spaeter(420, function () {
          box.classList.remove("wsa-box--passt");
          void box.offsetWidth;
          box.classList.add("wsa-box--passt");
          spaeter(1100, function () { box.classList.remove("wsa-box--passt"); });
          var chip = el("span", "wsa-chip" + (ruhig() ? "" : " wsa-chip--still"));
          chip.style.setProperty("--i", n);
          chip.appendChild(el("i", "wsa-chip__streifen"));
          chip.appendChild(bild(aktuell.k.bild));
          ablage.appendChild(chip);
          if (k.parentNode) { k.parentNode.removeChild(k); }
          karte = null;
          Object.keys(boxen).forEach(function (x) { boxen[x].classList.remove("wsa-box--tipp", "wsa-box--zeig"); });
          rueckZeigen(aktuell, f);
        });
      } else {
        /* Karte stößt kurz an das Feld und federt zurück an ihren Platz */
        var mx = box.getBoundingClientRect();
        k.classList.add("wsa-kk--flug");
        lage(k, (mx.left + mx.width / 2 - bx) * 0.5, (mx.top + mx.height / 2 - by) * 0.5, 0.7, 0);
        aktuell.versuche++;
        spaeter(260, function () {
          box.classList.remove("wsa-box--nicht");
          void box.offsetWidth;
          box.classList.add("wsa-box--nicht");
          spaeter(900, function () { box.classList.remove("wsa-box--nicht"); });
          k.classList.remove("wsa-kk--flug");
          federn();
          hinweisZeigen(aktuell, f);
          spaeter(540, function () { busy = false; fokus(k); });
        });
      }
    }

    function hinweisZeigen(a, gewaehlt) {
      var richtig = feldNach[a.k.ziel];
      hinweis.className = "wsa-sort__hinweis wsa-sort__hinweis--nicht";
      hinweis.innerHTML = "";
      hinweis.appendChild(urteil(false));
      var p = el("p");
      p.innerHTML = richtig.tipp || "";
      if (a.versuche >= 2) {
        var st = el("strong");
        st.textContent = " Sie gehört zu „" + richtig.titel + "“.";
        p.appendChild(st);
        var rb = boxen[richtig.id];
        rb.classList.add("wsa-box--tipp");
        rb.classList.remove("wsa-box--zeig"); void rb.offsetWidth; rb.classList.add("wsa-box--zeig");
      }
      hinweis.appendChild(p);
      ansagen(WORT_NICHT + ": „" + gewaehlt.titel + "“. " + p.textContent);
    }

    function rueckZeigen(a, f) {
      phase = "rueck";
      rueck.innerHTML = "";
      rueck.appendChild(urteil(true, true));
      var z = el("p", "wsa-einordnung-zeile");
      z.innerHTML = "<span>Gehört zu:</span> ";
      var st = el("strong"); st.textContent = f.titel;
      z.appendChild(st);
      rueck.appendChild(z);
      var t = el("div", "wsa-erkl-text", a.k.erkl);
      rueck.appendChild(t);
      rueck.appendChild(kapZeile(a.k.kapitel));
      var b = el("button", "wsa-knopf");
      b.type = "button";
      b.textContent = deck.length ? "Nächste Karte" : "Zum Schluss";
      b.appendChild(bild("weiter"));
      b.addEventListener("click", function () {
        if (phase !== "rueck") { return; }
        phase = "wechsel";
        rueck.classList.remove("wsa-sort__rueck--da");
        rueck.setAttribute("aria-hidden", "true");
        spaeter(140, function () { platz.parentNode.classList.remove("wsa-sort__quelle--rueck"); naechste(false); });
      });
      rueck.appendChild(b);
      rueck.removeAttribute("aria-hidden");
      platz.parentNode.classList.add("wsa-sort__quelle--rueck");
      hinweis.className = "wsa-sort__hinweis";
      hinweis.innerHTML = "";
      requestAnimationFrame(function () { rueck.classList.add("wsa-sort__rueck--da"); });
      ansagen(WORT_PASST + ". Gehört zu: " + f.titel + ". " + textAus(a.k.erkl));
      begriffe(t);
      spaeter(320, function () { busy = false; fokus(b); });
    }

    window.addEventListener("resize", function () {
      if (zug && karte) {
        if (zug.ueber) { boxen[zug.ueber].classList.remove("wsa-box--ueber"); }
        zug = null; karte.classList.remove("wsa-kk--zieht"); federn();
      }
    });
    /* Ziffern 1 bis 4 auch ohne Fokus in der Bühne (Karte und Felder fangen sie selbst ab) */
    document.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented || !karte || phase !== "karte") { return; }
      if (ev.target && ev.target.closest && ev.target.closest(".wsa-kk, .wsa-box")) { return; }
      if (!sindWirDran(ev)) { return; }
      var n = parseInt(ev.key, 10);
      if (n >= 1 && n <= felder.length) { ev.preventDefault(); ablegen(felder[n - 1].id, false); }
    });

    start();
  }

  /* ===================================================================
     Workshop 03: Kurven-Bühne
     Jede Situation (.wsa-szene) beschreibt im Attribut data-kurven, was zu sehen ist:
       "rolle typ werte… [bewegt] [unsichtbar]; …"
       rolle: prior, vorher, daten, posterior, quote, vorhersage, neu, nachher, schritte
       typ:   normal m s · beta a b · flach · balken wert · histo muster · punkte x1 x2 …
     Die Antworten (.wsa-wahl-q) tragen in data-ziel die Form, die das bewegte Element
     annimmt („normal 6.12 0.49“, „balken 16.7“, „histo passend“), die passende zusätzlich
     data-passt="ja". data-flaeche="a b" färbt nach der passenden Wahl das Intervall ein.
     =================================================================== */
  var NAMEN = {
    prior: "Prior", vorher: "Vorher", daten: "Likelihood", posterior: "Posterior", quote: "Dein Wissen",
    vorhersage: "Vorhersage", neu: "Neu", nachher: "Nach dem Alarm", schritte: "Histogramm der Schritte", punkte: "Messwerte"
  };
  var FUELLUNG = { posterior: 1, quote: 1, vorhersage: 1 };

  function formLesen(teile) {
    var typ = teile[0], z = teile.slice(1).map(parseFloat);
    if (typ === "normal") { return { typ: "normal", m: z[0], s: z[1] }; }
    if (typ === "beta") { return { typ: "beta", a: z[0], b: z[1] }; }
    if (typ === "flach") { return { typ: "flach" }; }
    if (typ === "balken") { return { typ: "balken", v: z[0] }; }
    if (typ === "histo") { return { typ: "histo", muster: teile[1] || "leer" }; }
    if (typ === "punkte") { return { typ: "punkte", werte: z }; }
    return { typ: "leer" };
  }
  function szeneLesen(d) {
    var achse = (d.getAttribute("data-achse") || "0 10 2").split(/\s+/);
    var y = (d.getAttribute("data-y") || "dichte 1").split(/\s+/);
    var namen = {};
    (d.getAttribute("data-namen") || "").split("|").forEach(function (t) {
      var i = t.indexOf(":");
      if (i > 0) { namen[t.slice(0, i).trim()] = t.slice(i + 1).trim(); }
    });
    var elemente = (d.getAttribute("data-kurven") || "").split(";").map(function (t) {
      var teile = t.trim().split(/\s+/).filter(Boolean);
      if (!teile.length) { return null; }
      var flags = teile.filter(function (x) { return x === "bewegt" || x === "unsichtbar"; });
      teile = teile.filter(function (x) { return x !== "bewegt" && x !== "unsichtbar"; });
      return { rolle: teile[0], form: formLesen(teile.slice(1)), bewegt: flags.indexOf("bewegt") >= 0, deck: flags.indexOf("unsichtbar") >= 0 ? 0 : 1 };
    }).filter(Boolean);
    var ps = alle(":scope > p", d);
    var schluss = ps[ps.length - 1] ? ps[ps.length - 1].cloneNode(true) : el("p");
    var ein = schluss.querySelector(".wsa-einordnung");
    if (ein) { ein.parentNode.removeChild(ein); }
    var kap = schluss.querySelector(".wsa-kap");
    if (kap) { kap.parentNode.removeChild(kap); }
    var wahlen = alle("li", d).map(function (li) {
      var w = li.querySelector(".wsa-wahl-q");
      var h = li.querySelector(".wsa-hinweis");
      var ziel = w && w.getAttribute("data-ziel");
      return {
        text: w ? w.innerHTML.trim() : li.innerHTML,
        textRein: w ? w.textContent.replace(/\s+/g, " ").trim() : "",
        passt: !!(w && w.getAttribute("data-passt") === "ja"),
        ziel: ziel ? formLesen(ziel.trim().split(/\s+/)) : null,
        hinweis: h ? h.innerHTML.trim() : ""
      };
    });
    var fl = (d.getAttribute("data-flaeche") || "").split(/\s+/).map(parseFloat).filter(function (x) { return !isNaN(x); });
    return {
      kapitel: d.getAttribute("data-kapitel") || "",
      thema: d.getAttribute("data-thema") || "",
      bild: d.getAttribute("data-bild") || "kurve",
      achse: { min: parseFloat(achse[0]), max: parseFloat(achse[1]), schritt: parseFloat(achse[2] || 1) },
      einheit: d.getAttribute("data-einheit") || "",
      prozent: (d.getAttribute("data-achse") || "") === "prozent",
      y: { art: y[0], max: parseFloat(y[1] || (y[0] === "spitze" ? 1.12 : 1)) },
      namen: namen,
      elemente: elemente,
      frage: ps[0] ? ps[0].innerHTML.trim() : "",
      wahlen: wahlen,
      erkl: schluss.innerHTML.trim(),
      flaeche: fl.length === 2 ? fl : null
    };
  }

  /* Werte einer Form an der Stelle x. „spitze“: jede Kurve hat ihren Gipfel bei 1. */
  function lgam(z) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var x = z, y = z, t = x + 5.5, s = 1.000000000190015;
    t -= (x + 0.5) * Math.log(t);
    for (var j = 0; j < 6; j++) { s += c[j] / ++y; }
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function formWert(f, x, sz) {
    var spitze = sz.y.art === "spitze";
    if (f.typ === "normal") {
      var z = (x - f.m) / f.s, g = Math.exp(-0.5 * z * z);
      return spitze ? g : g / (f.s * 2.5066282746310005);
    }
    if (f.typ === "beta") {
      var p = sz.prozent || sz.achse.max > 1.5 ? x / 100 : x;
      if (p <= 0 || p >= 1) { return 0; }
      var lg = (f.a - 1) * Math.log(p) + (f.b - 1) * Math.log(1 - p);
      if (spitze) {
        var mo = begrenzen((f.a - 1) / (f.a + f.b - 2), 1e-6, 1 - 1e-6);
        return Math.exp(lg - ((f.a - 1) * Math.log(mo) + (f.b - 1) * Math.log(1 - mo)));
      }
      return Math.exp(lg - (lgam(f.a) + lgam(f.b) - lgam(f.a + f.b))) / 100;
    }
    if (f.typ === "flach") { return spitze ? 0.5 : 1 / (sz.achse.max - sz.achse.min); }
    if (f.typ === "mix") { return (1 - f.t) * formWert(f.a, x, sz) + f.t * formWert(f.b, x, sz); }
    return 0;
  }
  /* Säulen des Histogramms (Dichte je Säule) */
  var HISTO_BREITE = 0.25;
  function histoHoehen(muster, sz, bezug) {
    var n = Math.round((sz.achse.max - sz.achse.min) / HISTO_BREITE), h = [];
    var seed = 7;
    function zufall() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < n; i++) {
      var mitte = sz.achse.min + (i + 0.5) * HISTO_BREITE;
      if (muster === "passend") { h.push(formWert(bezug, mitte, sz) * (1 + (zufall() - 0.5) * 0.12)); }
      else if (muster === "turm") { h.push(Math.abs(mitte - bezug.m) < HISTO_BREITE / 2 ? sz.y.max * 1.2 : 0); }
      else if (muster === "flach") { h.push(1 / (sz.achse.max - sz.achse.min)); }
      else { h.push(0); }
    }
    return h;
  }
  /* Zwischenform zweier Formen (t darf leicht über 1 schwingen) */
  function formMisch(a, b, t, sz, bezug) {
    if (a.typ === "normal" && b.typ === "normal") {
      return { typ: "normal", m: zw(a.m, b.m, t), s: Math.exp(zw(Math.log(a.s), Math.log(b.s), t)) };
    }
    if (a.typ === "beta" && b.typ === "beta") {
      var ka = a.a + a.b - 2, kb = b.a + b.b - 2;
      var ma = (a.a - 1) / ka, mb = (b.a - 1) / kb;
      var mo = begrenzen(zw(ma, mb, t), 0.001, 0.999), k = Math.exp(zw(Math.log(ka), Math.log(kb), t));
      return { typ: "beta", a: mo * k + 1, b: (1 - mo) * k + 1 };
    }
    if (a.typ === "balken" && b.typ === "balken") { return { typ: "balken", v: zw(a.v, b.v, t) }; }
    if (a.typ === "histo" && b.typ === "histo") {
      var ha = a.hoehen || histoHoehen(a.muster, sz, bezug), hb = b.hoehen || histoHoehen(b.muster, sz, bezug), n = ha.length;
      var tt = begrenzen(t, 0, 1.2);
      return { typ: "histo", hoehen: ha.map(function (x, i) {
        var ti = begrenzen((tt * (1 + 0.45) - 0.45 * i / n), 0, 1.1);
        return Math.max(0, zw(x, hb[i], ti));
      }) };
    }
    if (a.typ === "punkte") { return b; }
    return { typ: "mix", a: a, b: b, t: begrenzen(t, 0, 1) };
  }
  function zustandMisch(von, nach, t, sz) {
    var bezug = null;
    nach.forEach(function (e) { if (e.form.typ === "normal" && (e.rolle === "posterior")) { bezug = e.form; } });
    return nach.map(function (e, i) {
      var a = von[i];
      return { rolle: e.rolle, bewegt: e.bewegt, deck: begrenzen(zw(a.deck, e.deck, Math.min(1, t * 1.6)), 0, 1), form: formMisch(a.form, e.form, t, sz, bezug) };
    });
  }

  /* Zeichnen: der ganze Plot je Bild neu, das sind nur wenige Elemente */
  function plot(svg, sz, zustand, extra, mini) {
    var w = svg.clientWidth || svg.getBoundingClientRect().width, h = svg.clientHeight || svg.getBoundingClientRect().height;
    if (!w || !h) { return; }
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg._wsaB = w; svg._wsaH = h;
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    extra = extra || {};
    var balken = zustand.some(function (e) { return e.form.typ === "balken"; });
    var pl = mini ? 3 : (balken ? 46 : 30), pr = mini ? 3 : 14, pt = mini ? 3 : 14, pb = mini ? 3 : (balken ? 46 : 44);
    var x0 = sz.achse.min, x1 = sz.achse.max, ymax = balken ? 100 : sz.y.max;
    var wachsen = extra.wachsen == null ? 1 : extra.wachsen;
    function X(x) { return pl + (x - x0) / (x1 - x0) * (w - pl - pr); }
    function Y(v) { return h - pb - Math.min(v * wachsen, ymax * 1.04) / ymax * (h - pt - pb); }
    function YA(v) { return h - pb - v / ymax * (h - pt - pb); }
    var basis = h - pb;
    var clipId = "wsa-c" + Math.random().toString(36).slice(2, 8);
    var defs = sv("defs", null, svg);
    var cp = sv("clipPath", { id: clipId }, defs);
    sv("rect", { x: pl - 2, y: pt - 6, width: w - pl - pr + 4, height: h - pt - pb + 6 }, cp);

    /* Achsen */
    if (!mini) {
      if (balken) {
        [0, 25, 50, 75, 100].forEach(function (v) {
          sv("line", { "class": v ? "gitter" : "achse", x1: pl, x2: w - pr, y1: YA(v), y2: YA(v) }, svg);
          var t = sv("text", { x: pl - 8, y: YA(v) + 4, "text-anchor": "end" }, svg);
          t.textContent = v + " %";
        });
      } else {
        sv("line", { "class": "achse", x1: pl, x2: w - pr, y1: basis, y2: basis }, svg);
        var st = sz.achse.schritt, erst = Math.ceil(x0 / st - 1e-9) * st;
        var platzJeTick = (w - pl - pr) / ((x1 - x0) / st);
        var jede = platzJeTick < 26 ? 2 : 1, n = 0;
        for (var v = erst; v <= x1 + 1e-9; v += st) {
          sv("line", { "class": "tick", x1: X(v), x2: X(v), y1: basis, y2: basis + 5 }, svg);
          if (n++ % jede === 0) {
            var tt = sv("text", { x: X(v), y: basis + 19, "text-anchor": "middle" }, svg);
            tt.textContent = zahl(v, Math.abs(v - Math.round(v)) > 1e-9 ? 1 : 0) + (sz.prozent ? "" : "");
          }
        }
        var ti = sv("text", { "class": "achsentitel", x: pl + (w - pl - pr) / 2, y: h - 6, "text-anchor": "middle" }, svg);
        ti.textContent = sz.einheit;
        var yt = sv("text", { "class": "achsentitel", x: 0, y: 0, transform: "translate(" + 16 + "," + (pt + (h - pt - pb) / 2) + ") rotate(-90)", "text-anchor": "middle" }, svg);
        yt.textContent = "Plausibilität";
      }
    } else {
      sv("line", { "class": "grundlinie", x1: 0, x2: w, y1: basis + 0.5, y2: basis + 0.5 }, svg);
    }

    var g = sv("g", { "clip-path": "url(#" + clipId + ")" }, svg);
    var N = mini ? 60 : 160;
    function pfad(f) {
      var d = "", xs = [];
      for (var i = 0; i <= N; i++) {
        var x = x0 + (x1 - x0) * i / N;
        xs.push([X(x), Y(formWert(f, x, sz))]);
      }
      xs.forEach(function (p, i) { d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); });
      return { linie: d, flaeche: d + "L" + X(x1).toFixed(1) + " " + basis + "L" + X(x0).toFixed(1) + " " + basis + "Z" };
    }

    /* 1. Säulen (Histogramm) */
    zustand.forEach(function (e) {
      if (e.form.typ !== "histo") { return; }
      var bez = null;
      zustand.forEach(function (q) { if (q.rolle === "posterior" && q.form.typ === "normal") { bez = q.form; } });
      var hh = e.form.hoehen || histoHoehen(e.form.muster, sz, bez);
      hh.forEach(function (v, i) {
        if (v <= 0) { return; }
        var a = x0 + i * HISTO_BREITE;
        var y = Y(v);
        sv("rect", { "class": "wsa-saeule" + (e.leise && mini ? " leise" : ""), x: X(a), y: y, width: Math.max(0.5, X(a + HISTO_BREITE) - X(a)), height: Math.max(0, basis - y), opacity: e.deck }, g);
      });
    });
    /* 2. Flächen und Linien der Kurven */
    zustand.forEach(function (e) {
      var f = e.form;
      if (["normal", "beta", "flach", "mix"].indexOf(f.typ) < 0 || e.deck <= 0.001) { return; }
      var p = pfad(f), leise = mini && e.leise ? " leise" : "";
      if (FUELLUNG[e.rolle] && !(mini && e.leise)) { sv("path", { "class": "wsa-f wsa-f--" + e.rolle, d: p.flaeche, opacity: e.deck }, g); }
      if (e.rolle === "posterior" && extra.flaeche && extra.u > 0) {
        var a = extra.flaeche[0], b = zw(extra.flaeche[0], extra.flaeche[1], extra.u), d = "";
        for (var i = 0; i <= 60; i++) {
          var x = a + (b - a) * i / 60;
          d += (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(formWert(f, x, sz)).toFixed(1);
        }
        d += "L" + X(b).toFixed(1) + " " + basis + "L" + X(a).toFixed(1) + " " + basis + "Z";
        sv("path", { "class": "wsa-f wsa-f--intervall", d: d }, g);
      }
      sv("path", { "class": "wsa-l wsa-l--" + e.rolle + leise, d: p.linie, opacity: e.deck }, g);
    });
    /* 3. Messwerte als Punkte auf der Achse */
    zustand.forEach(function (e) {
      if (e.form.typ !== "punkte") { return; }
      e.form.werte.forEach(function (v) { sv("circle", { "class": "wsa-punkt", cx: X(v), cy: basis - (mini ? 3 : 7), r: mini ? 2.6 : 5.5 }, svg); });
    });
    /* 4. Balken (Bayes-Theorem): zwei Säulen mit Wert darüber */
    var bl = zustand.filter(function (e) { return e.form.typ === "balken"; });
    if (bl.length) {
      var breite = Math.min(mini ? 18 : 96, (w - pl - pr) * 0.2);
      bl.forEach(function (e, i) {
        var cx = pl + (w - pl - pr) * (i === 0 ? 0.3 : 0.7);
        var v = Math.max(0, e.form.v), y = Y(v);
        if (!mini && e.deck < 1 && e.bewegt) {
          sv("rect", { "class": "wsa-balken-rahmen", x: cx - breite / 2, y: pt + 2, width: breite, height: basis - pt - 2, rx: 6 }, svg);
        }
        if (v > 0.01) {
          sv("rect", { "class": "wsa-balken--" + e.rolle + (mini && e.leise ? " leise" : ""), x: cx - breite / 2, y: y, width: breite, height: Math.max(0, basis - y), rx: mini ? 2 : 5, opacity: Math.max(e.deck, mini ? 1 : 0) }, svg);
        }
        if (!mini) {
          var lab = sv("text", { "class": "achsentitel", x: cx, y: basis + 20, "text-anchor": "middle" }, svg);
          lab.textContent = sz.namen[e.rolle] || NAMEN[e.rolle] || e.rolle;
          var wt = sv("text", { "class": "wert" + (e.bewegt && !extra.zeigeWert ? " wert--leise" : ""), x: cx, y: Math.min(y, basis) - 8, "text-anchor": "middle" }, svg);
          wt.textContent = e.bewegt && !extra.zeigeWert ? "?" : zahl(v, v < 10 && Math.abs(v - Math.round(v)) > 0.05 ? 1 : (Math.abs(v - Math.round(v)) > 0.05 ? 1 : 0)) + " %";
        }
      });
    }
    /* 5. Gipfel des bewegten Elements nach der passenden Wahl: Punkt mit Wert */
    if (!mini && extra.gipfel > 0) {
      zustand.forEach(function (e) {
        if (!e.bewegt) { return; }
        var f = e.form, gx = null, txt = "";
        if (f.typ === "normal") { gx = f.m; txt = zahl(f.m, 1); }
        if (f.typ === "beta") { gx = 100 * (f.a - 1) / (f.a + f.b - 2); txt = zahl(gx, 0) + " %"; }
        if (gx == null) { return; }
        var gy = Y(formWert(f, gx, sz)), k = extra.gipfel, bw = txt.length * 7.5 + 16;
        var hoch = gy;
        zustand.forEach(function (q) {
          if (q.deck > 0.05 && ["normal", "beta", "flach", "mix"].indexOf(q.form.typ) >= 0) {
            for (var dx = -bw / 2; dx <= bw / 2; dx += 4) {
              var xx = x0 + (X(gx) + dx - pl) / (w - pl - pr) * (x1 - x0);
              hoch = Math.min(hoch, Y(formWert(q.form, xx, sz)));
            }
          }
        });
        var oben = Math.max(pt + 2, hoch - 32);
        var g2 = sv("g", { "class": "wsa-gipfel", opacity: Math.min(1, k) }, svg);
        sv("circle", { "class": "wsa-gipfel__punkt", cx: X(gx), cy: gy, r: 5.5 * k }, g2);
        sv("rect", { "class": "wsa-schild", x: X(gx) - bw / 2, y: oben, width: bw, height: 22, rx: 11 }, g2);
        var tt = sv("text", { "class": "wsa-schild-text", x: X(gx), y: oben + 15.5, "text-anchor": "middle" }, g2);
        tt.textContent = txt;
      });
    }
    /* 6. Grenzen des Intervalls */
    if (!mini && extra.flaeche && extra.u >= 1) {
      extra.flaeche.forEach(function (v, n) {
        var xv = X(v), txt = zahl(v, 1), bw = 40, by = pt + 4;
        sv("line", { "class": "wsa-grenze", x1: xv, x2: xv, y1: by + 22, y2: basis }, svg);
        sv("rect", { "class": "wsa-schild", x: xv - bw / 2 + (n ? 6 : -6), y: by, width: bw, height: 22, rx: 11 }, svg);
        var t = sv("text", { "class": "wsa-schild-text", x: xv + (n ? 6 : -6), y: by + 15.5, "text-anchor": "middle" }, svg);
        t.textContent = txt;
      });
    }
  }

  function kurven() {
    var szenen = alle(".wsa-szene", quelle).map(szeneLesen);
    var reihe = [], i = 0, sz = null, zustand = null, startZustand = null, extra = {}, stopp = null;
    var busy = false, geloest = false, ersteSzene = true, wahlNr = 0;
    var links, frageBox, rueckBox, rechts, legende, bildBox, svg, wahlBox, wahlKnoepfe = [], minis = [];

    function start() {
      reihe = reihenfolge(szenen);
      i = 0; ersteSzene = true;
      wechseln(function () {
        var k = el("div", "wsa-kurv");
        links = el("div", "wsa-kurv__links");
        frageBox = el("div", "wsa-kurv__frage");
        rueckBox = el("div", "wsa-kurv__rueck");
        links.appendChild(frageBox); links.appendChild(rueckBox);
        rechts = el("div", "wsa-kurv__rechts");
        legende = el("div", "wsa-legende bp-no-tip");
        legende.setAttribute("aria-hidden", "true");
        bildBox = el("div", "wsa-kurv__bild");
        svg = sv("svg", { "class": "wsa-plot", role: "img" });
        bildBox.appendChild(svg);
        /* Das Bild misst sich beim Zeichnen. Ändert sich seine Größe danach (die Antworten
           darunter kommen erst später ins Layout, bei reduzierter Bewegung gibt es keine
           weiteren Bilder der Animation), wird es in der neuen Größe noch einmal gezeichnet. */
        if (window.ResizeObserver) {
          var roBild = 0;
          new window.ResizeObserver(function () {
            cancelAnimationFrame(roBild);
            roBild = requestAnimationFrame(function () {
              var b = svg.clientWidth, hh = svg.clientHeight;
              if (b && hh && (Math.abs(b - (svg._wsaB || 0)) > 0.5 || Math.abs(hh - (svg._wsaH || 0)) > 0.5)) { zeichnen(); }
            });
          }).observe(svg);
        }
        wahlBox = el("div", "wsa-wahlen");
        wahlBox.setAttribute("role", "group");
        wahlBox.setAttribute("aria-label", "Antworten");
        rechts.appendChild(legende); rechts.appendChild(bildBox); rechts.appendChild(wahlBox);
        k.appendChild(links); k.appendChild(rechts);
        buehne.appendChild(k);
        szeneZeigen();
      });
    }

    function kopie(z) { return z.map(function (e) { return { rolle: e.rolle, bewegt: e.bewegt, deck: e.deck, form: e.form, leise: e.leise }; }); }
    function zielZustand(w) {
      return startZustand.map(function (e) {
        if (!e.bewegt || !w.ziel) { return { rolle: e.rolle, bewegt: e.bewegt, deck: e.deck, form: e.form }; }
        return { rolle: e.rolle, bewegt: true, deck: 1, form: w.ziel };
      });
    }
    function zeichnen() { if (svg && sz) { plot(svg, sz, zustand, extra, false); } }
    function bewegen(nach, dauer, kurve, fertig) {
      if (stopp) { stopp(); }
      var von = kopie(zustand);
      stopp = animiere(dauer, kurve, function (t) {
        zustand = zustandMisch(von, nach, t, sz);
        zeichnen();
      }, function () { zustand = kopie(nach); zeichnen(); stopp = null; if (fertig) { fertig(); } });
    }

    /* nicht zu sehen: unsichtbar oder genau unter dem bewegten Element versteckt */
    function verdeckt(e) {
      if (e.deck === 0) { return true; }
      if (e.bewegt) { return false; }
      var f = JSON.stringify(e.form);
      return sz.elemente.some(function (q) { return q.bewegt && q.deck > 0 && JSON.stringify(q.form) === f; });
    }
    function legendeAus() {
      alle(".wsa-leg", legende).forEach(function (l) {
        var e = sz.elemente.filter(function (q) { return q.rolle === l.getAttribute("data-rolle"); })[0];
        l.classList.toggle("wsa-leg--aus", !!(e && verdeckt(e)));
      });
    }
    function legendeZeigen() {
      legende.innerHTML = "";
      sz.elemente.forEach(function (e) {
        if (e.form.typ === "balken") { return; }
        var name = sz.namen[e.rolle] || NAMEN[e.rolle];
        if (!name) { return; }
        var it = el("span", "wsa-leg" + (verdeckt(e) ? " wsa-leg--aus" : ""));
        it.setAttribute("data-rolle", e.rolle);
        var s = sv("svg", { viewBox: "0 0 26 12", "aria-hidden": "true" });
        if (e.form.typ === "punkte") { sv("circle", { "class": "wsa-punkt", cx: 13, cy: 6, r: 4.5 }, s); }
        else if (e.form.typ === "histo") { sv("rect", { "class": "wsa-saeule", x: 6, y: 1, width: 6, height: 10 }, s); sv("rect", { "class": "wsa-saeule", x: 12, y: 4, width: 6, height: 7 }, s); }
        else { sv("line", { "class": "wsa-l wsa-l--" + e.rolle, x1: 1, x2: 25, y1: 6, y2: 6 }, s); }
        it.appendChild(s);
        it.appendChild(document.createTextNode(name));
        legende.appendChild(it);
      });
    }
    function beschreibung() {
      var teile = sz.elemente.filter(function (e) { return e.deck > 0 && e.form.typ !== "punkte"; }).map(function (e) {
        var n = sz.namen[e.rolle] || NAMEN[e.rolle];
        if (e.form.typ === "normal") { return n + ": Mitte " + zahl(e.form.m, 1) + ", SD " + zahl(e.form.s, 1); }
        if (e.form.typ === "balken") { return n + ": " + zahl(e.form.v, 1) + " %"; }
        return n;
      });
      svg.setAttribute("aria-label", "Bild: " + teile.join("; "));
    }

    function szeneZeigen() {
      sz = reihe[i];
      geloest = false; busy = false; extra = {};
      startZustand = sz.elemente.map(function (e) { return { rolle: e.rolle, bewegt: e.bewegt, deck: e.deck, form: e.form }; });
      zustand = kopie(startZustand);
      /* Frage */
      frageBox.innerHTML = "";
      var th = el("p", "wsa-kurv__thema bp-no-tip");
      th.appendChild(bild(sz.bild));
      th.appendChild(document.createTextNode(sz.thema));
      frageBox.appendChild(th);
      var fr = el("p", "wsa-kurv__text", sz.frage);
      fr.id = "wsa-frage-" + i;
      frageBox.appendChild(fr);
      begriffe(fr);
      /* Rückmeldung leer */
      rueckLeer();
      /* Bild und Legende */
      legendeZeigen();
      beschreibung();
      extra = { wachsen: 0 };
      if (stopp) { stopp(); }
      stopp = animiere(520, weich, function (t) { extra.wachsen = t; zeichnen(); }, function () { extra = {}; zeichnen(); stopp = null; });
      /* Antworten */
      wahlBox.innerHTML = "";
      wahlBox.setAttribute("aria-labelledby", fr.id);
      wahlKnoepfe = []; minis = [];
      var satz = sz.wahlen.every(function (w) { return !w.ziel; });
      /* Reihenfolge der Antworten je Situation mischen, sonst steht die passende oft vorn */
      sz.wl = mischen(sz.wahlen.slice());
      wahlBox.classList.toggle("wsa-wahlen--satz", satz);
      rechts.classList.toggle("wsa-kurv__rechts--satz", satz);
      sz.wl.forEach(function (w, n) {
        var b = el("button", "wsa-wahl" + (satz ? " wsa-wahl--satz" : ""));
        b.type = "button";
        if (w.ziel) {
          var bb = el("span", "wsa-wahl__bild");
          bb.setAttribute("aria-hidden", "true");
          var ms = sv("svg", { "class": "wsa-plot wsa-plot--mini", "aria-hidden": "true", focusable: "false" });
          bb.appendChild(ms);
          b.appendChild(bb);
          minis.push({ svg: ms, w: w });
        }
        var t = el("span", "wsa-wahl__text", w.text);
        b.appendChild(t);
        var nr = el("span", "wsa-wahl__nr");
        nr.setAttribute("aria-hidden", "true");
        nr.textContent = String(n + 1);
        b.appendChild(nr);
        var mk = el("span", "wsa-wahl__marke");
        mk.setAttribute("aria-hidden", "true");
        b.appendChild(mk);
        var sr = el("span", "visually-hidden wsa-wahl__sr");
        b.appendChild(sr);
        b.addEventListener("click", function () { waehlen(n); });
        b.addEventListener("keydown", wahlTasten);
        wahlBox.appendChild(b);
        wahlKnoepfe.push(b);
      });
      requestAnimationFrame(minisZeichnen);
      var ersteSzeneJetzt = ersteSzene;
      if (ersteSzene && !neuGemischt) {
        if (!ruhig()) {
          spaeter(1100, function () {
            if (busy || geloest) { return; }
            wahlKnoepfe.forEach(function (b, n) {
              b.style.animationDelay = (n * 0.16) + "s";
              b.classList.add("wsa-wahl--andeutung");
              window.setTimeout(function () { b.classList.remove("wsa-wahl--andeutung"); b.style.animationDelay = ""; }, 950 + n * 160);
            });
          });
        }
      }
      ersteSzene = false;
      if (!ersteSzeneJetzt || neuGemischt) { fokus(wahlKnoepfe[0]); }
    }
    function minisZeichnen() {
      minis.forEach(function (m) {
        var z = startZustand.map(function (e) {
          if (e.bewegt) { return { rolle: e.rolle, bewegt: true, deck: 1, form: m.w.ziel }; }
          return { rolle: e.rolle, deck: e.deck, form: e.form, leise: true };
        }).filter(function (e) { return e.deck > 0; });
        plot(m.svg, sz, z, {}, true);
      });
    }
    function rueckLeer() {
      rueckBox.className = "wsa-kurv__rueck";
      rueckBox.innerHTML = "";
      var p = el("p", "wsa-kurv__leer");
      var bilder = sz.wahlen.some(function (w) { return w.ziel; });
      var balken = sz.elemente.some(function (e) { return e.form.typ === "balken"; });
      p.appendChild(bild(sz.bild, "wsa-bild wsa-kurv__leer-bild"));
      p.appendChild(document.createTextNode(!bilder ? "Wähle unter dem Bild den Satz, der passt." :
        "Wähle unter dem Bild die Antwort, die passt. " + (balken ? "Das Bild" : "Die Kurve") + " zeigt dir, was passiert."));
      rueckBox.appendChild(p);
    }
    function wahlTasten(ev) {
      var n = wahlKnoepfe.indexOf(ev.currentTarget), ziel = -1;
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") { ziel = (n + 1) % wahlKnoepfe.length; }
      if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") { ziel = (n - 1 + wahlKnoepfe.length) % wahlKnoepfe.length; }
      if (ziel >= 0) { ev.preventDefault(); fokus(wahlKnoepfe[ziel]); }
    }

    function waehlen(n) {
      if (busy || geloest) { return; }
      var w = sz.wl[n], b = wahlKnoepfe[n];
      if (b.getAttribute("aria-disabled") === "true") { return; }
      busy = true;
      var marke = ++wahlNr;
      wahlKnoepfe.forEach(function (x) { x.classList.remove("wsa-wahl--andeutung"); });
      b.classList.remove("wsa-wahl--nicht");
      b.querySelector(".wsa-wahl__marke").innerHTML = w.passt ? MARKE.ja : MARKE.nein;
      b.classList.add(w.passt ? "wsa-wahl--passt" : "wsa-wahl--nicht");
      b.querySelector(".wsa-wahl__sr").textContent = ", " + (w.passt ? WORT_PASST : WORT_NICHT).toLowerCase();
      var ziel = zielZustand(w);
      alle(".wsa-leg", legende).forEach(function (l) { l.classList.remove("wsa-leg--aus"); });
      if (w.passt) {
        geloest = true;
        wahlKnoepfe.forEach(function (x) { if (x !== b) { x.classList.add("wsa-wahl--still"); x.setAttribute("aria-disabled", "true"); } });
        b.setAttribute("aria-disabled", "true");
        rueckPasst(w);
        bewegen(ziel, w.ziel ? 900 : 10, feder, function () {
          extra.zeigeWert = true;
          bildBox.classList.remove("wsa-kurv__bild--passt"); void bildBox.offsetWidth; bildBox.classList.add("wsa-kurv__bild--passt");
          if (w.ziel && (w.ziel.typ === "normal" || w.ziel.typ === "beta")) {
            animiere(320, feder, function (t) { extra.gipfel = t; if (!stopp) { zeichnen(); } }, function () { extra.gipfel = 1; zeichnen(); });
          }
          if (sz.flaeche) {
            extra.flaeche = sz.flaeche;
            stopp = animiere(700, weich, function (t) { extra.u = t; zeichnen(); }, function () { extra.u = 1; zeichnen(); stopp = null; });
          } else { zeichnen(); }
          busy = false;
        });
        return;
      }
      rueckNicht(w);
      if (w.ziel) {
        /* die gewählte Idee kurz zeigen, dann zurückfedern */
        /* die gewählte Idee kurz zeigen, dann zurückgleiten; neu wählen geht schon nach der ersten Bewegung */
        bewegen(ziel, 800, feder, function () {
          busy = false;
          spaeter(650, function () {
            if (marke !== wahlNr || geloest) { return; }
            var zurueck = startZustand.map(function (e) { return { rolle: e.rolle, bewegt: e.bewegt, deck: e.deck, form: e.form }; });
            bewegen(zurueck, 650, weich, function () {
              if (!geloest && marke === wahlNr) { legendeAus(); }
            });
          });
        });
      } else {
        spaeter(300, function () { busy = false; });
      }
    }
    function rueckPasst(w) {
      rueckBox.className = "wsa-kurv__rueck wsa-kurv__rueck--passt";
      rueckBox.innerHTML = "";
      var inh = el("div", "wsa-kurv__rueck-inhalt");
      inh.appendChild(urteil(true, true));
      var t = el("div", "wsa-erkl-text", sz.erkl);
      inh.appendChild(t);
      inh.appendChild(kapZeile(sz.kapitel));
      var fuss = el("div", "wsa-kurv__rueck-fuss");
      var b = el("button", "wsa-knopf");
      b.type = "button";
      var letzte = i >= reihe.length - 1;
      b.textContent = letzte ? "Zum Schluss" : "Nächste Situation";
      b.appendChild(bild("weiter"));
      b.addEventListener("click", function () {
        if (letzte) { ende(start); return; }
        i++;
        frageBox.parentNode.parentNode.classList.add("wsa-kurv--wechsel");
        szeneZeigen();
      });
      fuss.appendChild(b);
      inh.appendChild(fuss);
      rueckBox.appendChild(inh);
      begriffe(t);
      ansagen(WORT_PASST + ": " + w.textRein + ". " + textAus(sz.erkl));
      spaeter(350, function () { fokus(b); });
    }
    function rueckNicht(w) {
      rueckBox.className = "wsa-kurv__rueck wsa-kurv__rueck--nicht";
      rueckBox.innerHTML = "";
      var inh = el("div", "wsa-kurv__rueck-inhalt");
      inh.appendChild(urteil(false, true));
      var t = el("div", "wsa-erkl-text", w.hinweis || "Schau noch einmal auf das Bild und wähle neu.");
      inh.appendChild(t);
      var p = el("p", "wsa-kap-zeile");
      p.textContent = "Wähle noch einmal.";
      inh.appendChild(p);
      rueckBox.appendChild(inh);
      begriffe(t);
      ansagen(WORT_NICHT + ": " + w.textRein + ". " + textAus(w.hinweis) + " Wähle noch einmal.");
    }

    /* Ziffern 1 bis 3 wählen eine Kachel, auch ohne Fokus in der Bühne */
    document.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented || !wahlKnoepfe.length || geloest) { return; }
      if (!sindWirDran(ev)) { return; }
      var n = parseInt(ev.key, 10);
      if (n >= 1 && n <= wahlKnoepfe.length) { ev.preventDefault(); fokus(wahlKnoepfe[n - 1]); waehlen(n - 1); }
    });
    /* Fenstergröße: Bild und kleine Bilder neu zeichnen, mitten in der Bewegung ebenso */
    var rz = 0;
    window.addEventListener("resize", function () {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(function () { zeichnen(); minisZeichnen(); });
    });

    start();
  }

  huelleBauen();
  if (ART === "sortieren") { sortieren(); }
  else if (ART === "kurven") { kurven(); }
  else { wischen(); }
  return { aus: function () { tot = true; } };
  }

  /* ===================================================================
     RAHMEN DES PARCOURS
     Helfer WSP.h, Anmeldung WSP.station(id, fn), Strecke mit Halten und Zug,
     Stationskopf, Bühne, Fuß mit Einsicht und Knöpfen, Einstieg, Schlussbild.
     =================================================================== */

  /* ---------- weitere Helfer für Stationen ---------- */
  function federwert(start, o) {
    o = o || {};
    var x = start, v = 0, z = start, raf = 0, zuletzt = 0;
    var k = o.steif || 170, c = o.daempf || 22, genau = o.genau || 0.0005;
    function bildF(t) {
      var dt = Math.min(0.032, (t - zuletzt) / 1000 || 0.016);
      zuletzt = t;
      v += (k * (z - x) - c * v) * dt;
      x += v * dt;
      if (Math.abs(z - x) < genau && Math.abs(v) < genau * 10) { x = z; v = 0; raf = 0; if (o.schritt) { o.schritt(x); } return; }
      if (o.schritt) { o.schritt(x); }
      raf = requestAnimationFrame(bildF);
    }
    return {
      ziel: function (n) {
        z = n;
        if (ruhig()) { x = z; v = 0; if (o.schritt) { o.schritt(x); } return; }
        if (!raf) { zuletzt = performance.now(); raf = requestAnimationFrame(bildF); }
      },
      setze: function (n) { x = z = n; v = 0; if (raf) { cancelAnimationFrame(raf); raf = 0; } },
      wert: function () { return x; },
      stopp: function () { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    };
  }

  /* Ziehen mit Maus, Finger und Stift. p = { x, y, dx, dy } relativ zu bezug (Vorgabe: nächstes svg, sonst das Element). */
  function ziehen(k, o) {
    o = o || {};
    var s = null;
    function bezug() { return o.bezug || (k.closest && k.closest("svg")) || k; }
    function P(ev) {
      var r = bezug().getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top, dx: s ? ev.clientX - s.x : 0, dy: s ? ev.clientY - s.y : 0 };
    }
    function ende(ev) {
      if (!s || (ev.pointerId != null && s.id != null && ev.pointerId !== s.id)) { return; }
      var p = P(ev);
      s = null;
      try { k.releasePointerCapture(ev.pointerId); } catch (_) {}
      if (o.ende) { o.ende(p, ev); }
    }
    try { k.style.touchAction = "none"; } catch (_) {}
    k.addEventListener("pointerdown", function (ev) {
      if (ev.button > 0 || s) { return; }
      s = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
      if (o.start && o.start(P(ev), ev) === false) { s = null; return; }
      try { k.setPointerCapture(ev.pointerId); } catch (_) {}
      ev.preventDefault();
      if (k.getAttribute && k.getAttribute("tabindex") != null) { fokus(k); }
    });
    k.addEventListener("pointermove", function (ev) {
      if (s && (s.id == null || ev.pointerId === s.id) && o.zug) { o.zug(P(ev), ev); }
    });
    k.addEventListener("pointerup", ende);
    k.addEventListener("pointercancel", ende);
    k.addEventListener("lostpointercapture", ende);
    /* touch-action wirkt in Chrome nur am <svg>, nicht an Formen darin: Solange ein Zug läuft,
       hält dieser Listener den Bildlauf an, sonst bricht der Browser den Zug mit pointercancel ab. */
    k.addEventListener("touchstart", function (ev) { if (s && ev.cancelable) { ev.preventDefault(); } }, { passive: false });
    k.addEventListener("touchmove", function (ev) { if (s && ev.cancelable) { ev.preventDefault(); } }, { passive: false });
  }

  /* Tastatur-Griff: macht aus einem Element einen fokussierbaren Schieber */
  function griff(k, o) {
    function neu() {
      var v = o.wert();
      k.setAttribute("aria-valuenow", v);
      if (o.text) { k.setAttribute("aria-valuetext", o.text(v)); }
    }
    k.setAttribute("tabindex", "0");
    k.setAttribute("role", "slider");
    if (o.name) { k.setAttribute("aria-label", o.name); }
    k.setAttribute("aria-valuemin", o.min);
    k.setAttribute("aria-valuemax", o.max);
    if (o.senkrecht) { k.setAttribute("aria-orientation", "vertical"); }
    k.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
      var t = ev.key, v = o.wert(), s = o.schritt || 1, g = o.grob || s * 5;
      if (t === "ArrowRight" || t === "ArrowUp") { v += s; }
      else if (t === "ArrowLeft" || t === "ArrowDown") { v -= s; }
      else if (t === "PageUp") { v += g; }
      else if (t === "PageDown") { v -= g; }
      else if (t === "Home") { v = o.min; }
      else if (t === "End") { v = o.max; }
      else { return; }
      ev.preventDefault();
      o.setzen(begrenzen(v, o.min, o.max));
      neu();
    });
    k.wspGriff = { neu: neu };
    neu();
  }

  function regler(o) {
    var l = el("label", "wsp-regler");
    var n = el("span", "wsp-regler__name"); n.textContent = o.name || "";
    var a = el("output", "wsp-regler__wert");
    var i = el("input", "wsp-regler__zug");
    var log = !!o.log && o.min > 0;
    i.type = "range";
    if (log) { i.min = 0; i.max = 1000; i.step = 1; }
    else { i.min = o.min; i.max = o.max; i.step = o.schritt || 1; }
    function raus() {
      if (!log) { return +i.value; }
      var v = o.min * Math.pow(o.max / o.min, +i.value / 1000), s = o.schritt || 1;
      return begrenzen(Math.round(v / s) * s, o.min, o.max);
    }
    function rein(v) { i.value = log ? 1000 * Math.log(v / o.min) / Math.log(o.max / o.min) : v; }
    function zeige() {
      var v = raus();
      a.textContent = o.format ? o.format(v) : zahl(v, 0);
      i.style.setProperty("--wsp-anteil", ((+i.value - +i.min) / ((+i.max - +i.min) || 1) * 100).toFixed(1) + "%");
    }
    rein(o.wert == null ? o.min : o.wert);
    i.addEventListener("input", function () { zeige(); if (o.aendern) { o.aendern(raus()); } });
    l.appendChild(n); l.appendChild(a); l.appendChild(i);
    zeige();
    l.setze = function (v) { rein(v); zeige(); };
    l.wert = raus;
    l.eingabe = i;
    return l;
  }

  function knopf(text, o) {
    o = o || {};
    var b = el("button", "wsp-knopf" + (o.leise ? " wsp-knopf--leise" : ""));
    b.type = "button";
    if (o.bild) { b.appendChild(bild(o.bild)); }
    var t = el("span", "wsp-knopf__text", text);
    b.appendChild(t);
    if (o.klick) { b.addEventListener("click", o.klick); }
    return b;
  }

  function schalter(o) {
    o = o || {};
    var b = el("button", "wsp-schalter");
    b.type = "button";
    b.setAttribute("role", "switch");
    b.appendChild(el("span", "wsp-schalter__bahn", '<span class="wsp-schalter__knauf"></span>'));
    var t = el("span", "wsp-schalter__name"); t.innerHTML = o.name || "";
    b.appendChild(t);
    b.setze = function (an) { b.setAttribute("aria-checked", an ? "true" : "false"); };
    b.an = function () { return b.getAttribute("aria-checked") === "true"; };
    b.setze(!!o.an);
    b.addEventListener("click", function () { var an = !b.an(); b.setze(an); if (o.aendern) { o.aendern(an); } });
    return b;
  }

  /* Zeichenfläche in echten Pixeln: füllt das Elternelement, zeichne(svg, b, h) bei jeder Größenänderung */
  function flaeche(eltern, zeichne) {
    var s = sv("svg", { "class": "wsp-flaeche", focusable: "false" }, eltern);
    var b0 = -1, h0 = -1;
    function neu() {
      var b = eltern.clientWidth, hh = eltern.clientHeight;
      if (b < 2 || hh < 2) { return; }
      b0 = b; h0 = hh;
      s.setAttribute("width", b); s.setAttribute("height", hh);
      zeichne(s, b, hh);
    }
    function beiGroesse() { if (eltern.clientWidth !== b0 || eltern.clientHeight !== h0) { neu(); } }
    if (window.ResizeObserver) { new window.ResizeObserver(beiGroesse).observe(eltern); }
    else { window.addEventListener("resize", beiGroesse); }
    neu();
    return { svg: s, neu: neu, b: function () { return eltern.clientWidth; }, h: function () { return eltern.clientHeight; } };
  }

  function skala(d0, d1, r0, r1) {
    var f = function (x) { return r0 + (x - d0) / (d1 - d0) * (r1 - r0); };
    f.zurueck = function (p) { return d0 + (p - r0) / (r1 - r0) * (d1 - d0); };
    return f;
  }
  /* waagerechte Achse mit Strichen, Zahlen und Titel in eine Gruppe g */
  function achse(g, o) {
    var X = o.skala, y = o.y, i, n = Math.round((o.bis - o.von) / o.schritt);
    sv("path", { "class": "wsp-achse__linie", d: "M" + X(o.von).toFixed(1) + " " + y + "H" + X(o.bis).toFixed(1) }, g);
    for (i = 0; i <= n; i++) {
      var w = o.von + i * o.schritt, x = X(w).toFixed(1);
      sv("path", { "class": "wsp-achse__strich", d: "M" + x + " " + y + "v5" }, g);
      var t = sv("text", { "class": "wsp-achse__zahl" + (o.klein ? " wsp-achse__zahl--klein" : ""), x: x, y: y + 19, "text-anchor": "middle" }, g);
      t.textContent = o.format ? o.format(w) : zahl(w, 0);
    }
    if (o.titel) {
      var ti = sv("text", { "class": "wsp-achse__titel", x: ((X(o.von) + X(o.bis)) / 2).toFixed(1), y: y + 38, "text-anchor": "middle" }, g);
      ti.textContent = o.titel;
    }
    return g;
  }
  function pfad(fn, von, bis, X, Y, n) {
    var d = "", i;
    n = n || 120;
    for (i = 0; i <= n; i++) {
      var x = von + (bis - von) * i / n;
      d += (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(fn(x)).toFixed(1);
    }
    return d;
  }

  /* ---------- Statistik ---------- */
  function lgamma(z) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var x = z, y = z, t = x + 5.5, s = 1.000000000190015;
    t -= (x + 0.5) * Math.log(t);
    for (var j = 0; j < 6; j++) { s += c[j] / ++y; }
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function erfc(x) {
    var z = Math.abs(x), t = 2 / (2 + z), ty = 4 * t - 2, d = 0, dd = 0, tmp, j;
    var c = [-1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2, -9.561514786808631e-3, -9.46595344482036e-4,
      3.66839497852761e-4, 4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6, 1.303655835580e-6, 1.5626441722e-8,
      -8.5238095915e-8, 6.529054439e-9, 5.059343495e-9, -9.91364156e-10, -2.27365122e-10, 9.6467911e-11, 2.394038e-12,
      -6.886027e-12, 8.94487e-13, 3.13092e-13, -1.12708e-13, 3.81e-16, 7.106e-15, -1.523e-15, -9.4e-17, 1.21e-16, -2.8e-17];
    for (j = c.length - 1; j > 0; j--) { tmp = d; d = ty * d - dd + c[j]; dd = tmp; }
    var r = t * Math.exp(-z * z + 0.5 * (c[0] + ty * d) - dd);
    return x >= 0 ? r : 2 - r;
  }
  function normPdf(x, m, sd) {
    m = m || 0; sd = sd == null ? 1 : sd;
    var z = (x - m) / sd;
    return Math.exp(-0.5 * z * z) / (sd * 2.5066282746310002);
  }
  function normCdf(x, m, sd) {
    m = m || 0; sd = sd == null ? 1 : sd;
    return 0.5 * erfc(-(x - m) / (sd * Math.SQRT2));
  }
  function normInv(p) {
    if (p <= 0) { return -Infinity; }
    if (p >= 1) { return Infinity; }
    var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    var b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    var c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    var d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    var q, r, x;
    if (p < 0.02425) {
      q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    } else if (p <= 1 - 0.02425) {
      q = p - 0.5; r = q * q;
      x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    /* ein Schritt nach Halley macht den Wert auf volle Genauigkeit */
    var e = normCdf(x) - p, u = e * 2.5066282746310002 * Math.exp(x * x / 2);
    return x - u / (1 + x * u / 2);
  }
  /* regularisierte unvollständige Betafunktion (Kettenbruch) */
  function betaI(x, a, b) {
    if (x <= 0) { return 0; }
    if (x >= 1) { return 1; }
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    function kb(x, a, b) {
      var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap, m, m2, aa, del, hh;
      if (Math.abs(d) < 1e-300) { d = 1e-300; }
      d = 1 / d; hh = d;
      for (m = 1; m <= 300; m++) {
        m2 = 2 * m;
        aa = m * (b - m) * x / ((qam + m2) * (a + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-300) { d = 1e-300; }
        c = 1 + aa / c; if (Math.abs(c) < 1e-300) { c = 1e-300; }
        d = 1 / d; hh *= d * c;
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-300) { d = 1e-300; }
        c = 1 + aa / c; if (Math.abs(c) < 1e-300) { c = 1e-300; }
        d = 1 / d; del = d * c; hh *= del;
        if (Math.abs(del - 1) < 3e-14) { break; }
      }
      return hh;
    }
    return x < (a + 1) / (a + b + 2) ? bt * kb(x, a, b) / a : 1 - bt * kb(1 - x, b, a) / b;
  }
  function tCdf(t, df) {
    var p = 0.5 * betaI(df / (df + t * t), df / 2, 0.5);
    return t >= 0 ? 1 - p : p;
  }
  function tInv(p, df) {
    if (p <= 0) { return -Infinity; }
    if (p >= 1) { return Infinity; }
    var lo = -1, hi = 1, i, m;
    while (tCdf(lo, df) > p) { lo *= 2; }
    while (tCdf(hi, df) < p) { hi *= 2; }
    for (i = 0; i < 90; i++) { m = (lo + hi) / 2; if (tCdf(m, df) < p) { lo = m; } else { hi = m; } }
    return (lo + hi) / 2;
  }
  function betaPdf(x, a, b) {
    if (x <= 0 || x >= 1) { return 0; }
    return Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x));
  }
  function zufall(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(rnd) {
    var u = 0, v = 0;
    while (u === 0) { u = rnd(); }
    v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  var h = {
    el: el, sv: sv, alle: alle, mischen: mischen, begrenzen: begrenzen, zw: zw, zahl: zahl, ruhig: ruhig, spaeter: spaeter,
    bild: bild, urteil: function (passt, wort) { var u = urteil(passt, wort); u.classList.add("wsp-urteil"); return u; }, animiere: animiere, weich: weich, feder: feder, federwert: federwert,
    ziehen: ziehen, griff: griff, regler: regler, knopf: knopf, schalter: schalter,
    flaeche: flaeche, skala: skala, achse: achse, pfad: pfad,
    glocke: function (mitte, sd) { return function (x) { return normPdf(x, mitte, sd); }; },
    fokus: fokus,
    stat: {
      normPdf: normPdf, normCdf: normCdf, normInv: normInv, tCdf: tCdf, tInv: tInv,
      pZweiseitigT: function (t, df) { return 2 * (1 - tCdf(Math.abs(t), df)); },
      betaPdf: betaPdf, lgam: lgamma, zufall: zufall, normal: normal
    }
  };

  /* ---------- Anmeldung ---------- */
  var STATIONEN = {}, laeufe = [];
  var WSP = window.WSP = {
    h: h,
    station: function (id, fn) {
      STATIONEN[id] = fn;
      laeufe.forEach(function (p) { p.gemeldet(id); });
    }
  };

  /* Die drei alten Mechaniken leben als Station „alt“ weiter: Der Block .ws-abschluss der Station
     wird je Aufbau frisch kopiert und in der Bühne gestartet. */
  WSP.station("alt", function (ctx) {
    var roh = ctx.block ? ctx.block.querySelector(".ws-abschluss") : null;
    if (!roh) { return {}; }
    var kopie = roh.cloneNode(true);
    kopie.classList.add("wsa-im-parcours");
    ctx.buehne.appendChild(kopie);
    var m = altMechanik(kopie, { aktiv: ctx.aktiv, erreicht: function () { ctx.erreicht(); } });
    return {
      zeig: function () { ctx.erreicht(); },
      abbauen: function () { if (m && m.aus) { m.aus(); } }
    };
  });

  /* ---------- der Parcours ---------- */
  var ZUG = '<svg class="wsp-zug__bild" viewBox="0 0 44 20" aria-hidden="true" focusable="false">' +
    '<path class="wsp-zug__leib" d="M3 4.5A3.5 3.5 0 0 1 6.500 1H31c6.500 0 11 5.200 11 10.500V13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' +
    '<path class="wsp-zug__fenster" d="M7 5h5v4H7zM14.500 5h5v4h-5zM22 5h5v4h-5zM29.500 5h2.300c2.700 0 4.700 1.700 5.700 4h-8z"/>' +
    '<path class="wsp-zug__band" d="M3 11.500h39"/>' +
    '<circle class="wsp-zug__rad" cx="10" cy="16.500" r="2.300"/><circle class="wsp-zug__rad" cx="33" cy="16.500" r="2.300"/></svg>';

  function kapitelText(k) {
    var t = (k || "").split(/[\s,]+/).filter(function (x) { return x; });
    if (!t.length) { return "Quer durch den Workshop"; }
    if (t.length === 1) { return "Kapitel " + t[0]; }
    return "Kapitel " + t.slice(0, -1).join(", ") + " und " + t[t.length - 1];
  }
  function innen(knoten) {
    if (!knoten) { return ""; }
    var ps = alle(":scope > p", knoten);
    if (ps.length === 1 && knoten.children.length === 1) { return ps[0].innerHTML.trim(); }
    return knoten.innerHTML.trim();
  }

  function parcours(root) {
    if (root.getAttribute("data-wsp-bereit")) { return; }
    root.setAttribute("data-wsp-bereit", "1");
    root.classList.add("bp-no-tip");
    textSchuetzen(root);

    var FALL = root.getAttribute("data-fall") || "Abschluss";
    var ein = root.querySelector(":scope > .wsp-einstieg");
    var st = alle(":scope > .wsp-station", root).map(function (b, i) {
      var tp = b.querySelector(":scope > p > strong");
      return {
        nr: i, id: b.getAttribute("data-station") || "", halt: b.getAttribute("data-halt") || String(i + 1),
        kapitel: b.getAttribute("data-kapitel") || "", bildName: b.getAttribute("data-bild") || "kurve",
        titel: tp ? tp.innerHTML : (b.getAttribute("data-halt") || ""),
        auftrag: innen(b.querySelector(":scope > .wsp-auftrag")),
        einsicht: innen(b.querySelector(":scope > .wsp-einsicht")),
        kern: innen(b.querySelector(":scope > .wsp-kern")),
        block: b, feld: null, api: null, gebaut: false, erreicht: false, besucht: false, auftragJetzt: null, einsichtJetzt: null
      };
    });
    if (!st.length) { return; }
    var N = st.length, ort = -1, merken = {}, selbst = { gemeldet: gemeldet };

    /* ----- Gerüst ----- */
    var quelle = el("div", "wsp-quelle");
    while (root.firstChild) { quelle.appendChild(root.firstChild); }
    var rahmen = el("section", "wsp-rahmen");
    rahmen.setAttribute("aria-label", "Abschluss-Parcours: " + FALL);
    /* unsichtbare Marke: assets/ws.html blendet das Inhaltsverzeichnis aus, solange eine .ws-abschluss im Bild ist */
    var marke = el("div", "ws-abschluss wsp-marke");
    marke.setAttribute("aria-hidden", "true");

    var strecke = el("nav", "wsp-strecke");
    strecke.setAttribute("aria-label", "Strecke: " + FALL);
    var gleis = el("div", "wsp-strecke__gleis", '<span class="wsp-strecke__gefahren"></span>');
    var zug = el("div", "wsp-zug", ZUG);
    zug.setAttribute("aria-hidden", "true");
    var halte = el("ol", "wsp-strecke__halte");
    var haltKnopf = [];
    function haltBauen(n, name) {
      var li = el("li", "wsp-halt"), b = el("button", "wsp-halt__knopf");
      b.type = "button";
      b.appendChild(el("span", "wsp-halt__punkt"));
      var t = el("span", "wsp-halt__name"); t.innerHTML = name;
      b.appendChild(t);
      b.addEventListener("click", function () { geh(n, true); });
      li.appendChild(b); halte.appendChild(li);
      haltKnopf.push(b);
    }
    haltBauen(-1, "Start");
    st.forEach(function (s) { haltBauen(s.nr, s.halt); });
    haltBauen(N, "Ziel");
    strecke.appendChild(gleis); strecke.appendChild(halte); strecke.appendChild(zug);

    var ansicht = el("div", "wsp-ansicht");

    /* Einstieg */
    var einstieg = el("div", "wsp-start");
    var eText = el("div", "wsp-start__text");
    var eDach = el("p", "wsp-dach"); eDach.textContent = "Abschluss-Parcours";
    var eTitel = el("p", "wsp-start__titel"); eTitel.textContent = FALL;
    eTitel.setAttribute("role", "heading"); eTitel.setAttribute("aria-level", "2"); eTitel.setAttribute("tabindex", "-1");
    eText.appendChild(eDach); eText.appendChild(eTitel);
    if (ein) {
      alle(":scope > p", ein).forEach(function (p, i) {
        if (i === 0 && p.children.length === 1 && p.firstElementChild.tagName === "STRONG" && p.textContent.trim() === p.firstElementChild.textContent.trim()) { return; }
        var q = el("p", "wsp-start__satz"); q.innerHTML = p.innerHTML; eText.appendChild(q);
      });
    }
    var eLos = knopf("Los geht’s", { bild: "weiter", klick: function () { geh(0, true); } });
    eLos.classList.add("wsp-knopf--gross", "wsp-knopf--bild-hinten");
    var eZeile = el("div", "wsp-start__knoepfe"); eZeile.appendChild(eLos);
    eText.appendChild(eZeile);
    var eBild = el("div", "wsp-start__bild");
    eBild.setAttribute("aria-hidden", "true");
    eBild.appendChild(muster());
    einstieg.appendChild(eText); einstieg.appendChild(eBild);

    /* Station: Kopf, Bühne, Fuß */
    var halt = el("div", "wsp-station-b");
    var kopf = el("header", "wsp-kopf");
    var kSymbol = el("span", "wsp-kopf__symbol"); kSymbol.setAttribute("aria-hidden", "true");
    var kTitel = el("p", "wsp-kopf__titel");
    kTitel.setAttribute("role", "heading"); kTitel.setAttribute("aria-level", "2"); kTitel.setAttribute("tabindex", "-1");
    var kKap = el("span", "wsp-kopf__kapitel");
    var kAuftrag = el("div", "wsp-kopf__auftrag");
    var kZeile = el("div", "wsp-kopf__zeile");
    kZeile.appendChild(kSymbol); kZeile.appendChild(kTitel); kZeile.appendChild(kKap);
    kopf.appendChild(kZeile); kopf.appendChild(kAuftrag);
    var buehne = el("div", "wsp-buehne");
    var fuss = el("footer", "wsp-fuss");
    var fEinsicht = el("div", "wsp-einsicht-b");
    fEinsicht.setAttribute("role", "status");
    var fKnoepfe = el("div", "wsp-fuss__knoepfe");
    var bZeig = knopf("Zeig es mir", { leise: true, klick: function () { zeigMir(); } });
    bZeig.classList.add("wsp-knopf--zeig");
    var bZurueck = knopf("Zurück", { leise: true, bild: "links", klick: function () { geh(ort - 1, true); } });
    bZurueck.classList.add("wsp-knopf--rund");
    bZurueck.setAttribute("aria-label", "Zurück");
    bZurueck.title = "Zurück";
    var bWeiter = knopf("Weiter", { bild: "weiter", klick: function () { geh(ort + 1, true); } });
    bWeiter.classList.add("wsp-knopf--weiter", "wsp-knopf--bild-hinten");
    fKnoepfe.appendChild(bZeig); fKnoepfe.appendChild(bZurueck); fKnoepfe.appendChild(bWeiter);
    fuss.appendChild(fEinsicht); fuss.appendChild(fKnoepfe);
    halt.appendChild(kopf); halt.appendChild(buehne); halt.appendChild(fuss);

    /* Schlussbild */
    var schluss = el("div", "wsp-schluss");

    var ansage = el("p", "visually-hidden wsp-ansage");
    ansage.setAttribute("aria-live", "polite"); ansage.setAttribute("aria-atomic", "true");

    ansicht.appendChild(einstieg); ansicht.appendChild(halt); ansicht.appendChild(schluss);
    rahmen.appendChild(strecke); rahmen.appendChild(ansicht); rahmen.appendChild(ansage);
    root.appendChild(marke); root.appendChild(rahmen); root.appendChild(quelle);
    root.classList.add("wsp-aktiv");

    /* ----- Breite wie bei den Apps: über die Spalte des Inhaltsverzeichnisses bis an den Rand des Rasters ----- */
    function breite() {
      var leiste = document.querySelector(".navbar > .navbar-container");
      var w = "";
      if (leiste && window.innerWidth >= 992 && root.parentElement) {
        var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        var rechts = Math.min(leiste.getBoundingClientRect().right - 4, window.innerWidth - 16);
        var links = root.parentElement.getBoundingClientRect().left;
        var raum = Math.floor(rechts - links), eigen = root.parentElement.clientWidth;
        if (raum > eigen + 40) { w = Math.round(Math.min(59 * rem, raum)) + "px"; }
      }
      if (root.style.width !== w) { root.style.width = w; root.style.maxWidth = w ? "none" : ""; }
    }

    /* ----- Ansage, gedrosselt ----- */
    var ansageT = 0, ansageZuletzt = "";
    function ansagen(text) {
      text = String(text == null ? "" : text);
      clearTimeout(ansageT);
      ansageT = window.setTimeout(function () {
        if (text === ansageZuletzt) { ansage.textContent = ""; }
        ansageZuletzt = text;
        window.setTimeout(function () { ansage.textContent = text; }, 60);
      }, 350);
    }

    /* ----- Zug und Halte ----- */
    function zugSetzen(sofort) {
      var i = ort + 1, b = haltKnopf[i];
      if (!b) { return; }
      var p = b.querySelector(".wsp-halt__punkt");
      var rs = strecke.getBoundingClientRect(), rp = p.getBoundingClientRect();
      var r0 = haltKnopf[0].querySelector(".wsp-halt__punkt").getBoundingClientRect();
      var r1 = haltKnopf[haltKnopf.length - 1].querySelector(".wsp-halt__punkt").getBoundingClientRect();
      if (!rs.width) { return; }
      var x = rp.left + rp.width / 2 - rs.left, x0 = r0.left + r0.width / 2 - rs.left, x1 = r1.left + r1.width / 2 - rs.left;
      if (sofort) { strecke.classList.add("wsp-strecke--sofort"); }
      gleis.style.left = x0.toFixed(1) + "px";
      gleis.style.width = (x1 - x0).toFixed(1) + "px";
      gleis.firstChild.style.transform = "scaleX(" + ((x - x0) / ((x1 - x0) || 1)).toFixed(4) + ")";
      zug.style.transform = "translateX(" + x.toFixed(1) + "px)";
      if (sofort) { void strecke.offsetWidth; strecke.classList.remove("wsp-strecke--sofort"); }
    }
    function halteZeigen() {
      haltKnopf.forEach(function (b, i) {
        var n = i - 1, s = st[n];
        var hier = n === ort;
        b.classList.toggle("wsp-halt__knopf--hier", hier);
        b.classList.toggle("wsp-halt__knopf--besucht", n < 0 || (s ? s.besucht : false));
        b.classList.toggle("wsp-halt__knopf--gesehen", !!(s && s.erreicht));
        if (hier) { b.setAttribute("aria-current", "step"); } else { b.removeAttribute("aria-current"); }
      });
    }

    /* ----- Kopf und Fuß der aktuellen Station ----- */
    function kopfZeigen() {
      var s = st[ort];
      if (!s) { return; }
      kSymbol.innerHTML = ""; kSymbol.appendChild(bild(s.bildName));
      kTitel.innerHTML = s.titel;
      kKap.innerHTML = "";
      var hn = el("span", "wsp-kopf__haltname"); hn.innerHTML = s.halt;
      kKap.appendChild(hn);
      kKap.appendChild(document.createTextNode(kapitelText(s.kapitel)));
      kAuftrag.innerHTML = s.auftragJetzt != null ? s.auftragJetzt : s.auftrag;
    }
    function fussZeigen() {
      var s = st[ort];
      if (!s) { return; }
      var html = s.erreicht ? (s.einsichtJetzt != null ? s.einsichtJetzt : s.einsicht) : "";
      var neuH = html ? '<span class="wsp-einsicht-b__dach">Das hast du gerade gesehen:</span> <span class="wsp-einsicht-b__text">' + html + "</span>" : "";
      if (fEinsicht.getAttribute("data-html") !== neuH) {
        fEinsicht.setAttribute("data-html", neuH);
        fEinsicht.innerHTML = neuH;
        fEinsicht.classList.remove("wsp-einsicht-b--da");
        fEinsicht.classList.remove("wsp-einsicht-b--eng");
        if (neuH) {
          void fEinsicht.offsetWidth;
          fEinsicht.classList.add("wsp-einsicht-b--da");
        }
      }
      bWeiter.classList.toggle("wsp-knopf--bereit", !!s.erreicht);
      bZeig.hidden = false;
      bWeiter.querySelector(".wsp-knopf__text").textContent = ort === N - 1 ? "Zum Ziel" : "Weiter";
      fussPassen();   /* erst nach den Knöpfen: ihre Breite bestimmt die Spalte der Einsicht */
    }
    /* Passt die Einsicht auch in kleinerer Schrift nicht in die feste Fußhöhe (schmale Laptop- und
       Tablet-Fenster: neben den Knöpfen bleibt ihr nur eine schmale Spalte), wächst der Rahmen nach
       unten. Die Bühne behält ihre Höhe, in ihr springt nichts; nur der Fuß wird höher. */
    function fussPassen() {
      /* gemessen wird ohne Übergänge: bei reduzierter Bewegung hat jedes Element einen sehr kurzen
         Übergang, und im selben Augenblick stünden Abstand und Schrift noch auf dem alten Wert */
      fuss.classList.add("wsp-fuss--messen");
      rahmen.classList.remove("wsp-rahmen--fuss-lang");
      buehne.style.height = "";
      fEinsicht.classList.remove("wsp-einsicht-b--eng");
      var zuLang = function () { return fEinsicht.scrollHeight > fEinsicht.clientHeight + 1; };
      if (rahmen.getAttribute("data-ansicht") === "halt" && fEinsicht.classList.contains("wsp-einsicht-b--da")) {
        if (zuLang()) { fEinsicht.classList.add("wsp-einsicht-b--eng"); }
        if (!handy() && zuLang()) {
          buehne.style.height = buehne.getBoundingClientRect().height.toFixed(2) + "px";
          rahmen.classList.add("wsp-rahmen--fuss-lang");
        }
      }
      void fEinsicht.offsetWidth;
      fuss.classList.remove("wsp-fuss--messen");
    }

    /* ----- Stationen bauen, zeigen, verlassen ----- */
    function ruf(s, name, a, b) {
      if (!s || !s.api || typeof s.api[name] !== "function") { return undefined; }
      try { return s.api[name](a, b); }
      catch (e) { if (window.console && console.error) { console.error("Abschluss-Parcours, Station " + s.id + ", " + name + "():", e); } }
      return undefined;
    }
    function ctxFuer(s) {
      return {
        buehne: s.feld,
        block: s.block,
        text: function (name) {
          var k = alle(":scope > .wsp-text", s.block).filter(function (e) { return e.getAttribute("data-name") === name; })[0];
          return k ? innen(k) : "";
        },
        auftrag: function (html) {
          s.auftragJetzt = html == null || html === "" ? null : html;
          if (st[ort] !== s) { return; }
          var z = zeigSperre, vor = z && z.geholt ? buehne.getBoundingClientRect().top : null;
          kopfZeigen();
          if (vor !== null) { kopfFolgen(z, vor); }
        },
        erreicht: function (html) {
          if (st[ort] === s) { zeigEnde(); }
          var neu = !s.erreicht;
          s.erreicht = true;
          s.einsichtJetzt = html == null || html === "" ? null : html;
          if (st[ort] === s) { fussZeigen(); }
          halteZeigen();
          if (neu && st[ort] === s) { ansagen("Das hast du gerade gesehen: " + textAus(s.einsichtJetzt != null ? s.einsichtJetzt : s.einsicht)); }
        },
        offen: function () { s.erreicht = false; s.einsichtJetzt = null; if (st[ort] === s) { fussZeigen(); } halteZeigen(); },
        ansagen: ansagen,
        /* schmal, sobald der Rahmen seine Handy-Ansicht zeigt (dort hat die Bühne keine feste
           Höhe, Flächen mit height: 100 % fielen auf null), sonst bei einem Feld unter 640 px */
        schmal: function () { return handy() || (s.feld.clientWidth || buehne.clientWidth || 0) < 640; },
        merken: merken,
        aktiv: function () { return st[ort] === s && s.gebaut && !document.hidden; }
      };
    }
    function hinweisIn(s, text) {
      var k = el("div", "wsp-hinweis wsp-hinweis--mitte"); k.textContent = text;
      s.feld.appendChild(k);
    }
    function bauen(s) {
      if (s.gebaut) { return; }
      var fn = STATIONEN[s.id];
      s.feld.innerHTML = "";
      if (typeof fn !== "function") {
        s.api = {};
        hinweisIn(s, "Diese Station wird gerade noch gebaut. Mit „Weiter“ geht es zur nächsten.");
        return;
      }
      s.gebaut = true;
      try { s.api = fn(ctxFuer(s)) || {}; }
      catch (e) {
        s.api = {};
        if (window.console && console.error) { console.error("Abschluss-Parcours, Station " + s.id + ":", e); }
        if (!s.feld.firstChild) { hinweisIn(s, "Diese Station lässt sich gerade nicht zeigen. Mit „Weiter“ geht es zur nächsten."); }
      }
    }
    function gemeldet(id) {
      var s = st[ort];
      if (s && s.id === id && !s.gebaut && s.feld) { bauen(s); }
    }
    /* „Zeig es mir“ ist gesperrt, solange die Vorführung läuft: Weitere Klicks (auch Enter und
       Leertaste) tun nichts, die Vorführung startet nicht neu. Frei wird der Knopf, wenn die Station
       ihr Ziel meldet (ctx.erreicht) und ihre Bühne danach 600 ms ruht (manche Bewegung läuft nach),
       sobald man selbst in die Bühne greift (die Station hält ihre Vorführung dann an), beim Verlassen
       der Station und spätestens nach 12 s. aria-disabled statt disabled: Der Fokus bleibt auf dem
       Knopf. */
    var zeigSperre = null;
    function zeigFrei() {
      var z = zeigSperre;
      if (!z) { return; }
      zeigSperre = null;
      clearTimeout(z.max); clearTimeout(z.ruhe);
      if (z.beob) { z.beob.disconnect(); }
      if (z.feld) { z.feld.removeEventListener("pointerdown", zeigFrei, true); z.feld.removeEventListener("keydown", zeigFrei, true); }
      bZeig.removeAttribute("aria-disabled");
      bZeig.classList.remove("wsp-knopf--laeuft");
    }
    function zeigEnde() {
      var z = zeigSperre;
      if (!z || z.erreicht) { return; }
      z.erreicht = true;
      z.ruhe = window.setTimeout(zeigFrei, 600);
    }
    function zeigMir() {
      var s = st[ort];
      if (!s || zeigSperre) { return; }
      if (!(s.api && typeof s.api.zeig === "function")) { s.erreicht = true; fussZeigen(); halteZeigen(); return; }
      var z = zeigSperre = { feld: s.feld, erreicht: false, ruhe: 0, beob: null, geholt: 0, max: window.setTimeout(zeigFrei, 12000) };
      bZeig.setAttribute("aria-disabled", "true");
      bZeig.classList.add("wsp-knopf--laeuft");
      if (window.MutationObserver && s.feld) {
        z.beob = new window.MutationObserver(function () {
          if (z.erreicht && zeigSperre === z) { clearTimeout(z.ruhe); z.ruhe = window.setTimeout(zeigFrei, 600); }
        });
        z.beob.observe(s.feld, { subtree: true, childList: true, attributes: true, characterData: true });
      }
      if (s.feld) { s.feld.addEventListener("pointerdown", zeigFrei, true); s.feld.addEventListener("keydown", zeigFrei, true); }
      ruf(s, "zeig");
      /* erst nach dem Aufruf und dem nächsten Layout: Die Station kann beim Vorführen den
         Auftrag ändern, der Kopf über der Bühne wird dann höher oder niedriger */
      var holen = function () { if (zeigSperre === z) { buehneHolen(z); } };
      if (window.requestAnimationFrame) { window.requestAnimationFrame(holen); } else { window.setTimeout(holen, 16); }
    }
    /* In der Handy-Ansicht steht die Bühne beim Antippen von „Zeig es mir“ oft oben aus dem Bild,
       weil der Knopf unter ihr liegt. Dann holt der Start der Vorführung sie herein. Der Fokus
       bleibt auf dem Knopf. */
    function buehneHolen(z) {
      if (!handy()) { return; }
      if (buehne.getBoundingClientRect().top >= 0) { return; }
      z.geholt = Date.now();
      try { buehne.scrollIntoView({ block: "start", behavior: ruhig() ? "auto" : "smooth" }); } catch (_) { buehne.scrollIntoView(true); }
    }
    /* Ändert die Station den Auftrag, nachdem die Bühne hereingeholt wurde, bleibt die Bühne
       oben: Läuft das weiche Scrollen noch, zielt es neu; stand die Bühne schon oben, gleicht
       ein Sprung um den Unterschied die neue Kopfhöhe aus. Hat man selbst gescrollt, bleibt es so. */
    function kopfFolgen(z, vor) {
      var nach = buehne.getBoundingClientRect().top;
      if (Math.abs(nach - vor) < 1) { return; }
      if (!ruhig() && Date.now() - z.geholt < 1000) {
        try { buehne.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (_) { buehne.scrollIntoView(true); }
      } else if (Math.abs(vor) < 2) {
        window.scrollBy(0, nach - vor);
      }
    }

    function modus(name) {
      rahmen.setAttribute("data-ansicht", name);
      einstieg.hidden = name !== "start";
      halt.hidden = name !== "halt";
      schluss.hidden = name !== "ziel";
      if (name !== "halt") { fussPassen(); }   /* Start und Ziel haben die feste Rahmenhöhe */
    }

    function geh(n, vonHand) {
      n = begrenzen(n, -1, N);
      var alt = st[ort];
      if (n === ort && rahmen.getAttribute("data-ansicht")) { return; }
      zeigFrei();
      if (alt) { var a0 = alt; ort = -2; ruf(a0, "verlassen"); if (a0.feld) { a0.feld.hidden = true; } }
      ort = n;
      var s = st[n];
      if (s) {
        modus("halt");
        s.besucht = true;
        if (!s.feld) {
          s.feld = el("div", "wsp-buehne__station");
          s.feld.setAttribute("data-station", s.id);
          buehne.appendChild(s.feld);
        }
        s.feld.hidden = false;
        kopfZeigen(); fussZeigen();
        if (!s.gebaut) { bauen(s); } else { ruf(s, "zeigen"); }
        if (!ruhig()) { s.feld.classList.remove("wsp-rein"); void s.feld.offsetWidth; s.feld.classList.add("wsp-rein"); }
      } else if (n < 0) {
        modus("start");
      } else {
        schlussBauen();
        modus("ziel");
      }
      halteZeigen();
      zugSetzen(!vonHand);
      if (vonHand) {
        ruecken();
        fokus(s ? kTitel : (n < 0 ? eTitel : schluss.querySelector(".wsp-schluss__titel")));
        ansagen(s ? "Halt " + textAus(s.halt) + ": " + textAus(s.titel) + ". " + textAus(s.auftrag) : (n < 0 ? "Start: " + FALL : "Ziel: Das nimmst du mit"));
      }
    }

    /* Rahmen an die Fensteroberkante rücken */
    function ruecken() {
      var r = rahmen.getBoundingClientRect();
      var hoch = window.innerHeight || document.documentElement.clientHeight;
      var ziel = r.top - begrenzen((hoch - r.height) / 2, 0, 8);
      if (Math.abs(ziel) < 2) { return; }
      if (r.top >= 0 && r.bottom <= hoch) { return; }
      var y = Math.max(0, (window.pageYOffset || document.documentElement.scrollTop) + ziel);
      try { window.scrollTo({ top: y, behavior: ruhig() ? "auto" : "smooth" }); } catch (_) { window.scrollTo(0, y); }
    }

    /* ----- Schlussbild ----- */
    function schlussBauen() {
      schluss.innerHTML = "";
      var kopfS = el("div", "wsp-schluss__kopf");
      var dach = el("p", "wsp-dach"); dach.textContent = FALL;
      var titel = el("p", "wsp-schluss__titel"); titel.textContent = "Das nimmst du mit";
      titel.setAttribute("role", "heading"); titel.setAttribute("aria-level", "2"); titel.setAttribute("tabindex", "-1");
      kopfS.appendChild(dach); kopfS.appendChild(titel);
      var liste = el("ol", "wsp-schluss__liste");
      liste.setAttribute("data-zahl", N);
      st.forEach(function (s, i) {
        var li = el("li", "wsp-kern-b");
        li.style.setProperty("--i", i);
        var b = el("button", "wsp-kern-b__knopf");
        b.type = "button";
        b.setAttribute("aria-label", "Zurück zum Halt " + textAus(s.halt));
        var bi = el("span", "wsp-kern-b__bild");
        var eigen = s.gebaut ? ruf(s, "bild") : null;
        if (eigen && eigen.nodeType === 1) { eigen.classList.add("wsp-kern-b__eigen"); eigen.setAttribute("aria-hidden", "true"); bi.appendChild(eigen); bi.classList.add("wsp-kern-b__bild--eigen"); }
        else { bi.appendChild(bild(s.bildName)); }
        var tx = el("span", "wsp-kern-b__text");
        var hn = el("span", "wsp-kern-b__halt"); hn.innerHTML = s.halt;
        var ks = el("span", "wsp-kern-b__satz"); ks.innerHTML = s.kern || s.titel;
        tx.appendChild(hn); tx.appendChild(ks);
        b.appendChild(bi); b.appendChild(tx);
        b.addEventListener("click", function () { geh(s.nr, true); });
        li.appendChild(b); liste.appendChild(li);
      });
      var knoepfe = el("div", "wsp-schluss__knoepfe");
      knoepfe.appendChild(knopf("Noch einmal von vorn", { leise: true, bild: "mischen", klick: vonVorn }));
      var href = root.getAttribute("data-weiter");
      if (href) {
        var w = el("a", "wsp-knopf wsp-knopf--bild-hinten");
        w.href = href;
        w.appendChild(el("span", "wsp-knopf__text", root.getAttribute("data-weiter-text") || "Weiter"));
        w.appendChild(bild("weiter"));
        knoepfe.appendChild(w);
      }
      schluss.appendChild(kopfS); schluss.appendChild(liste); schluss.appendChild(knoepfe);
    }
    function vonVorn() {
      zeigFrei();
      st.forEach(function (s) {
        ruf(s, "verlassen"); ruf(s, "abbauen");
        if (s.feld && s.feld.parentNode) { s.feld.parentNode.removeChild(s.feld); }
        s.feld = null; s.api = null; s.gebaut = false; s.erreicht = false; s.besucht = false; s.auftragJetzt = null; s.einsichtJetzt = null;
      });
      for (var k in merken) { if (Object.prototype.hasOwnProperty.call(merken, k)) { delete merken[k]; } }
      /* Ein Direktsprung (#halt=…) gilt nach „Von vorn“ nicht mehr: Neuladen beginnt am Start */
      if (/halt=/.test(window.location.hash || "")) {
        try { history.replaceState(history.state, "", window.location.pathname + window.location.search); } catch (_) {}
      }
      geh(-1, true);
    }

    /* ----- Größe ----- */
    var gb = 0, gh = 0;
    function groesse() {
      breite();
      zugSetzen(true);
      var s = st[ort], b = buehne.clientWidth, hh = buehne.clientHeight;
      if (s && s.gebaut && (b !== gb || hh !== gh)) { ruf(s, "groesse", b, hh); }
      gb = b; gh = hh;
    }
    window.addEventListener("resize", fussPassen);   /* vor groesse(): erst die Bühne freigeben, dann messen */
    window.addEventListener("resize", groesse);
    /* Die Knöpfe ändern ihre Breite auch später (Sperre während der Vorführung, „Weiter“ bereit) */
    if (window.ResizeObserver) { new window.ResizeObserver(fussPassen).observe(fKnoepfe); }
    /* und eine Schrift wird erst geladen, wenn sie zum ersten Mal gebraucht wird (der fette Vorspann
       der ersten Einsicht): danach braucht der Satz mehr Platz als beim ersten Messen */
    if (document.fonts && document.fonts.addEventListener) { document.fonts.addEventListener("loadingdone", fussPassen); }
    if (window.ResizeObserver) { new window.ResizeObserver(groesse).observe(buehne); new window.ResizeObserver(function () { zugSetzen(true); }).observe(strecke); }
    document.addEventListener("visibilitychange", function () { if (document.hidden) { ruf(st[ort], "verlassen"); } else { ruf(st[ort], "zeigen"); } });

    laeufe.push(selbst);
    breite();
    /* direkt zu einer Station: abschluss.html#halt=w01-b */
    var m = /halt=([\w-]+)/.exec(window.location.hash || ""), ziel = -1;
    if (m) { st.forEach(function (s) { if (s.id === m[1] && ziel < 0) { ziel = s.nr; } }); if (m[1] === "ziel") { ziel = N; } }
    geh(ziel, false);
    if (ziel >= 0) { window.setTimeout(function () { ruecken(); zugSetzen(true); }, 60); }
    window.setTimeout(function () { breite(); zugSetzen(true); }, 300);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) { document.fonts.ready.then(function () { zugSetzen(true); }); }
    WSP._parcours = { geh: geh, stationen: st, vonVorn: vonVorn };
  }

  function los() { alle(".ws-parcours").forEach(parcours); }
  /* Glossar-Tooltips nicht in den Texten des Parcours (die Stationen setzen sie in eigene Felder) */
  alle(".ws-parcours").forEach(function (p) { p.classList.add("bp-no-tip"); });
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", los); } else { window.setTimeout(los, 0); }
})();
