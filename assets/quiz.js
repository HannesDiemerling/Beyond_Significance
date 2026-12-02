/* Beyond p-values, Auswahlfragen im Abschnitt „Prüfe dich“ (in allen drei Workshop-Repos gleich).

   Schreibweise im Kapitel (Pandoc-Aufgabenliste, Rückmeldung als eingerückter Unterpunkt):

     ::: {.ws-frage}
     **Frage 1.** Fragetext

     - [ ] Antwort, die nicht passt
       - Naheliegend, aber … (warum sie nicht passt)
     - [x] Antwort, die passt
       - Genau. … (warum sie passt)
     :::

   Ohne JavaScript bleibt die Liste stehen: Antworten, Rückmeldungen und die passende
   Antwort (Häkchen) sind lesbar. Mit JavaScript wird daraus eine Auswahl:
   - Die Antworten sind Knöpfe (Tab, Pfeiltasten, Enter oder Leertaste).
   - Ein Klick zeigt sofort das Urteil (Symbol und Wort) und die Rückmeldung zu genau
     dieser Antwort. Die passende Antwort in Teal mit Haken, eine nicht passende in Sand
     mit Kreuz. Die passende wird nicht verraten, solange man sie nicht wählt.
   - Jede Antwort bleibt jederzeit anklickbar. Gewählte Antworten behalten ihr Urteil und
     ihre Rückmeldung, bis „Fragen zurücksetzen“ alles wieder auf Anfang stellt.
   - Die Reihenfolge wird beim Laden gemischt und bleibt, solange die Seite offen ist.
   - Nichts wird gezählt, bewertet oder gespeichert (kein localStorage, keine Cookies). */
