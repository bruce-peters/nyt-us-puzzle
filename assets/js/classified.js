/* Connections: sort sixteen words into four groups of four. */
(function () {
  "use strict";

  var P = window.PUZZLES.classified;
  var KEY = "fe:classified:" + Game.hash(JSON.stringify(P));
  var MAX_MISTAKES = 4;
  var LEVELS = ["Unclassified", "Confidential", "Secret", "Top Secret"];
  var EMOJI = ["🟨", "🟩", "🟦", "🟪"];

  var groups = P.groups.map(function (g, i) {
    return {
      title: g.title,
      note: g.note || "",
      level: i,
      words: g.words.map(function (w) { return String(w).trim().toUpperCase(); })
    };
  });
  var allWords = [];
  groups.forEach(function (g) { allWords = allWords.concat(g.words); });

  var saved = Game.store.get(KEY);
  var state = saved && Array.isArray(saved.order) ? saved : {
    order: Game.shuffle(allWords),
    solved: [],        // group indexes, in the order they were found or revealed
    found: [],         // group indexes the player actually got
    mistakes: 0,
    history: [],       // each guess: four words
    status: "playing"
  };
  var selected = [];
  var busy = false;

  var solvedEl = Game.$("#solved");
  var gridEl = Game.$("#grid");
  var dotsEl = Game.$("#dots");
  var submitBtn = Game.$("#submit");
  var clearBtn = Game.$("#deselect");
  var shuffleBtn = Game.$("#shuffle");

  function groupOf(word) {
    for (var i = 0; i < groups.length; i++) if (groups[i].words.indexOf(word) !== -1) return i;
    return -1;
  }

  function save() { Game.store.set(KEY, state); }

  /* Rendering -------------------------------------------------------------- */
  function barFor(gi) {
    var g = groups[gi];
    var bar = Game.el("div", "cl-bar lvl-" + g.level);
    bar.appendChild(Game.el("h3", null, g.title));
    bar.appendChild(Game.el("p", null, g.words.join(", ")));
    return bar;
  }

  function renderSolved(fresh) {
    solvedEl.innerHTML = "";
    state.solved.forEach(function (gi) { solvedEl.appendChild(barFor(gi)); });
    if (fresh && solvedEl.lastChild) solvedEl.lastChild.classList.add("pop");
  }

  function fit(tile) {
    var size = window.innerWidth <= 520 ? 15 : 18;
    tile.style.fontSize = size + "px";
    while (tile.scrollWidth > tile.clientWidth && size > 9) {
      size -= 0.5;
      tile.style.fontSize = size + "px";
    }
  }

  function renderGrid() {
    gridEl.innerHTML = "";
    state.order.forEach(function (word) {
      if (state.solved.indexOf(groupOf(word)) !== -1) return;
      var b = Game.el("button", "cl-tile", word);
      b.type = "button";
      b.dataset.word = word;
      b.setAttribute("aria-pressed", selected.indexOf(word) !== -1 ? "true" : "false");
      gridEl.appendChild(b);
    });
    Game.$$(".cl-tile", gridEl).forEach(fit);
  }

  function renderControls() {
    dotsEl.innerHTML = "";
    for (var i = 0; i < MAX_MISTAKES; i++) {
      dotsEl.appendChild(Game.el("span", "cl-dot" + (i >= MAX_MISTAKES - state.mistakes ? " used" : "")));
    }
    var playing = state.status === "playing";
    submitBtn.disabled = !playing || selected.length !== 4;
    clearBtn.disabled = !playing || selected.length === 0;
    shuffleBtn.disabled = !playing;
    Game.$("#controls").hidden = !playing;
    Game.$("#after").hidden = playing;
  }

  function render(fresh) {
    renderSolved(fresh);
    renderGrid();
    renderControls();
  }

  /* Interaction ------------------------------------------------------------ */
  gridEl.addEventListener("click", function (e) {
    var b = e.target.closest(".cl-tile");
    if (!b || busy || state.status !== "playing") return;
    var w = b.dataset.word;
    var at = selected.indexOf(w);
    if (at !== -1) selected.splice(at, 1);
    else if (selected.length < 4) selected.push(w);
    else return;
    b.setAttribute("aria-pressed", at === -1 ? "true" : "false");
    renderControls();
  });

  shuffleBtn.addEventListener("click", function () {
    var solvedWords = state.order.filter(function (w) { return state.solved.indexOf(groupOf(w)) !== -1; });
    var rest = state.order.filter(function (w) { return solvedWords.indexOf(w) === -1; });
    state.order = solvedWords.concat(Game.shuffle(rest));
    save();
    renderGrid();
  });

  clearBtn.addEventListener("click", function () {
    selected = [];
    renderGrid();
    renderControls();
  });

  submitBtn.addEventListener("click", submit);

  function tilesFor(words) {
    return Game.$$(".cl-tile", gridEl).filter(function (t) { return words.indexOf(t.dataset.word) !== -1; });
  }

  // Like the NYT: swap the group's tiles into the top unsolved row, sliding every moved tile (FLIP).
  function swapToTop(words) {
    var before = {};
    Game.$$(".cl-tile", gridEl).forEach(function (t) { before[t.dataset.word] = t.getBoundingClientRect(); });
    var free = state.order.filter(function (w) { return state.solved.indexOf(groupOf(w)) === -1; });
    var top = free.slice(0, 4);
    var outgoing = top.filter(function (w) { return words.indexOf(w) === -1; });
    var incoming = free.filter(function (w) { return words.indexOf(w) !== -1 && top.indexOf(w) === -1; });
    incoming.forEach(function (w, i) {
      var a = state.order.indexOf(w), b = state.order.indexOf(outgoing[i]);
      state.order[a] = outgoing[i];
      state.order[b] = w;
    });
    if (!incoming.length) return Game.wait(150);
    renderGrid();
    Game.$$(".cl-tile", gridEl).forEach(function (t) {
      var was = before[t.dataset.word], now = t.getBoundingClientRect();
      if (!was || (was.left === now.left && was.top === now.top)) return;
      t.style.transition = "none";
      t.style.transform = "translate(" + (was.left - now.left) + "px," + (was.top - now.top) + "px)";
      t.getBoundingClientRect(); // flush so the start position paints
      t.style.transition = "transform 0.5s ease-in-out";
      t.style.transform = "";
    });
    return Game.wait(550);
  }

  function submit() {
    if (busy || selected.length !== 4 || state.status !== "playing") return;
    var guessKey = selected.slice().sort().join("|");
    var repeat = state.history.some(function (h) { return h.slice().sort().join("|") === guessKey; });
    if (repeat) { Game.toast("Already guessed"); return; }

    busy = true;
    var guess = selected.slice();
    state.history.push(guess);

    // Hop the selected tiles in grid order.
    var tiles = Game.$$(".cl-tile", gridEl).filter(function (t) { return guess.indexOf(t.dataset.word) !== -1; });
    tiles.forEach(function (t, i) {
      setTimeout(function () {
        t.classList.add("jump");
        setTimeout(function () { t.classList.remove("jump"); }, 300);
      }, i * 90);
    });

    Game.wait(tiles.length * 90 + 350).then(function () {
      var counts = groups.map(function (g, gi) {
        if (state.solved.indexOf(gi) !== -1) return 0;
        return guess.filter(function (w) { return g.words.indexOf(w) !== -1; }).length;
      });
      var hit = counts.indexOf(4);

      if (hit !== -1) {
        swapToTop(guess).then(function () {
          state.solved.push(hit);
          state.found.push(hit);
          selected = [];
          if (state.solved.length === groups.length) state.status = "won";
          save();
          render(true);
          busy = false;
          if (state.status === "won") setTimeout(showResults, 1200);
        });
        return;
      }

      state.mistakes++;
      var oneAway = Math.max.apply(null, counts) === 3;
      tilesFor(guess).forEach(function (t) {
        t.classList.add("shake");
        setTimeout(function () { t.classList.remove("shake"); }, 600);
      });
      if (oneAway) Game.toast("One away…");

      if (state.mistakes >= MAX_MISTAKES) {
        state.status = "lost";
        selected = [];
        save();
        renderControls();
        revealRest();
      } else {
        save();
        renderControls();
        busy = false;
      }
    });
  }

  function revealRest() {
    var remaining = groups.map(function (g, i) { return i; }).filter(function (i) { return state.solved.indexOf(i) === -1; });
    Game.toast("Next time", 1400);
    var step = function () {
      if (!remaining.length) {
        busy = false;
        setTimeout(showResults, 900);
        return;
      }
      var gi = remaining.shift();
      swapToTop(groups[gi].words).then(function () {
        state.solved.push(gi);
        save();
        renderSolved(true);
        renderGrid();
        setTimeout(step, 500);
      });
    };
    setTimeout(step, 900);
  }

  /* Results ----------------------------------------------------------------- */
  function gridText() {
    return state.history.map(function (h) {
      return h.map(function (w) { return EMOJI[groups[groupOf(w)].level] || "⬜"; }).join("");
    }).join("\n");
  }

  function shareText() {
    return "Connections, " + (window.PUZZLES.date || "") + "\n" + gridText();
  }

  function showResults() {
    var won = state.status === "won";
    var title = !won ? "Case not closed" : state.mistakes === 0 ? "Flawless" : state.mistakes === 1 ? "Sharp work" : state.mistakes === 2 ? "Solid" : "Close call";
    Game.$("#res-title").textContent = title;
    Game.$("#res-lede").textContent = won
      ? "You declassified all four files" + (state.mistakes ? " with " + state.mistakes + (state.mistakes === 1 ? " mistake." : " mistakes.") : " without a mistake.")
      : "You found " + state.found.length + " of 4 groups.";
    Game.$("#res-grid").textContent = gridText();

    var recap = Game.$("#res-recap");
    recap.innerHTML = "";
    groups.forEach(function (g) {
      var item = Game.el("div", "cl-recap-item lvl-" + g.level);
      item.appendChild(Game.el("strong", null, g.title));
      item.appendChild(Game.el("span", null, g.words.join(", ")));
      if (g.note) item.appendChild(Game.el("p", null, g.note));
      recap.appendChild(item);
    });
    Game.openDialog("results");
  }

  Game.$("#share").addEventListener("click", function () { Game.share(shareText()); });
  Game.$("#view-results").addEventListener("click", showResults);
  Game.$("#reset").addEventListener("click", function () {
    Game.store.remove(KEY);
    location.reload();
  });

  /* Legend in the help dialog. */
  var legend = Game.$("#legend");
  LEVELS.forEach(function (name, i) {
    var li = Game.el("li");
    li.appendChild(Game.el("span", "lvl-" + i));
    li.appendChild(document.createTextNode(name + (i === 0 ? ", the most straightforward" : i === 3 ? ", the trickiest" : "")));
    legend.appendChild(li);
  });

  window.addEventListener("resize", function () { Game.$$(".cl-tile", gridEl).forEach(fit); });

  /* Start --------------------------------------------------------------- */
  render();
  Game.splash({
    finished: state.status !== "playing",
    inProgress: state.history.length > 0,
    onPlay: function () {
      Game.$$(".cl-tile", gridEl).forEach(fit);
      if (state.status !== "playing") showResults();
      else if (!state.history.length && !Game.store.get("fe:seen-help:classified")) {
        Game.store.set("fe:seen-help:classified", 1);
        Game.openDialog("help");
      }
    }
  });
})();
