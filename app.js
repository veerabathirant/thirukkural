// Default structure; an "iyal" field in adhigarams.json overrides it
const IYALS = [[4,"பாயிரம்"],[24,"இல்லறவியல்"],[37,"துறவறவியல்"],[38,"ஊழியல்"],[63,"அரசியல்"],[95,"அங்கவியல்"],[108,"ஒழிபியல்"],[115,"களவியல்"],[133,"கற்பியல்"]];
const PAALS = [[1,38,"அறத்துப்பால்"],[39,108,"பொருட்பால்"],[109,133,"காமத்துப்பால்"]];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Escape first, then turn **words** into bold
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const text = v => (typeof v === "string" ? v : v?.ta) || "";
const iyalOf = n => data.adhigarams[n]?.iyal || IYALS.find(i => n <= i[0])[1];
const paalOf = n => PAALS.find(p => n <= p[1])[2];
const nameOf = n => data.adhigarams[n]?.name || `அதிகாரம் ${n}`;
let data;

// Footer pages. pages.json is optional and can override or add to these
const PAGES = { about: "எங்களைப் பற்றி", contact: "தொடர்புக்கு"};
let pages = {};
const pageIds = () => [...new Set([...Object.keys(PAGES), ...Object.keys(pages)])];
const titleOf = id => pages[id]?.title || PAGES[id] || id;

async function load() {
  pages = await fetch("pages.json").then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const names = ["about", "adhigarams", "kurals", "explanations"];
  const files = await Promise.all(names.map(async n => {
    const r = await fetch(`${n}.json`);
    if (!r.ok) throw new Error(`${n}.json`);
    return r.json();
  }));
  return Object.fromEntries(names.map((n, i) => [n, files[i]]));
}

function buildSide() {
  $("side").innerHTML = PAALS.map(([from, to, paal]) => {
    const groups = {};
    for (let n = from; n <= to; n++) (groups[iyalOf(n)] ||= []).push(n);
    return `<details name="paal"><summary>${paal}</summary>${Object.entries(groups).map(([iyal, list]) =>
      `<details name="iyal"><summary>${esc(iyal)}</summary>${list.map(n => `<a href="#adhigaram-${n}" data-n="${n}">${n}. ${esc(nameOf(n))}</a>`).join("")}</details>`).join("")}</details>`;
  }).join("");
  $("side").insertAdjacentHTML("beforeend", `<div class="foot">${pageIds().map(id =>
    `<a href="#page-${esc(id)}" data-page="${esc(id)}">${esc(titleOf(id))}</a>`).join("")}</div>`);
  $("side").querySelectorAll("a").forEach(a => a.title = a.textContent);
}

