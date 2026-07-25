/* ============================================================
   Gallery renderer — reads APPS from apps.js and builds the
   cards, topic chips, search filter, and grouping views.
   You shouldn't need to touch this when adding apps.
   ============================================================ */

(function () {
  "use strict";

  const grid = document.getElementById("gallery");
  const chipsEl = document.getElementById("topicChips");
  const searchEl = document.getElementById("search");
  const groupEl = document.getElementById("groupBy");
  const countEl = document.getElementById("count");

  /* apps.js failing to load (or a syntax error in it) must not leave
     a blank page with a console-only error. */
  if (typeof APPS === "undefined" || !Array.isArray(APPS)) {
    grid.innerHTML =
      '<p class="empty-note">Could not load the app registry — ' +
      "check <code>apps.js</code> for errors.</p>";
    return;
  }

  let activeTopic = null;

  /* Everything from the registry is escaped before it touches HTML,
     so a stray quote or bracket in a title can't break the markup. */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function topicsOf(app) {
    return Array.isArray(app.topics) ? app.topics : [];
  }

  /* Stable accent color per app, derived from its slug. */
  function hue(slug) {
    let h = 0;
    for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }

  function sourceLabel(s) {
    const icon = { book: "📖", course: "🎓", article: "📄", other: "💡" };
    return `${icon[s.type] || icon.other} ${esc(s.name)}${
      s.ref ? " · " + esc(s.ref) : ""
    }`;
  }

  function card(app) {
    const tags = topicsOf(app)
      .map((t) => `<span class="tag">${esc(t)}</span>`)
      .join("");
    const srcs = (app.sources || []).map(sourceLabel).join(" &nbsp; ");
    return `
      <a class="card" href="apps/${encodeURIComponent(app.slug)}/index.html" style="--hue:${hue(app.slug)}">
        <div class="card-band"></div>
        <div class="card-body">
          <h3>${esc(app.title)}</h3>
          <p>${esc(app.description)}</p>
          <div class="tags">${tags}</div>
          <div class="meta">${esc(app.date || "")}${srcs ? " &nbsp;·&nbsp; " + srcs : ""}</div>
        </div>
      </a>`;
  }

  function section(title, apps) {
    if (!apps.length) return "";
    return `<h2 class="group-title">${esc(title)}</h2>
            <div class="card-grid">${apps.map(card).join("")}</div>`;
  }

  function matches(app) {
    const q = searchEl.value.trim().toLowerCase();
    const topics = topicsOf(app);
    const topicOk = !activeTopic || topics.includes(activeTopic);
    const queryOk =
      !q ||
      (app.title + " " + app.description + " " + topics.join(" "))
        .toLowerCase()
        .includes(q);
    return topicOk && queryOk;
  }

  function byDateDesc(a, b) {
    return (b.date || "").localeCompare(a.date || "");
  }

  function render() {
    const visible = APPS.filter(matches);
    countEl.textContent = `${visible.length} of ${APPS.length} visualizations`;

    let html = "";
    const mode = groupEl.value;

    if (mode === "topic") {
      const topics = [...new Set(visible.flatMap(topicsOf))].sort();
      html = topics
        .map((t) =>
          section(
            t,
            visible.filter((a) => topicsOf(a).includes(t)).sort(byDateDesc)
          )
        )
        .join("");
    } else if (mode === "source") {
      const names = [
        ...new Set(
          visible.flatMap((a) => (a.sources || []).map((s) => s.name))
        ),
      ].sort();
      html = names
        .map((n) =>
          section(
            n,
            visible
              .filter((a) => (a.sources || []).some((s) => s.name === n))
              .sort(byDateDesc)
          )
        )
        .join("");
      const unsourced = visible.filter((a) => !(a.sources || []).length);
      html += section("Unsourced", unsourced.sort(byDateDesc));
    } else {
      html = `<div class="card-grid">${[...visible]
        .sort(byDateDesc)
        .map(card)
        .join("")}</div>`;
    }

    grid.innerHTML =
      html || `<p class="empty-note">No visualizations match.</p>`;
  }

  function renderChips() {
    const topics = [...new Set(APPS.flatMap(topicsOf))].sort();
    chipsEl.innerHTML = topics
      .map(
        (t) =>
          `<button type="button" class="chip${
            t === activeTopic ? " active" : ""
          }" data-topic="${esc(t)}">${esc(t)}</button>`
      )
      .join("");
  }

  /* One delegated listener — chips are re-rendered on every toggle,
     so per-chip listeners would have to be re-attached each time. */
  chipsEl.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const t = chip.dataset.topic;
    activeTopic = activeTopic === t ? null : t;
    renderChips();
    render();
  });

  searchEl.addEventListener("input", render);
  groupEl.addEventListener("change", render);

  renderChips();
  render();
})();
