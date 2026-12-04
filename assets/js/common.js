/* Shared helpers for the game pages: toasts, dialogs, saving, sharing. */
(function () {
  "use strict";

  var G = (window.Game = {});

  G.$ = function (sel, root) { return (root || document).querySelector(sel); };
  G.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  G.el = function (tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  // Small string hash, used so saved progress resets when a puzzle changes.
  G.hash = function (str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  G.store = {
    get: function (key) {
      try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
    },
    set: function (key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    },
    remove: function (key) {
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
  };

  G.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  G.wait = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };

  /* Toasts ------------------------------------------------------------ */
  G.toast = function (message, ms) {
    var box = document.getElementById("toasts");
    if (!box) {
      box = G.el("div");
      box.id = "toasts";
      document.body.appendChild(box);
    }
    box.setAttribute("aria-live", "polite");
    var t = G.el("div", "toast", message);
    box.insertBefore(t, box.firstChild);
    if (ms !== 0) {
      setTimeout(function () {
        t.classList.add("is-leaving");
        setTimeout(function () { t.remove(); }, 300);
      }, ms || 1600);
    }
    return t;
  };

  /* Dialogs ------------------------------------------------------------ */
  G.openDialog = function (id) {
    var d = document.getElementById(id);
    if (!d || d.open) return;
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  };

  G.closeDialog = function (id) {
    var d = typeof id === "string" ? document.getElementById(id) : id;
    if (!d) return;
    if (typeof d.close === "function") d.close();
    else d.removeAttribute("open");
  };

  G.anyDialogOpen = function () {
    return G.$$("dialog").some(function (d) { return d.open; });
  };

  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open]");
    if (opener) { G.openDialog(opener.getAttribute("data-open")); return; }
    var closer = e.target.closest("[data-close]");
    if (closer) { G.closeDialog(closer.closest("dialog")); return; }
    // Click on the backdrop closes a dialog.
    if (e.target.tagName === "DIALOG") {
      var r = e.target.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) G.closeDialog(e.target);
    }
  });

  /* Sharing ------------------------------------------------------------ */
  G.copy = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = G.el("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (err) { reject(err); }
      ta.remove();
    });
  };

  G.share = function (text) {
    var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      navigator.share({ text: text }).catch(function () { /* cancelled */ });
      return;
    }
    G.copy(text).then(
      function () { G.toast("Copied results to clipboard"); },
      function () { G.toast("Couldn’t copy. Try again."); }
    );
  };

  /* Start screen ------------------------------------------------------- */
  // opts.finished: true if the saved game is already over
  // opts.onPlay: called when the player leaves the start screen
  G.splash = function (opts) {
    var splash = document.getElementById("splash");
    var play = document.getElementById("play");
    if (!splash || !play) { opts.onPlay(); return; }
    if (opts.finished) play.textContent = "See results";
    else if (opts.inProgress) play.textContent = "Continue";
    play.addEventListener("click", function () {
      splash.hidden = true;
      document.body.classList.remove("on-splash");
      opts.onPlay();
    });
    play.focus({ preventScroll: true });
  };

  /* Fill in the puzzle date and editor wherever they appear. */
  G.fillMeta = function () {
    var P = window.PUZZLES || {};
    G.$$("[data-puzzle-date]").forEach(function (n) { n.textContent = P.date || ""; });
    G.$$("[data-editor]").forEach(function (n) {
      n.textContent = P.editor || "";
      n.hidden = !P.editor;
    });
  };

  G.formatTime = function (seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  };

  document.addEventListener("DOMContentLoaded", G.fillMeta);

  /* Top-bar menu ------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    var btn = G.$("[data-games-menu]");
    if (!btn) return;
    var panel = G.el("nav", "games-menu");
    panel.setAttribute("aria-label", "Menu");
    panel.hidden = true;
    panel.innerHTML =
      '<a href="../">Front page</a><a href="./">All games</a><hr>' +
      '<a href="redacted.html">Redacted</a><a href="classified.html">Classified</a><a href="brief.html">The Brief</a>';
    btn.parentNode.appendChild(panel);
    function setOpen(open) {
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(panel.hidden); });
    document.addEventListener("click", function (e) { if (!panel.hidden && !panel.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  });
})();