function render() {
  const [, num, kural] = location.hash.match(/^#adhigaram-(\d+)(?:-(\d+))?$/) || [];
  const n = Number(num);
  drawer(false);
  document.querySelectorAll("#side a").forEach(a => {
    a.removeAttribute("aria-current");
    if (Number(a.dataset.n) === n) {
      a.setAttribute("aria-current", "page");
      a.parentElement.open = a.parentElement.parentElement.open = true;
    }
  });
  const page = location.hash.match(/^#page-([\w-]+)$/)?.[1];
  document.querySelectorAll("#side [data-page]").forEach(a => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
  });
  if (page && pageIds().includes(page)) {
    const paragraphs = String(pages[page]?.content || "விரைவில்").split(/\n+/);
    $("main").innerHTML = `<h1>${esc(titleOf(page))}</h1>${paragraphs.map(t => `<p>${rich(t)}</p>`).join("")}`;
    scrollTo(0, 0);
    draw();
    return;
  }
  if (!(n >= 1 && n <= 133)) {
    const about = data.about.ta || Object.values(data.about)[0];
    $("main").innerHTML = `<h1>திருக்குறள்</h1><p>${rich(about)}</p><div class="paals">${PAALS.map(p =>
      `<a class="btn" href="#adhigaram-${p[0]}">${p[2]}</a>`).join("")}</div>`;
    scrollTo(0, 0);
    draw();
    return;
  }
  const rows = data.kurals.filter(k => Math.ceil(k.no / 10) === n).map(k =>
    `<section class="row${k.no == kural ? " open" : ""}" id="k${k.no}">
      <button class="kural" aria-expanded="${k.no == kural}" aria-controls="m${k.no}"><b>${k.no}</b><span>${esc(k.line1)}</span><span>${esc(k.line2)}</span></button>
      <div class="arrow" aria-hidden="true"></div>
      <p class="meaning" id="m${k.no}">${rich(text(data.explanations[k.no]))}</p>
    </section>`).join("");
  $("main").innerHTML = `<div class="reader"><div><p class="crumb">${paalOf(n)} › ${esc(iyalOf(n))}</p>
    <h1>${n}. ${esc(nameOf(n))}</h1><p>${rich(text(data.adhigarams[n]?.explanation))}</p>${rows}
    <div class="pager">${n > 1 ? `<a class="btn" href="#adhigaram-${n - 1}">முந்தையது</a>` : "<span></span>"}
    ${n < 133 ? `<a class="btn" href="#adhigaram-${n + 1}">அடுத்தது</a>` : ""}</div></div><aside id="panel" tabindex="0" aria-live="polite"></aside></div>`;
  fit();
  if (kural) $(`k${kural}`)?.scrollIntoView();
  else scrollTo(0, 0);
  showPanel();
}

document.body.insertAdjacentHTML("beforeend", `<svg id="wire" aria-hidden="true">
  <marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z"/></marker>
  <path id="curve" marker-end="url(#head)"/></svg>`);

function showPanel() {
  const panel = $("panel"), open = document.querySelector(".row.open .meaning");
  if (panel) panel.innerHTML = open ? `<div class="swap"><h2>குறள் ${open.id.slice(1)}</h2><p>${open.innerHTML}</p></div>` : "விளக்கம் காண ஒரு குறளைத் தேர்ந்தெடுக்கவும்";
  if (panel) panel.scrollTop = 0;
  draw();
  fade();
}
function fade() {
  const p = $("panel");
  p?.classList.toggle("more", p.scrollHeight - p.scrollTop - p.clientHeight > 4);
}
addEventListener("scroll", fade, true);

// Curve from the selected kural to the panel at the top right
function draw() {
  const kural = document.querySelector(".row.open .kural"), panel = $("panel");
  let d = "";
  if (kural && panel?.offsetParent) {
    const a = kural.getBoundingClientRect(), b = panel.getBoundingClientRect();
    const x1 = a.right, y1 = a.top + a.height / 2, x2 = b.left, y2 = b.top + Math.min(32, b.height / 2);
    const mid = (x1 + x2) / 2;
    const top = document.querySelector("header").getBoundingClientRect().bottom + 6;
    if ([y1, y2].every(y => y > top && y < innerHeight - 6)) {
    const r = Math.min(20, Math.abs(y2 - y1) / 2), s = Math.sign(y2 - y1);
    // straight out, rounded bend, straight up or down, rounded bend, straight in
    d = `M${x1} ${y1}H${mid - r}Q${mid} ${y1} ${mid} ${y1 + s * r}V${y2 - s * r}Q${mid} ${y2} ${mid + r} ${y2}H${x2}`;
    }
  }
  $("curve").setAttribute("d", d);
}
addEventListener("scroll", draw, { passive: true });
addEventListener("resize", draw);
document.fonts.ready.then(draw);

// Keep each couplet on two lines, with one shared text size for the whole page
function fit() {
  const cards = [...document.querySelectorAll("button.kural")];
  cards.forEach(card => card.style.fontSize = "");
  const sizes = cards.map(card => {
    const box = getComputedStyle(card);
    const room = card.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
    const widest = Math.max(...[...card.querySelectorAll("span")].map(s => s.offsetWidth));
    return parseFloat(box.fontSize) * Math.min(1, room / widest * 0.98);
  });
  const size = Math.min(...sizes);
  cards.forEach(card => card.style.fontSize = `${size}px`);
}
const refit = () => { fit(); draw(); };
addEventListener("resize", refit);
document.fonts.addEventListener("loadingdone", refit);

const goTo = k => { if (Number.isInteger(k) && k >= 1 && k <= 1330) location.hash = `adhigaram-${Math.ceil(k / 10)}-${k}`; };
$("jump").onchange = e => goTo(Number(e.target.value));
$("random").onclick = () => goTo(1 + Math.floor(Math.random() * 1330));
$("main").onclick = e => {
  const row = e.target.closest("button.kural")?.parentElement;
  if (!row) return;
  const open = !row.classList.contains("open");
  document.querySelectorAll(".row").forEach(r => {
    const show = open && r === row;
    r.classList.toggle("open", show);
    r.querySelector("button").setAttribute("aria-expanded", show);
  });
  row.scrollIntoView({ block: "nearest" });
  showPanel();
};
const wide = matchMedia("(min-width: 64rem)");
const body = document.body;
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
try { document.documentElement.dataset.theme = localStorage.getItem("theme") || "dark"; } catch {}

// Sidebar: docked on desktop, a drawer on tablet and phone
function drawer(open) {
  body.classList.toggle("drawer", open);
  $("menu").setAttribute("aria-expanded", wide.matches ? !body.classList.contains("nosidebar") : open);
}
$("menu").onclick = () => {
  if (body.classList.contains("reading")) {
    reading(false);
    body.classList.remove("nosidebar");
    if (wide.matches) return drawer(false);
  }
  if (wide.matches) body.classList.toggle("nosidebar");
  drawer(!wide.matches && !body.classList.contains("drawer"));
  if (body.classList.contains("drawer")) $("side").querySelector("summary")?.focus();
};
$("shade").onclick = () => drawer(false);
wide.addEventListener("change", () => drawer(false));
drawer(false);

function search(open) {
  document.querySelector(".search").classList.toggle("open", open);
  $("find").setAttribute("aria-expanded", open);
  if (open) $("jump").focus();
}
$("find").onclick = () => {
  if ($("jump").value) { goTo(Number($("jump").value)); $("jump").value = ""; search(false); }
  else search(!document.querySelector(".search").classList.contains("open"));
};

// Close the search box on any click or tap outside it, or when focus moves away
const closeOutside = e => { if (!e.target.closest?.(".search")) search(false); };
addEventListener("pointerdown", closeOutside);
addEventListener("focusin", closeOutside);

function reading(on) {
  body.classList.toggle("reading", on);
  $("read").setAttribute("aria-pressed", on);
  drawer(false);
}
$("read").onclick = () => reading(!body.classList.contains("reading"));

addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (body.classList.contains("drawer")) { drawer(false); $("menu").focus(); }
  else if (document.querySelector(".search.open")) { search(false); $("find").focus(); }
  else reading(false);
});
$("theme").onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  save("theme", root.dataset.theme);
};
// Redraw the arrow and refit couplets whenever the reading area changes size
// The reading area can shift without resizing, so redraw after transitions too
addEventListener("transitionend", draw);
new ResizeObserver(() => { fit(); draw(); }).observe($("main"));
load().then(d => { data = d; buildSide(); addEventListener("hashchange", render); render(); })
  .catch(e => $("main").textContent = `தரவை ஏற்ற முடியவில்லை (${e.message}). Run: python -m http.server`);