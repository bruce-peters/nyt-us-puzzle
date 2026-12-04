/* Redacted: recover a five-letter word in six guesses. */
(function () {
  "use strict";

  var P = window.PUZZLES.redacted;
  var ANSWER = String(P.answer).trim().toUpperCase();
  var LEN = ANSWER.length;
  var ROWS = 6;
  var KEY = "fe:redacted:" + Game.hash(JSON.stringify(P));
  var PRAISE = ["Scoop!", "Front page", "Above the fold", "Breaking news", "Made deadline", "Stop the presses"];
  var EMOJI = { correct: "🟩", present: "🟨", absent: "⬜" };
  var RANK = { absent: 1, present: 2, correct: 3 };

  var valid = new Set((window.WORDS || []).map(function (w) { return w.toUpperCase(); }));
  valid.add(ANSWER);
  (P.extraWords || []).forEach(function (w) { valid.add(String(w).trim().toUpperCase()); });

  var saved = Game.store.get(KEY);
  var state = saved && Array.isArray(saved.guesses) ? saved : { guesses: [], status: "playing" };
  var current = "";
  var busy = false;
  var started = false;

  var boardEl = Game.$("#board");
  var kbEl = Game.$("#keyboard");
  var rows = [];
  var keys = {};

  /* Build the board ------------------------------------------------------ */
  for (var r = 0; r < ROWS; r++) {
    var row = Game.el("div", "rd-row");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Row " + (r + 1));
    for (var c = 0; c < LEN; c++) row.appendChild(Game.el("div", "rd-tile"));
    rows.push(row);
    boardEl.appendChild(row);
  }
  boardEl.style.gridTemplateRows = "repeat(" + ROWS + ", 1fr)";
  Game.$$(".rd-row", boardEl).forEach(function (rw) { rw.style.gridTemplateColumns = "repeat(" + LEN + ", 1fr)"; });
  boardEl.style.aspectRatio = LEN + " / " + ROWS;

  /* Build the keyboard ---------------------------------------------------- */
  var BACKSPACE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z"/></svg>';
  ["QWERTYUIOP", "ASDFGHJKL", "+ZXCVBNM-"].forEach(function (line) {
    var kr = Game.el("div", "kb-row");
    line.split("").forEach(function (ch) {
      var b = Game.el("button", "kb-key");
      b.type = "button";
      if (ch === "+") {
        b.classList.add("wide");
        b.textContent = "Enter";
        b.dataset.key = "ENTER";
      } else if (ch === "-") {
        b.classList.add("wide");
        b.innerHTML = BACKSPACE_SVG;
        b.setAttribute("aria-label", "Backspace");
        b.dataset.key = "BACKSPACE";
      } else {
        b.textContent = ch;
        b.dataset.key = ch;
        keys[ch] = b;
      }
      kr.appendChild(b);
    });
    kbEl.appendChild(kr);
  });

  kbEl.addEventListener("click", function (e) {
    var b = e.target.closest(".kb-key");
    if (!b) return;
    b.blur();
    press(b.dataset.key);
  });

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || Game.anyDialogOpen()) return;
    if (e.key === "Enter") { e.preventDefault(); press("ENTER"); }
    else if (e.key === "Backspace") press("BACKSPACE");
    else if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase());
  });

  /* Logic ------------------------------------------------------------------ */
  function score(guess) {
    var result = new Array(LEN).fill("absent");
    var left = {};
    for (var i = 0; i < LEN; i++) {
      if (guess[i] === ANSWER[i]) result[i] = "correct";
      else left[ANSWER[i]] = (left[ANSWER[i]] || 0) + 1;
    }
    for (var j = 0; j < LEN; j++) {
      if (result[j] !== "correct" && left[guess[j]] > 0) {
        result[j] = "present";
        left[guess[j]]--;
      }
    }
    return result;
  }

  function save() { Game.store.set(KEY, state); }

  function drawCurrent() {
    var row = rows[state.guesses.length];
    if (!row) return;
    Array.prototype.forEach.call(row.children, function (tile, i) {
      var ch = current[i] || "";
      if (tile.textContent !== ch) {
        tile.textContent = ch;
        if (ch) tile.dataset.state = "tbd";
        else delete tile.dataset.state;
      }
    });
  }

  function paintRow(index, guess, result, animate) {
    var tiles = rows[index].children;
    if (!animate) {
      for (var i = 0; i < LEN; i++) {
        tiles[i].textContent = guess[i];
        tiles[i].dataset.state = result[i];
      }
      return Promise.resolve();
    }
    return new Promise(function (resolve) {
      Array.prototype.forEach.call(tiles, function (tile, i) {
        setTimeout(function () {
          tile.classList.add("flip");
          setTimeout(function () { tile.dataset.state = result[i]; }, 250);
          setTimeout(function () {
            tile.classList.remove("flip");
            if (i === LEN - 1) resolve();
          }, 500);
        }, i * 300);
      });
    });
  }

  function paintKeys() {
    var best = {};
    state.guesses.forEach(function (g) {
      var res = score(g);
      for (var i = 0; i < LEN; i++) {
        if (!best[g[i]] || RANK[res[i]] > RANK[best[g[i]]]) best[g[i]] = res[i];
      }
    });
    Object.keys(best).forEach(function (ch) { if (keys[ch]) keys[ch].dataset.state = best[ch]; });
  }

  function press(key) {
    if (!started || busy || state.status !== "playing") return;
    if (key === "ENTER") submit();
    else if (key === "BACKSPACE") { current = current.slice(0, -1); drawCurrent(); }
    else if (/^[A-Z]$/.test(key) && current.length < LEN) { current += key; drawCurrent(); }
  }

  function shakeRow() {
    var row = rows[state.guesses.length];
    row.classList.remove("shake");
    void row.offsetWidth;
    row.classList.add("shake");
    setTimeout(function () { row.classList.remove("shake"); }, 600);
  }

  function submit() {
    if (current.length < LEN) { shakeRow(); Game.toast("Not enough letters"); return; }
    if (!P.allowAnyGuess && !valid.has(current)) { shakeRow(); Game.toast("Not in word list"); return; }

    busy = true;
    var guess = current;
    var index = state.guesses.length;
    current = "";
    state.guesses.push(guess);
    if (guess === ANSWER) state.status = "won";
    else if (state.guesses.length >= ROWS) state.status = "lost";
    save();

    paintRow(index, guess, score(guess), true).then(function () {
      paintKeys();
      busy = false;
      if (state.status === "won") {
        Game.toast(PRAISE[Math.min(index, PRAISE.length - 1)], 2000);
        Array.prototype.forEach.call(rows[index].children, function (tile, i) {
          setTimeout(function () { tile.classList.add("bounce"); }, i * 100);
        });
        setTimeout(showResults, 2200);
      } else if (state.status === "lost") {
        Game.toast(ANSWER, 3500);
        setTimeout(showResults, 2200);
      }
    });
  }

  /* Results ----------------------------------------------------------------- */
  function gridText() {
    return state.guesses.map(function (g) {
      return score(g).map(function (s) { return EMOJI[s]; }).join("");
    }).join("\n");
  }

  function shareText() {
    var tally = state.status === "won" ? state.guesses.length : "X";
    return "Redacted, " + (window.PUZZLES.date || "") + "\n" + tally + "/" + ROWS + "\n\n" + gridText();
  }

  function showResults() {
    var won = state.status === "won";
    Game.$("#res-title").textContent = won ? PRAISE[Math.min(state.guesses.length - 1, PRAISE.length - 1)] : "Still classified";
    Game.$("#res-lede").textContent = won
      ? "You recovered the word in " + state.guesses.length + (state.guesses.length === 1 ? " guess." : " guesses.")
      : "The missing word was " + ANSWER + ".";
    Game.$("#res-grid").textContent = gridText();
    var note = Game.$("#res-note");
    note.textContent = P.note || "";
    note.hidden = !P.note;
    Game.openDialog("results");
  }

  Game.$("#share").addEventListener("click", function () { Game.share(shareText()); });
  Game.$("#reset").addEventListener("click", function () {
    Game.store.remove(KEY);
    location.reload();
  });

  /* Start --------------------------------------------------------------- */
  state.guesses.forEach(function (g, i) { paintRow(i, g, score(g), false); });
  paintKeys();

  Game.splash({
    finished: state.status !== "playing",
    inProgress: state.guesses.length > 0,
    onPlay: function () {
      started = true;
      if (state.status !== "playing") showResults();
      else if (!state.guesses.length && !Game.store.get("fe:seen-help:redacted")) {
        Game.store.set("fe:seen-help:redacted", 1);
        Game.openDialog("help");
      }
    }
  });
})();
