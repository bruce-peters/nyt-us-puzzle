/* The Brief: a mini crossword. */
(function () {
  "use strict";

  var P = window.PUZZLES.brief;
  var KEY = "fe:brief:" + Game.hash(JSON.stringify(P));
  var ROWS_TXT = P.grid.map(function (r) { return String(r).toUpperCase(); });
  var H = ROWS_TXT.length;
  var W = Math.max.apply(null, ROWS_TXT.map(function (r) { return r.length; }));

  /* Parse the grid -------------------------------------------------------- */
  var cells = [];
  for (var r = 0; r < H; r++) {
    cells.push([]);
    for (var c = 0; c < W; c++) {
      var ch = ROWS_TXT[r][c] || "#";
      cells[r].push({ r: r, c: c, black: ch === "#" || ch === ".", answer: ch, num: 0, a: -1, d: -1 });
    }
  }
  function isOpen(rr, cc) { return rr >= 0 && rr < H && cc >= 0 && cc < W && !cells[rr][cc].black; }

  var entries = [];
  var n = 0;
  cells.forEach(function (row) {
    row.forEach(function (cell) {
      if (cell.black) return;
      var startA = !isOpen(cell.r, cell.c - 1) && isOpen(cell.r, cell.c + 1);
      var startD = !isOpen(cell.r - 1, cell.c) && isOpen(cell.r + 1, cell.c);
      if (startA || startD) cell.num = ++n;
      if (startA) addEntry("across", cell, 0, 1);
      if (startD) addEntry("down", cell, 1, 0);
    });
  });
  function addEntry(dir, start, dr, dc) {
    var e = { dir: dir, num: start.num, cells: [] };
    var rr = start.r, cc = start.c;
    while (isOpen(rr, cc)) { e.cells.push(cells[rr][cc]); rr += dr; cc += dc; }
    var clueSet = P[dir] || {};
    e.clue = clueSet[e.num] || clueSet[String(e.num)] || "";
    if (!e.clue) console.warn("The Brief: no clue for " + e.num + " " + dir);
    var idx = entries.length;
    e.cells.forEach(function (cl) { if (dir === "across") cl.a = idx; else cl.d = idx; });
    entries.push(e);
  }
  // Across clues first, then down, in number order.
  var order = entries.map(function (e, i) { return i; }).sort(function (x, y) {
    var ex = entries[x], ey = entries[y];
    if (ex.dir !== ey.dir) return ex.dir === "across" ? -1 : 1;
    return ex.num - ey.num;
  });

  /* State --------------------------------------------------------------- */
  function emptyFill() { return cells.map(function (row) { return row.map(function () { return ""; }); }); }
  var saved = Game.store.get(KEY);
  var state = saved && Array.isArray(saved.fill) && saved.fill.length === H ? saved : {
    fill: emptyFill(), seconds: 0, status: "playing", wrong: {}, revealed: {}
  };
  var first = entries[order[0]];
  var cur = { r: first.cells[0].r, c: first.cells[0].c, dir: first.dir };
  var started = false;
  var paused = false;
  var wasFull = isFull();

  /* Build the DOM ------------------------------------------------------- */
  var gridEl = Game.$("#grid");
  gridEl.style.gridTemplateColumns = "repeat(" + W + ", 1fr)";
  cells.forEach(function (row) {
    row.forEach(function (cell) {
      var div = Game.el("div", "br-cell" + (cell.black ? " black" : ""));
      if (!cell.black) {
        if (cell.num) div.appendChild(Game.el("span", "br-num", String(cell.num)));
        cell.letterEl = Game.el("span", "br-letter");
        div.appendChild(cell.letterEl);
        div.addEventListener("mousedown", function (e) { e.preventDefault(); clickCell(cell); });
        div.addEventListener("touchend", function (e) { e.preventDefault(); clickCell(cell); });
      }
      cell.el = div;
      gridEl.appendChild(div);
    });
  });

  ["across", "down"].forEach(function (dir) {
    var list = Game.$("#clues-" + dir);
    order.forEach(function (i) {
      var e = entries[i];
      if (e.dir !== dir) return;
      var li = Game.el("li");
      li.appendChild(Game.el("span", "n", String(e.num)));
      li.appendChild(Game.el("span", "t", e.clue));
      li.addEventListener("click", function () { goEntry(i); });
      e.li = li;
      list.appendChild(li);
    });
  });

  /* Helpers ------------------------------------------------------------- */
  function key(cell) { return cell.r + "," + cell.c; }
  function letter(cell) { return state.fill[cell.r][cell.c]; }
  function entryIndex(cell, dir) { return dir === "across" ? cell.a : cell.d; }
  function currentCell() { return cells[cur.r][cur.c]; }
  function currentEntryIndex() {
    var cell = currentCell();
    var i = entryIndex(cell, cur.dir);
    if (i === -1) { cur.dir = cur.dir === "across" ? "down" : "across"; i = entryIndex(cell, cur.dir); }
    return i;
  }
  function isFull() {
    return cells.every(function (row) { return row.every(function (cl) { return cl.black || state.fill[cl.r][cl.c]; }); });
  }
  function isCorrect() {
    return cells.every(function (row) { return row.every(function (cl) { return cl.black || state.fill[cl.r][cl.c] === cl.answer; }); });
  }
  function playing() { return started && !paused && state.status === "playing"; }
  function save() { Game.store.set(KEY, state); }

  /* Render -------------------------------------------------------------- */
  function render() {
    var ei = currentEntryIndex();
    var entry = entries[ei];
    var crossIdx = entryIndex(currentCell(), cur.dir === "across" ? "down" : "across");
    var done = state.status !== "playing";

    cells.forEach(function (row) {
      row.forEach(function (cl) {
        if (cl.black) return;
        cl.letterEl.textContent = letter(cl);
        cl.el.classList.toggle("active", !done && cl.r === cur.r && cl.c === cur.c);
        cl.el.classList.toggle("in-word", !done && entry.cells.indexOf(cl) !== -1);
        cl.el.classList.toggle("wrong", !!state.wrong[key(cl)] && letter(cl) !== cl.answer);
        cl.el.classList.toggle("revealed", !!state.revealed[key(cl)]);
        cl.el.setAttribute("aria-label", (cl.num ? cl.num + ", " : "") + (letter(cl) || "blank"));
      });
    });
    gridEl.classList.toggle("solved", state.status === "solved");

    Game.$("#clue-num").textContent = entry.num + (entry.dir === "across" ? "A" : "D");
    Game.$("#clue-text").textContent = entry.clue;

    entries.forEach(function (e, i) {
      if (!e.li) return;
      e.li.classList.toggle("current", i === ei);
      e.li.classList.toggle("cross", i === crossIdx && i !== ei);
      e.li.classList.toggle("done", e.cells.every(function (cl) { return letter(cl); }));
    });
    var activeLi = entry.li;
    if (activeLi && activeLi.scrollIntoView && window.innerWidth > 760) activeLi.scrollIntoView({ block: "nearest" });

    Game.$$(".br-tools button").forEach(function (b) { b.disabled = done; });
  }

  /* Movement ------------------------------------------------------------- */
  function select(cell, dir) {
    cur.r = cell.r;
    cur.c = cell.c;
    if (dir) cur.dir = dir;
    if (entryIndex(cell, cur.dir) === -1) cur.dir = cur.dir === "across" ? "down" : "across";
    render();
  }

  function clickCell(cell) {
    if (!started) return;
    if (cell.r === cur.r && cell.c === cur.c) {
      var other = cur.dir === "across" ? "down" : "across";
      if (entryIndex(cell, other) !== -1) cur.dir = other;
      render();
    } else {
      select(cell);
    }
  }

  function goEntry(i) {
    var e = entries[i];
    var target = e.cells.filter(function (cl) { return !letter(cl); })[0] || e.cells[0];
    select(target, e.dir);
  }

  function stepEntry(delta) {
    var pos = order.indexOf(currentEntryIndex());
    var next = order[(pos + delta + order.length) % order.length];
    goEntry(next);
  }

  function nextEmptyEntry() {
    var pos = order.indexOf(currentEntryIndex());
    for (var k = 1; k <= order.length; k++) {
      var i = order[(pos + k) % order.length];
      if (entries[i].cells.some(function (cl) { return !letter(cl); })) return i;
    }
    return -1;
  }

  function advance() {
    var e = entries[currentEntryIndex()];
    var pos = e.cells.indexOf(currentCell());
    var later = e.cells.slice(pos + 1).filter(function (cl) { return !letter(cl); })[0];
    if (later) return select(later);
    var earlier = e.cells.slice(0, pos).filter(function (cl) { return !letter(cl); })[0];
    if (earlier) return select(earlier);
    var ni = nextEmptyEntry();
    if (ni !== -1) return goEntry(ni);
    render();
  }

  function moveBy(dr, dc) {
    var dir = dc !== 0 ? "across" : "down";
    if (cur.dir !== dir && entryIndex(currentCell(), dir) !== -1) { cur.dir = dir; render(); return; }
    var rr = cur.r + dr, cc = cur.c + dc;
    while (rr >= 0 && rr < H && cc >= 0 && cc < W) {
      if (!cells[rr][cc].black) { select(cells[rr][cc], dir); return; }
      rr += dr; cc += dc;
    }
  }

  /* Editing ------------------------------------------------------------- */
  function type(ch) {
    var cell = currentCell();
    if (state.revealed[key(cell)]) { advance(); return; }
    state.fill[cell.r][cell.c] = ch;
    delete state.wrong[key(cell)];
    afterEdit();
    advance();
  }

  function backspace() {
    var cell = currentCell();
    if (letter(cell) && !state.revealed[key(cell)]) {
      state.fill[cell.r][cell.c] = "";
      afterEdit();
      render();
      return;
    }
    var e = entries[currentEntryIndex()];
    var pos = e.cells.indexOf(cell);
    var prev;
    if (pos > 0) prev = e.cells[pos - 1];
    else {
      var oi = order.indexOf(currentEntryIndex());
      var pe = entries[order[(oi - 1 + order.length) % order.length]];
      prev = pe.cells[pe.cells.length - 1];
      cur.dir = pe.dir;
    }
    if (!state.revealed[key(prev)]) state.fill[prev.r][prev.c] = "";
    afterEdit();
    select(prev);
  }

  function afterEdit() {
    save();
    var full = isFull();
    if (full && isCorrect()) finish("solved");
    else if (full && !wasFull) Game.toast("Not quite. At least one square is off.", 2200);
    wasFull = full;
  }

  /* Tools --------------------------------------------------------------- */
  Game.$("#tool-clear").addEventListener("click", function () {
    if (state.status !== "playing") return;
    cells.forEach(function (row) {
      row.forEach(function (cl) { if (!cl.black && !state.revealed[key(cl)]) state.fill[cl.r][cl.c] = ""; });
    });
    state.wrong = {};
    wasFull = false;
    save();
    goEntry(order[0]);
  });

  Game.$("#tool-check").addEventListener("click", function () {
    if (state.status !== "playing") return;
    var bad = 0;
    cells.forEach(function (row) {
      row.forEach(function (cl) {
        if (!cl.black && letter(cl) && letter(cl) !== cl.answer) { state.wrong[key(cl)] = true; bad++; }
      });
    });
    save();
    render();
    if (!bad) Game.toast(isFull() ? "All correct" : "No mistakes so far");
  });

  Game.$("#tool-reveal").addEventListener("click", function () {
    if (state.status !== "playing") return;
    if (!window.confirm("Reveal the whole puzzle? This stops the clock.")) return;
    cells.forEach(function (row) {
      row.forEach(function (cl) {
        if (cl.black) return;
        if (letter(cl) !== cl.answer) {
          state.fill[cl.r][cl.c] = cl.answer;
          state.revealed[key(cl)] = true;
        }
      });
    });
    state.wrong = {};
    finish("revealed");
  });

  /* Timer --------------------------------------------------------------- */
  var timerEl = Game.$("#timer-text");
  function drawTimer() { timerEl.textContent = Game.formatTime(state.seconds); }
  setInterval(function () {
    if (!playing() || document.hidden) return;
    state.seconds++;
    drawTimer();
    if (state.seconds % 5 === 0) save();
  }, 1000);

  var pauseBtn = Game.$("#pause");
  function setPaused(p) {
    if (state.status !== "playing") p = false;
    paused = p;
    Game.$("#paused").hidden = !p;
    Game.$("#layout").classList.toggle("is-paused", p);
    pauseBtn.setAttribute("aria-label", p ? "Resume" : "Pause");
    pauseBtn.innerHTML = p ? PLAY_SVG : PAUSE_SVG;
    save();
  }
  var PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
  pauseBtn.addEventListener("click", function () { setPaused(!paused); });
  Game.$("#resume").addEventListener("click", function () { setPaused(false); });

  /* Finish -------------------------------------------------------------- */
  function finish(status) {
    state.status = status;
    save();
    render();
    pauseBtn.disabled = true;
    setTimeout(showResults, status === "solved" ? 700 : 300);
  }

  function showResults() {
    var solved = state.status === "solved";
    Game.$("#res-title").textContent = solved ? "Case closed" : "Answers revealed";
    Game.$("#res-lede").textContent = solved
      ? "You solved The Brief in " + Game.formatTime(state.seconds) + "."
      : "Here’s the completed grid. Try another puzzle or reset this one.";
    var note = Game.$("#res-note");
    note.textContent = P.note || "";
    note.hidden = !P.note;
    Game.$("#share").hidden = !solved;
    Game.openDialog("results");
  }

  Game.$("#share").addEventListener("click", function () {
    Game.share("The Brief, " + (window.PUZZLES.date || "") + "\nSolved in " + Game.formatTime(state.seconds));
  });
  Game.$("#reset").addEventListener("click", function () {
    Game.store.remove(KEY);
    location.reload();
  });

  /* Input --------------------------------------------------------------- */
  document.addEventListener("keydown", function (e) {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey || Game.anyDialogOpen()) return;
    var k = e.key;
    if (/^[a-z]$/i.test(k)) { e.preventDefault(); type(k.toUpperCase()); }
    else if (k === "Backspace" || k === "Delete") { e.preventDefault(); backspace(); }
    else if (k === "ArrowRight") { e.preventDefault(); moveBy(0, 1); }
    else if (k === "ArrowLeft") { e.preventDefault(); moveBy(0, -1); }
    else if (k === "ArrowDown") { e.preventDefault(); moveBy(1, 0); }
    else if (k === "ArrowUp") { e.preventDefault(); moveBy(-1, 0); }
    else if (k === "Tab" || k === "Enter") { e.preventDefault(); stepEntry(e.shiftKey ? -1 : 1); }
    else if (k === " ") { e.preventDefault(); clickCell(currentCell()); }
  });

  Game.$("#clue-prev").addEventListener("click", function (e) { e.stopPropagation(); if (playing()) stepEntry(-1); });
  Game.$("#clue-next").addEventListener("click", function (e) { e.stopPropagation(); if (playing()) stepEntry(1); });
  Game.$("#cluebar").addEventListener("click", function () { if (playing()) clickCell(currentCell()); });

  // On-screen keyboard for phones and tablets.
  var kbEl = Game.$("#keyboard");
  var BACKSPACE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z"/></svg>';
  ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM-"].forEach(function (line) {
    var kr = Game.el("div", "kb-row");
    line.split("").forEach(function (ch) {
      var b = Game.el("button", "kb-key");
      b.type = "button";
      if (ch === "-") {
        b.classList.add("wide");
        b.innerHTML = BACKSPACE_SVG;
        b.setAttribute("aria-label", "Backspace");
        b.dataset.key = "BACKSPACE";
      } else {
        b.textContent = ch;
        b.dataset.key = ch;
      }
      kr.appendChild(b);
    });
    kbEl.appendChild(kr);
  });
  window.addEventListener("touchstart", function () { document.body.classList.add("touch"); }, { once: true, passive: true });
  kbEl.addEventListener("click", function (e) {
    var b = e.target.closest(".kb-key");
    if (!b || !playing()) return;
    if (b.dataset.key === "BACKSPACE") backspace();
    else type(b.dataset.key);
  });

  /* Start --------------------------------------------------------------- */
  drawTimer();
  render();
  if (state.status !== "playing") pauseBtn.disabled = true;

  Game.splash({
    finished: state.status !== "playing",
    inProgress: state.seconds > 0,
    onPlay: function () {
      started = true;
      if (state.status !== "playing") showResults();
      else {
        goEntry(order[0]);
        if (!state.seconds && !Game.store.get("fe:seen-help:brief")) {
          Game.store.set("fe:seen-help:brief", 1);
          Game.openDialog("help");
        }
      }
    }
  });
})();
