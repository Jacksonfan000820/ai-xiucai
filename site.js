"use strict";
const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const search = one("#query");
const rows = all(".row");
const bookmarksKey = "ai-xiucai:bookmarks";
let noticeTimeout;
let limit = 8;

function notify(message) {
  const toast = one("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { toast.hidden = true; }, 2700);
}

function saved() {
  try {
    const list = JSON.parse(localStorage.getItem(bookmarksKey) || "[]");
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

function paintSaved() {
  const list = saved();
  all("[data-save]").forEach(button => {
    button.setAttribute("aria-pressed", String(list.has(button.dataset.save)));
  });
}

function updateCollection() {
  paintSaved();
  if (!search) return;
  const params = new URLSearchParams(location.search);
  const category = params.has("saved") ? "已收藏" : params.get("kind") || "全部";
  const query = (params.get("q") || "").trim();
  const words = query.toLowerCase().split(/\s+/);
  const list = saved();
  search.value = query;
  let hits = 0;
  for (const row of rows) {
    const categoryMatch = category === "全部" || row.dataset.kind === category ||
      (category === "已收藏" && list.has(row.dataset.slug));
    const text = row.dataset.keywords.toLowerCase();
    const match = categoryMatch && words.every(word => text.includes(word));
    if (match) hits++;
    row.hidden = !match || hits > limit;
  }
  all("[data-filter]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === category));
  });
  one("#count").textContent = (query ? "「" + query.slice(0, 16) + "」 " : "") + hits + " 条";
  one("#reset").hidden = !query && category === "全部";
  one(".more").hidden = hits <= limit;
  one("#empty").hidden = hits > 0;
  one("#empty").textContent = category === "已收藏" && !query
    ? "点卡片上的书签，收藏会保存在这个浏览器里。"
    : "没有找到匹配的内容。试试 Muse、分镜或 GitHub。";
}

function filter(kind = "全部", query = "") {
  const url = new URL(location.href);
  url.search = "";
  if (kind === "已收藏") url.searchParams.set("saved", "1");
  else if (kind !== "全部") url.searchParams.set("kind", kind);
  if (query.trim()) url.searchParams.set("q", query.trim());
  url.hash = "library";
  history.pushState({}, "", url);
  limit = 8;
  updateCollection();
  one("#library").scrollIntoView();
}

if (search) {
  one(".search").addEventListener("submit", event => {
    event.preventDefault();
    filter("全部", search.value);
    search.blur();
  });
  for (const button of all("[data-filter]")) {
    button.onclick = () => filter(button.dataset.filter, search.value);
  }
  for (const link of all("[data-tag], [data-kind-link], [data-saved-link]")) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const kind = link.hasAttribute("data-saved-link") ? "已收藏" : link.dataset.kindLink;
      filter(kind, link.dataset.tag || "");
      setMenu(false);
    });
  }
  one("#reset").onclick = () => filter();
  one(".more").onclick = () => {
    limit += 8;
    updateCollection();
  };
  document.addEventListener("keydown", event => {
    if (event.key === "/" && document.activeElement !== search) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });
  window.addEventListener("popstate", updateCollection);
}

for (const button of all("[data-save]")) {
  button.addEventListener("click", () => {
    const list = saved();
    const slug = button.dataset.save;
    if (list.has(slug)) list.delete(slug);
    else list.add(slug);
    try {
      localStorage.setItem(bookmarksKey, JSON.stringify(Array.from(list)));
      updateCollection();
      notify(list.has(slug) ? "已收藏到当前浏览器" : "已取消收藏");
    } catch {
      notify("当前浏览器无法保存收藏");
    }
  });
}
window.addEventListener("storage", updateCollection);
window.addEventListener("pageshow", updateCollection);
updateCollection();

for (const button of all("[data-copy-url], [data-copy-text]")) {
  button.onclick = async () => {
    const text = button.dataset.copyUrl
      ? new URL(button.dataset.copyUrl, document.baseURI).href
      : button.parentElement.querySelector("p,output").textContent;
    try {
      await navigator.clipboard.writeText(text);
      notify("已复制");
    } catch {
      window.prompt("选中并复制以下内容", text);
    }
  };
}

function setMenu(open) {
  one("nav").classList.toggle("open", open);
  one(".menu").setAttribute("aria-expanded", String(open));
  one(".menu").setAttribute("aria-label", open ? "关闭导航" : "打开导航");
}
one(".menu").onclick = () => setMenu(!one("nav").classList.contains("open"));
one("nav").addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setMenu(false);
});

const builder = one("#builder");
if (builder) {
  builder.addEventListener("submit", event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(builder));
    const output = one("#generated");
    output.textContent = [fields.duration + " 秒，一镜到底。", fields.subject.trim(), "镜头：" + fields.camera,
      "动作：" + fields.action.trim(), fields.light.trim(), "最后半秒让动作落稳，保持主体和道具连续。"].join("\n");
    output.parentElement.hidden = false;
    output.scrollIntoView({ block: "nearest" });
  });
}

for (const badge of all("[data-until]")) {
  if (Date.now() > Date.parse(badge.dataset.until + "T23:59:59.999+08:00")) {
    badge.textContent = "已结束 · " + badge.dataset.until;
    const card = badge.closest(".row, .feature");
    if (card) card.dataset.keywords += " 已结束";
    const article = badge.closest(".body");
    if (article) {
      const links = article.querySelector(".links");
      if (links) links.textContent = "本次活动已结束，可浏览其他更新。";
    }
  }
}