(function () {
  "use strict";

  var EINLADUNG = "Probier aus, was du mitgenommen hast. Du kannst jede Antwort anklicken " +
    "und lesen, was dahintersteckt. Nichts wird gezählt oder gespeichert.";
  var WORT_PASST = "Stimmt";
  var WORT_NICHT = "Stimmt nicht ganz";
  var BUCHSTABEN = "ABCDEFGH";
  var zaehler = 0;

  function mischen(liste) {
    for (var i = liste.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = liste[i]; liste[i] = liste[j]; liste[j] = t;
    }
    return liste;
  }

  /* Eine Antwort aus der Aufgabenliste lesen: Text (ohne Kästchen), passt ja/nein,
     Rückmeldung (Inhalt des eingerückten Unterpunkts). Pandoc schreibt
     <li><label><input type="checkbox" checked>Text</label><ul><li>Rückmeldung</li></ul></li>,
     bei einer lockeren Liste steht das label zusätzlich in einem <p>. */
  function antwortLesen(li) {
    var box = li.querySelector("input[type=checkbox]");
    if (!box) { return null; }
    var label = box.closest("label");
    var text = document.createElement("span");
    text.className = "ws-opt__text";
    var quelle = label || box.parentNode;
    Array.prototype.forEach.call(quelle.childNodes, function (n) {
      if (n === box) { return; }
      if (n.nodeType === 1 && (n.tagName === "UL" || n.tagName === "OL")) { return; }
      text.appendChild(n.cloneNode(true));
    });
    var rueck = document.createElement("div");
    rueck.className = "ws-opt__rueck";
    Array.prototype.forEach.call(li.children, function (k) {
      if (k.tagName === "UL" || k.tagName === "OL") {
        Array.prototype.forEach.call(k.children, function (u) {
          var frag = document.createElement("div");
          frag.innerHTML = u.innerHTML;
          /* ein einzelner Satz ohne <p> bekommt einen Absatz */
          if (!frag.querySelector("p")) { var p = document.createElement("p"); p.innerHTML = u.innerHTML; rueck.appendChild(p); }
          else { while (frag.firstChild) { rueck.appendChild(frag.firstChild); } }
        });
      }
    });
    return { passt: box.checked || box.hasAttribute("checked"), text: text, rueck: rueck };
  }

  function frageBauen(frage) {
    var liste = frage.querySelector("ul.task-list");
    if (!liste || frage.classList.contains("ws-frage--aktiv")) { return null; }
    var antworten = [];
    Array.prototype.forEach.call(liste.children, function (li) {
      if (li.tagName !== "LI") { return; }
      var a = antwortLesen(li);
      if (a) { antworten.push(a); }
    });
    if (antworten.length < 2) { return null; }
    zaehler++;
    var id = "ws-frage-" + zaehler;

    /* Fragetext: alles vor der Liste. Er benennt die Gruppe der Antwortknöpfe. */
    var titel = liste.previousElementSibling;
    if (titel && !titel.id) { titel.id = id + "-text"; }

    var gruppe = document.createElement("ul");
    gruppe.className = "ws-optionen";
    gruppe.setAttribute("role", "list");
    if (titel) { gruppe.setAttribute("aria-labelledby", titel.id); }

    mischen(antworten).forEach(function (a, i) {
      var li = document.createElement("li");
      li.className = "ws-opt";
      li.setAttribute("data-passt", a.passt ? "ja" : "nein");

      var knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "ws-opt__knopf";
      knopf.setAttribute("aria-expanded", "false");
      knopf.setAttribute("aria-controls", id + "-fb-" + i);
      var marke = document.createElement("span");
      marke.className = "ws-opt__marke";
      marke.setAttribute("aria-hidden", "true");
      marke.textContent = BUCHSTABEN.charAt(i);
      var sr = document.createElement("span");
      sr.className = "visually-hidden";
      sr.textContent = "Antwort " + BUCHSTABEN.charAt(i) + ": ";
      var status = document.createElement("span");
      status.className = "visually-hidden ws-opt__sr";
      knopf.appendChild(marke);
      knopf.appendChild(sr);
      knopf.appendChild(a.text);
      knopf.appendChild(status);

      /* Rückmeldung: zugeklappt wie eine Lösung (die Klassen sagen auch dem Glossar,
         dass der Text noch verborgen ist). Das Raster klappt sie weich auf. */
      var fb = document.createElement("div");
      fb.className = "ws-opt__fb callout-collapse collapse";
      fb.id = id + "-fb-" + i;
      var innen = document.createElement("div");
      innen.className = "ws-opt__fb-innen";
      var urteil = document.createElement("p");
      urteil.className = "ws-opt__urteil";
      urteil.textContent = a.passt ? WORT_PASST : WORT_NICHT;
      innen.appendChild(urteil);
      innen.appendChild(a.rueck);
      fb.appendChild(innen);

      li.appendChild(knopf);
      li.appendChild(fb);
      gruppe.appendChild(li);
    });

    var ansage = document.createElement("p");
    ansage.className = "visually-hidden ws-frage__ansage";
    ansage.setAttribute("aria-live", "polite");

    liste.parentNode.insertBefore(gruppe, liste);
    liste.parentNode.insertBefore(ansage, liste);
    liste.parentNode.removeChild(liste);
    frage.classList.add("ws-frage--aktiv");

    function waehlen(li) {
      var knopf = li.querySelector(".ws-opt__knopf");
      var fb = li.querySelector(".ws-opt__fb");
      var passt = li.getAttribute("data-passt") === "ja";
      li.classList.add("ws-opt--gewaehlt", passt ? "ws-opt--passt" : "ws-opt--nicht");
      li.querySelector(".ws-opt__sr").textContent = ", " + (passt ? WORT_PASST : WORT_NICHT).toLowerCase();
      knopf.setAttribute("aria-expanded", "true");
      fb.classList.add("show");
      /* erst leeren, dann setzen: dieselbe Antwort zweimal wird zweimal vorgelesen */
      ansage.textContent = "";
      setTimeout(function () { ansage.textContent = fb.textContent.replace(/\s+/g, " ").trim(); }, 60);
    }

    var knoepfe = Array.prototype.slice.call(gruppe.querySelectorAll(".ws-opt__knopf"));
    knoepfe.forEach(function (k, i) {
      k.addEventListener("click", function () { waehlen(k.parentNode); });
      /* Pfeiltasten wandern zwischen den Antworten einer Frage, Pos1 und Ende springen. */
      k.addEventListener("keydown", function (e) {
        var ziel = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { ziel = knoepfe[(i + 1) % knoepfe.length]; }
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { ziel = knoepfe[(i - 1 + knoepfe.length) % knoepfe.length]; }
        else if (e.key === "Home") { ziel = knoepfe[0]; }
        else if (e.key === "End") { ziel = knoepfe[knoepfe.length - 1]; }
        if (ziel) { e.preventDefault(); ziel.focus(); }
      });
    });

    return {
      zuruecksetzen: function () {
        Array.prototype.forEach.call(gruppe.children, function (li) {
          li.classList.remove("ws-opt--gewaehlt", "ws-opt--passt", "ws-opt--nicht");
          li.querySelector(".ws-opt__sr").textContent = "";
          li.querySelector(".ws-opt__knopf").setAttribute("aria-expanded", "false");
          li.querySelector(".ws-opt__fb").classList.remove("show");
        });
        ansage.textContent = "";
      }
    };
  }

  function start() {
    var fragen = document.querySelectorAll("main.content .ws-frage");
    if (!fragen.length) { return; }
    var gruppen = [];   /* je Kasten „Prüfe dich“: { kasten, fragen: [] } */
    Array.prototype.forEach.call(fragen, function (f) {
      var gebaut = frageBauen(f);
      if (!gebaut) { return; }
      var kasten = f.closest(".ws-pruefe") || f.parentElement;
      var g = null;
      gruppen.forEach(function (x) { if (x.kasten === kasten) { g = x; } });
      if (!g) { g = { kasten: kasten, fragen: [] }; gruppen.push(g); }
      g.fragen.push(gebaut);
    });

    gruppen.forEach(function (g) {
      g.kasten.classList.add("ws-pruefe--aktiv");
      /* Einladung oben im Kasten, nur wenn man auch klicken kann */
      var ein = document.createElement("p");
      ein.className = "ws-pruefe__einladung";
      ein.textContent = EINLADUNG;
      g.kasten.insertBefore(ein, g.kasten.firstChild);

      var fuss = document.createElement("div");
      fuss.className = "ws-pruefe__fuss";
      var zurueck = document.createElement("button");
      zurueck.type = "button";
      zurueck.className = "ws-pruefe__zurueck";
      zurueck.textContent = "Fragen zurücksetzen";
      fuss.appendChild(zurueck);
      /* Der Knopf steht nach der letzten Frage, vor einer offenen Aufgabe („Sag es weiter“). */
      var letzte = g.kasten.querySelectorAll(".ws-frage--aktiv");
      letzte = letzte[letzte.length - 1];
      if (letzte && letzte.parentNode === g.kasten) { g.kasten.insertBefore(fuss, letzte.nextSibling); }
      else { g.kasten.appendChild(fuss); }

      zurueck.addEventListener("click", function () {
        g.fragen.forEach(function (f) { f.zuruecksetzen(); });
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
