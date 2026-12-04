/* Front page: today's date and the sections menu. */
(function () {
  "use strict";

  var today = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric"
  });
  document.querySelectorAll("[data-today]").forEach(function (n) { n.textContent = today; });

  var btn = document.getElementById("menu");
  var nav = document.getElementById("sections");
  if (!btn || !nav) return;

  var panel = document.createElement("div");
  panel.className = "menu-panel";
  panel.hidden = true;
  panel.innerHTML = nav.innerHTML;
  btn.parentNode.appendChild(panel);

  function setOpen(open) {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(panel.hidden);
  });
  document.addEventListener("click", function (e) {
    if (!panel.hidden && !panel.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();
