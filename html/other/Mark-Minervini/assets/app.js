/* 马克·米勒维尼交易规则笔记 — 交互 */
(function () {
  "use strict";

  /* ---------- 目录：桌面常开，移动端折叠 ---------- */
  var toc = document.getElementById("toc");
  if (toc) {
    var mq = window.matchMedia("(min-width: 961px)");
    function syncToc() { toc.open = mq.matches; }
    syncToc();
    if (mq.addEventListener) mq.addEventListener("change", syncToc);

    var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
    var targets = links
      .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
      .filter(Boolean);
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

    function setActive(id) {
      links.forEach(function (a) { a.classList.remove("active"); });
      var a = byId[id];
      if (a) a.classList.add("active");
    }
    if ("IntersectionObserver" in window && targets.length) {
      var visible = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
        for (var i = 0; i < targets.length; i++) {
          if (visible[targets[i].id]) { setActive(targets[i].id); break; }
        }
      }, { rootMargin: "-70px 0px -65% 0px" });
      targets.forEach(function (t) { io.observe(t); });
    }
    links.forEach(function (a) {
      a.addEventListener("click", function () { if (!mq.matches) toc.open = false; });
    });
  }

  /* ---------- 原书图点击放大 ---------- */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImg = document.getElementById("lb-img");
    var lbCap = document.getElementById("lb-cap");
    var lbCount = document.getElementById("lb-count");
    var figs = Array.prototype.slice.call(document.querySelectorAll(".fig-thumb"));
    var cur = 0;
    function show(i) {
      cur = (i + figs.length) % figs.length;
      var b = figs[cur];
      lbImg.src = b.getAttribute("data-full");
      lbImg.alt = b.getAttribute("data-cap");
      lbCap.textContent = b.getAttribute("data-cap");
      lbCount.textContent = (cur + 1) + " / " + figs.length;
    }
    function openLb(i) {
      show(i);
      lb.hidden = false;
      document.body.classList.add("lb-open");
      document.getElementById("lb-close").focus();
    }
    function closeLb() {
      lb.hidden = true;
      document.body.classList.remove("lb-open");
      if (figs[cur]) figs[cur].focus();
    }
    figs.forEach(function (b, i) {
      b.addEventListener("click", function () { openLb(i); });
    });
    document.getElementById("lb-close").addEventListener("click", closeLb);
    document.getElementById("lb-prev").addEventListener("click", function () { show(cur - 1); });
    document.getElementById("lb-next").addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeLb(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(cur - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); show(cur + 1); }
    });
  }

  /* ---------- 全文搜索 ---------- */
  var overlay = document.getElementById("search-overlay");
  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var openBtn = document.getElementById("search-open");
  var closeBtn = document.getElementById("search-close");
  var index = window.SEARCH_INDEX || [];
  var selected = -1;

  function openSearch() {
    overlay.hidden = false;
    input.value = "";
    render("");
    input.focus();
  }
  function closeSearch() {
    overlay.hidden = true;
    if (openBtn) openBtn.focus();
  }
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function render(q) {
    selected = -1;
    q = q.trim().toLowerCase();
    if (!q) {
      results.innerHTML = '<p class="search-empty">输入关键词，在全部章节中查找。</p>';
      return;
    }
    var hits = [];
    for (var i = 0; i < index.length && hits.length < 20; i++) {
      var item = index[i];
      var pos = item.x.toLowerCase().indexOf(q);
      var inTitle = item.t.toLowerCase().indexOf(q) !== -1;
      if (pos === -1 && !inTitle) continue;
      var snippet;
      if (pos !== -1) {
        var start = Math.max(0, pos - 24);
        var end = Math.min(item.x.length, pos + q.length + 56);
        snippet = (start > 0 ? "…" : "") +
          esc(item.x.slice(start, pos)) +
          "<mark>" + esc(item.x.slice(pos, pos + q.length)) + "</mark>" +
          esc(item.x.slice(pos + q.length, end)) + (end < item.x.length ? "…" : "");
      } else {
        snippet = esc(item.x.slice(0, 70)) + "…";
      }
      hits.push('<a class="search-hit" href="' + item.p + '.html#' + item.a + '">' +
        '<span class="search-hit-title">' + esc(item.t) + "</span>" +
        '<span class="search-hit-snippet">' + snippet + "</span></a>");
    }
    results.innerHTML = hits.length
      ? hits.join("")
      : '<p class="search-empty">没有找到「' + esc(q) + "」。换个词试试，比如：枢轴点、保本、摊平。</p>";
  }
  if (overlay && input && results) {
    if (openBtn) openBtn.addEventListener("click", openSearch);
    closeBtn.addEventListener("click", closeSearch);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSearch(); });
    input.addEventListener("input", function () { render(input.value); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && overlay.hidden && (!lb || lb.hidden) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape" && !overlay.hidden) {
        closeSearch();
      } else if (!overlay.hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        var items = results.querySelectorAll(".search-hit");
        if (!items.length) return;
        e.preventDefault();
        selected = e.key === "ArrowDown"
          ? Math.min(selected + 1, items.length - 1)
          : Math.max(selected - 1, 0);
        items.forEach(function (el, i) { el.classList.toggle("selected", i === selected); });
        items[selected].scrollIntoView({ block: "nearest" });
      } else if (!overlay.hidden && e.key === "Enter" && selected >= 0) {
        var sel = results.querySelectorAll(".search-hit")[selected];
        if (sel) window.location.href = sel.getAttribute("href");
      }
    });
  }

  /* ---------- 仓位换算器 ---------- */
  var capital = document.getElementById("calc-capital");
  var risk = document.getElementById("calc-risk");
  var stop = document.getElementById("calc-stop");
  if (capital && risk && stop) {
    var posEl = document.getElementById("calc-position");
    var weightEl = document.getElementById("calc-weight");
    var checksEl = document.getElementById("calc-checks");
    function fmt(n) {
      return n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
    }
    function calc() {
      var c = parseFloat(capital.value) || 0;
      var r = parseFloat(risk.value) || 0;
      var s = parseFloat(stop.value) || 0;
      var checks = [];
      if (c <= 0 || r <= 0 || s <= 0) {
        posEl.textContent = "—";
        weightEl.textContent = "请输入正数";
        checksEl.innerHTML = "";
        return;
      }
      var riskMoney = c * r / 100;
      var position = riskMoney / (s / 100);
      var weight = position / c * 100;
      var capped = Math.min(position, c);
      posEl.textContent = fmt(capped);
      weightEl.textContent = "占账户 " + Math.min(weight, 100).toFixed(1) + "% · 风险金额 " + fmt(riskMoney);
      function add(ok, text) {
        checks.push('<li class="' + (ok ? "ok" : "bad") + '">' + text + "</li>");
      }
      add(s <= 10, s <= 10 ? "止损 " + s + "%，在 10% 上限之内" : "止损 " + s + "% 超过 10% 上限，书中不允许");
      add(r >= 1.25 && r <= 2.5, r >= 1.25 && r <= 2.5
        ? "单笔风险 " + r + "%，在 1.25%–2.5% 指引内"
        : "单笔风险 " + r + "% 不在 1.25%–2.5% 指引内");
      add(weight <= 50, weight <= 50
        ? "仓位 " + weight.toFixed(1) + "%，未超过 50% 单只上限"
        : "算出仓位 " + weight.toFixed(1) + "% 超过 50% 上限，需收紧止损或降低风险");
      add(weight >= 20 && weight <= 25, weight >= 20 && weight <= 25
        ? "落在最好的股票 20%–25% 最优区间"
        : "不在 20%–25% 最优区间（试探仓 5%–10% 也符合规则）");
      if (weight > 100) {
        checks.push('<li class="bad">算出仓位超过账户总额，已按 100% 截断；现金账户无法做到该风险组合</li>');
      }
      checksEl.innerHTML = checks.join("");
    }
    [capital, risk, stop].forEach(function (el) { el.addEventListener("input", calc); });
    calc();
  }

  /* ---------- 趋势模板自检 ---------- */
  var checklist = document.querySelector(".checklist");
  if (checklist) {
    var boxes = checklist.querySelectorAll("input[type=checkbox]");
    var progress = checklist.querySelector(".checklist-progress");
    var total = boxes.length;
    function update() {
      var n = checklist.querySelectorAll("input:checked").length;
      progress.textContent = n + " / " + total + (n === total ? " · 全部满足" : "");
      checklist.classList.toggle("done", n === total);
    }
    boxes.forEach(function (b) { b.addEventListener("change", update); });
    checklist.querySelector(".checklist-reset").addEventListener("click", function () {
      boxes.forEach(function (b) { b.checked = false; });
      update();
    });
    update();
  }
})();