/* Mabruq Creatives — landing V2: navegacao, revelar, hooks, frase, cards de video e modal. */
(() => {
  const REVIEW = false; // mostra os marcadores [CONFIRMAR]; trocar para false antes de publicar o site
  if (REVIEW || /[?&]review/.test(location.search)) document.documentElement.classList.add("review");

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Contexto de medicao: UTM de primeiro toque e variante de teste ---- */
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const utm = (() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("mq_utm") || "null");
      if (saved) return saved;
      const p = new URLSearchParams(location.search), u = {};
      UTM_KEYS.forEach((k) => { if (p.get(k)) u[k] = p.get(k).slice(0, 60); });
      if (document.referrer && !document.referrer.includes(location.hostname)) u.ref = new URL(document.referrer).hostname;
      sessionStorage.setItem("mq_utm", JSON.stringify(u));
      return u;
    } catch (_) { return {}; }
  })();
  const variant = document.documentElement.dataset.variant || "control";
  /* Umami: o script so entra na versao publicada, via deploy.py */
  function track(name, data) {
    try {
      if (window.umami) window.umami.track(name, Object.assign({ page: location.pathname, variant, src: utm.utm_source || utm.ref || "direct" }, data || {}));
    } catch (_) {}
  }

  const data =window.PORTFOLIO || { library: "", tabs: [], items: [] };
  const ICON = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11a.5.5 0 0 0 .76.43l9-5.5a.5.5 0 0 0 0-.86l-9-5.5A.5.5 0 0 0 4 2.5Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  /* ---- Navegacao ---- */
  const nav = document.querySelector(".nav");
  if (nav) {
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 80);
    let ticking = false;
    addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); }
    }, { passive: true });
    onScroll();
    const toggle = nav.querySelector(".nav-toggle");
    const setOpen = (open) => {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
    };
    toggle?.addEventListener("click", () => setOpen(!document.body.classList.contains("nav-open")));
    document.querySelectorAll(".mobile-menu a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  /* ---- Revelar ao entrar na tela (uma vez) ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -10% 0px" });
  const observeReveals = (root = document) => root.querySelectorAll(".reveal:not(.is-in)").forEach((el) => io.observe(el));

  /* ---- Frase de impacto: palavra por palavra conforme cruza a linha de 65% da tela ---- */
  const tag = document.querySelector("[data-words]");
  if (tag) {
    const html = tag.innerHTML.trim();
    tag.innerHTML = html.replace(/(<span class="gold">)?([^\s<]+)(<\/span>)?/g, (m, open, word, close) =>
      `<span class="w${open ? " gold" : ""}">${word}</span>`);
    const words = [...tag.querySelectorAll(".w")];
    if (reduce) words.forEach((w) => w.classList.add("is-on"));
    else {
      let ticking = false;
      const update = () => {
        const line = innerHeight * .65;
        words.forEach((w) => w.classList.toggle("is-on", w.getBoundingClientRect().top < line));
        ticking = false;
      };
      addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    }
  }

  /* ---- Cards de video ---- */
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---- Posteres: miniaturas WebP (-240/-360) geradas ao lado do JPG; se faltar, volta para o JPG uma vez ---- */
  const isJpg = (p) => /\.jpg$/.test(p || "");
  const thumb = (jpg, w) => jpg.replace(/\.jpg$/, `-${w}.webp`);
  const fallback = (jpg) => `onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${esc(jpg)}'"`;
  // tamanhos medidos no site.css: .wrap = min(1200px, 100vw - 2 x 5vw); parede 2 colunas no desktop (coluna 5fr), 3 no celular
  const WALL_SIZES = "(max-width: 960px) calc((90vw - 32px) / 3), (max-width: 1333px) calc((90vw - 64px) * 5 / 24 - 8px), 229px";
  // .vgrid: 2 colunas ate 640px (gap 8), 3 ate 960px, 4 acima (gap 16), no maximo 288px por card
  const VGRID_SIZES = "(max-width: 640px) calc((90vw - 8px) / 2), (max-width: 960px) calc((90vw - 32px) / 3), (max-width: 1333px) calc((90vw - 48px) / 4), 288px";
  const labelOf = (item) => item.label || item.kind || item.niche || "video";

  function posterImg(item, label) {
    const p = item.poster;
    if (!p) return `<div class="vskeleton"></div>`;
    const alt = esc(label);
    if (!item.vertical) return `<img src="${esc(p)}" alt="${alt}" width="960" height="540" loading="lazy" decoding="async">`;   // horizontais: JPG original (960x540)
    if (!isJpg(p)) return `<img src="${esc(p)}" alt="${alt}" width="360" height="640" loading="lazy" decoding="async">`;
    return `<img src="${esc(thumb(p, 360))}" srcset="${esc(thumb(p, 360))} 360w, ${esc(p)} 540w" sizes="${VGRID_SIZES}"
      alt="${alt}" width="360" height="640" loading="lazy" decoding="async" ${fallback(p)}>`;
  }

  function card(item) {
    const b = document.createElement("button");
    const label = labelOf(item);
    b.type = "button";
    b.className = `vcard reveal${item.vertical ? "" : " h"}`;
    b.setAttribute("aria-label", `Play: ${label}`);
    // so o video na tela: o rotulo vai so no aria-label e no alt
    b.innerHTML = `
      <div class="vthumb">
        ${posterImg(item, label)}
        <span class="vplay">${ICON.play}</span>
      </div>`;
    if (item.preview && !reduce) {
      let v = null;
      const start = () => {
        if (!v) {
          v = document.createElement("video");
          Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", src: item.preview });
          v.setAttribute("aria-hidden", "true");
          b.querySelector(".vthumb").insertBefore(v, b.querySelector(".vplay"));
        }
        v.play().then(() => b.classList.add("is-playing")).catch(() => {});
      };
      const stop = () => { if (v) { v.pause(); b.classList.remove("is-playing"); } };
      b.addEventListener("mouseenter", start);
      b.addEventListener("mouseleave", stop);
      b.addEventListener("focus", start);
      b.addEventListener("blur", stop);
    }
    b.addEventListener("click", () => openModal(item, b));
    return b;
  }

  /* ---- Modal com o player do Bunny ---- */
  let modal, lastFocus;
  function buildModal() {
    modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Video player");
    modal.innerHTML = `<div class="modal-backdrop"></div>
      <div class="modal-box"><div class="modal-head">
      <button class="modal-close" type="button" aria-label="Close video">${ICON.close}</button></div>
      <div class="modal-frame"></div></div>`;
    document.body.appendChild(modal);
    modal.querySelector(".modal-backdrop").addEventListener("click", closeModal);
    modal.querySelector(".modal-close").addEventListener("click", closeModal);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal(); });
  }
  /* ---- Umami: cliques nos botoes de call e WhatsApp, com a posicao do botao (cta) ---- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    const isBook = href.includes("#book") || href.includes("calendly.com");
    const isWa = href.includes("wa.link") || href.includes("wa.me");
    if (!isBook && !isWa) return;
    const sec = a.closest("section[id]");
    const cta = a.dataset.cta || (a.closest(".nav, .mobile-menu") ? "header" : a.closest("footer, .footer") ? "footer" : sec ? sec.id : "other");
    if (isBook) track("book-call-click", { cta, label: a.textContent.trim().slice(0, 40) });
    else track("whatsapp-click", { cta });
  });
  function openModal(item, from) {
    if (!modal) buildModal();
    track("video-open", { video: item.id, tab: item.tab });
    lastFocus = from;
    const box = modal.querySelector(".modal-box");
    box.classList.toggle("v", !!item.vertical);
    const frame = modal.querySelector(".modal-frame");
    frame.innerHTML = item.guid
      ? `<iframe src="https://iframe.mediadelivery.net/embed/${data.library}/${item.guid}?autoplay=true&muted=true&preload=true&responsive=true"
           allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
           title="Video"></iframe>`
      : `<div class="modal-empty"><p class="title">This video is still processing</p>
           <p class="body">It will play here as soon as the upload finishes. Try another one in the meantime.</p></div>`;
    if (from && !reduce) {
      const r = from.getBoundingClientRect();
      box.style.transformOrigin = `${r.left + r.width / 2 - innerWidth / 2 + box.offsetWidth / 2}px ${r.top + r.height / 2 - innerHeight / 2 + box.offsetHeight / 2}px`;
    }
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close").focus();
  }
  function closeModal() {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => { if (!modal.classList.contains("is-open")) modal.querySelector(".modal-frame").innerHTML = ""; }, 500);
    lastFocus?.focus();
  }

  /* ---- Grade: verticais e horizontais separados, sem card sozinho na ultima linha ---- */
  function split(items) {
    const v = items.filter((i) => i.vertical), h = items.filter((i) => !i.vertical);
    if (v.length % 4 === 1 && v.length > 1) v.pop();        // tira o pior para nao sobrar 1 sozinho
    return { v, h };
  }
  function renderGrid(target, items) {
    const { v, h } = split(items);
    const make = (list, cls) => {
      const g = document.createElement("div");
      g.className = cls + (cls === "hgrid" && list.length % 2 ? " odd" : "");
      list.forEach((i) => g.appendChild(card(i)));
      return g;
    };
    const blocks = [];
    if (v.length) blocks.push(make(v, "vgrid"));
    if (h.length) blocks.push(make(h, "hgrid"));
    if (h.length > v.length) blocks.reverse();             // a orientacao que tem mais videos vem primeiro
    target.replaceChildren(...blocks);
  }

  /* ---- Landing: nenhum video se repete entre secoes ---- */
  const used = new Set();
  const usable = data.items.filter((i) => i.poster && !i.weak);   // ja vem ordenado do melhor para o pior
  const take = (fn, n) => {
    const out = usable.filter((i) => !used.has(i.id) && fn(i)).slice(0, n);
    out.forEach((i) => used.add(i.id));
    return out;
  };
  const workTabs = document.querySelector("[data-work-tabs]");
  if (workTabs) {
    const sets = {
      ads: take((i) => i.tab === "ads" && i.vertical && i.guid, 8),
      brands: take((i) => i.tab === "brands" && i.guid, 4),
      social: take((i) => i.tab === "social" && i.vertical && i.guid, 8),
    };
    document.querySelectorAll("[data-work-panel]").forEach((p) => {
      const list = sets[p.dataset.workPanel] || [];
      if (list.length) return renderGrid(p, list);
      p.remove();                                          // categoria sem videos: some com a aba e o painel
      workTabs.querySelector(`[data-work="${p.dataset.workPanel}"]`)?.remove();
    });
    const btns = [...workTabs.querySelectorAll(".tab")];
    const show = (key) => {
      btns.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.work === key)));
      document.querySelectorAll("[data-work-panel]").forEach((p) => {
        p.hidden = p.dataset.workPanel !== key;
        if (!p.hidden) p.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
      });
    };
    // escolha da pessoa (clique ou setas): mede so a troca, nunca a renderizacao inicial
    const pick = (b) => {
      if (b.getAttribute("aria-selected") !== "true") track("work-tab", { tab: b.dataset.work });
      show(b.dataset.work);
    };
    workTabs.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (b) pick(b); });
    workTabs.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const k = btns.findIndex((b) => b.getAttribute("aria-selected") === "true");
      const next = btns[(k + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
      next.focus(); pick(next);
    });
  }
  // parede do hero: so anuncios que nao aparecem no bloco de trabalho
  const wall = document.querySelector(".wall");
  if (wall) {
    const ads = take((i) => i.tab === "ads" && i.vertical, 12);
    const cols = [...wall.querySelectorAll(".wall-col")];
    // divide entre as colunas visiveis (2 no desktop, 3 no celular) e duplica cada lista para o loop sem emenda
    const fill = () => {
      const vis = cols.filter((c) => getComputedStyle(c).display !== "none");
      if (wall.dataset.cols === String(vis.length)) return;
      wall.dataset.cols = vis.length;
      vis.forEach((col, c) => {
        const html = ads.filter((_, k) => k % vis.length === c)
          .map((i) => `<div class="wall-item">${isJpg(i.poster)
            ? `<img src="${esc(thumb(i.poster, 240))}" srcset="${esc(thumb(i.poster, 240))} 240w, ${esc(thumb(i.poster, 360))} 360w" sizes="${WALL_SIZES}" alt="" width="240" height="427" loading="lazy" decoding="async" ${fallback(i.poster)}>`
            : `<img src="${esc(i.poster)}" alt="" width="240" height="427" loading="lazy" decoding="async">`}</div>`).join("");
        col.innerHTML = html + html;
      });
    };
    fill(); addEventListener("resize", fill);
  }

  /* ---- Trusted by: duplica a faixa para o loop continuo ---- */
  document.querySelectorAll(".marquee-track").forEach((t) => {
    const set = t.querySelector(".marquee-set");
    const copy = set.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("img").forEach((img) => (img.alt = ""));
    t.appendChild(copy);
  });

  /* ---- Depoimentos: mostra os demais no clique ---- */
  document.querySelectorAll("[data-more]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = document.querySelector("[data-quotes]");
      const open = q.classList.toggle("show-all");
      if (open) track("quotes-more");
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show fewer messages" : "Show 5 more messages";
    });
  });

  /* ---- Pagina de portfolio: abas ---- */
  const tabsEl = document.querySelector("[data-tabs]");
  if (tabsEl) {
    const panel = document.querySelector("[data-panel]");
    const countOf = (t) => { const { v, h } = split(data.items.filter((i) => i.tab === t && i.poster)); return v.length + h.length; };
    data.tabs = data.tabs.filter((t) => countOf(t.id) > 0);   // aba sem videos nao aparece
    const initial = (location.hash || "").slice(1);
    let current = data.tabs.some((t) => t.id === initial) ? initial : data.tabs[0]?.id;
    tabsEl.innerHTML = data.tabs.map((t) =>
      `<button class="tab" role="tab" type="button" id="tab-${t.id}" aria-controls="panel" data-tab="${t.id}">${esc(t.name)}<span class="count">${countOf(t.id)}</span></button>`).join("");
    const render = () => {
      tabsEl.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === current)));
      panel.setAttribute("aria-labelledby", `tab-${current}`);
      const items = data.items.filter((i) => i.tab === current && i.poster);
      if (items.length) renderGrid(panel, items);
      else panel.replaceChildren(Object.assign(document.createElement("div"), {
        className: "pf-empty", innerHTML: '<p class="title">Nothing here yet</p><p class="body">New work in this category is being uploaded.</p>' }));
      observeReveals(panel);
    };
    tabsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".tab");
      if (!b || b.dataset.tab === current) return;
      current = b.dataset.tab;
      history.replaceState(null, "", `#${current}`);
      track("portfolio-tab", { tab: current });
      render();
    });
    tabsEl.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const btns = [...tabsEl.querySelectorAll(".tab")];
      const k = btns.findIndex((b) => b.dataset.tab === current);
      const next = btns[(k + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
      next.focus(); next.click();
    });
    render();
  }

  /* ---- Caso Jack: carrega o YouTube so no clique ---- */
  document.querySelectorAll("[data-youtube]").forEach((el) => {
    el.addEventListener("click", () => {
      track("video-open", { video: "jack-case", tab: "proof" });
      el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${el.dataset.youtube}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&start=${el.dataset.start || 0}"
        title="How Jack made $20k partnering with Mabruq" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    }, { once: true });
    // saiu da tela: pausa (nao segue tocando com som enquanto a pessoa rola)
    new IntersectionObserver(([en]) => {
      const f = el.querySelector("iframe");
      if (f && !en.isIntersecting) f.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', "https://www.youtube-nocookie.com");
    }).observe(el);
  });

  /* ---- Calendly: inline na secao final (#book, monta perto da tela) e folha pre-carregada que abre na hora
     em qualquer botao de call. So na versao publicada (links #book); depois do agendamento vai para /booked ---- */
  const slot = document.querySelector("[data-calendly]");
  const hasBookLinks = !!document.querySelector('a[href$="#book"]');   // home: #book, portfolio: ./#book
  if (slot || hasBookLinks) {
    const URL_CAL = "https://calendly.com/mabruqcreatives/discovery-call-with-the-founder-zakwan-clone?hide_gdpr_banner=1&background_color=1c1a14&text_color=f5f0e6&primary_color=d9a441";
    const URL_EVENT = URL_CAL.split("?")[0];   // sem os parametros de embed (link de reserva da folha)
    // so os campos que existem (evita "undefined" na URL do Calendly)
    const calUtm = Object.fromEntries(Object.entries({ utmSource: utm.utm_source, utmMedium: utm.utm_medium, utmCampaign: utm.utm_campaign, utmContent: utm.utm_content, utmTerm: utm.utm_term }).filter(([, v]) => v));
    let widgetQ = null;                      // widget.js do Calendly: um unico carregamento para o inline e a folha
    let sheet = null, sheetBody = null, sheetOpen = false, sheetAlive = false, opener = null, lockedY = 0, slowTimer = 0, guardTimer = 0, inerted = [];
    let inlineVisible = false;
    const loaded = { sheet: false, inline: false };   // calendario carregado, por iframe
    const calSent = new Set();

    const withWidget = (fn) => {
      if (window.Calendly) return fn();
      if (widgetQ) return void widgetQ.push(fn);
      widgetQ = [fn];
      const s = document.createElement("script");
      s.src = "https://assets.calendly.com/assets/external/widget.js";
      s.async = true;
      s.onload = () => { const q = widgetQ; widgetQ = []; q.forEach((f) => f()); };
      document.head.appendChild(s);
    };
    const mountIn = (parent) => {
      if (parent.dataset.mounted) return;
      parent.dataset.mounted = "1";
      withWidget(() => {
        if (!window.Calendly) return;
        window.Calendly.initInlineWidget({ url: URL_CAL, parentElement: parent, utm: calUtm });
        parent.querySelector("iframe")?.setAttribute("loading", "eager");   // a folha fica escondida ate o toque: nada de carregamento preguicoso
      });
    };
    const frameWin = (el) => el?.querySelector("iframe")?.contentWindow;
    // "viu o calendario": folha aberta com o Calendly dela carregado, ou inline carregado e na tela (uma vez por pagina)
    function viewed() {
      if (calSent.has("calendly-viewed")) return;
      if ((sheetOpen && loaded.sheet) || (loaded.inline && inlineVisible)) { calSent.add("calendly-viewed"); track("calendly-viewed"); }
    }

    if (slot) {
      const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { mountIn(slot); near.disconnect(); } }, { rootMargin: "1200px 0px" });
      near.observe(slot);
      if (location.hash === "#book") mountIn(slot);   // link antigo ou vindo do portfolio sem JS: fica na secao final, como antes
      // "na tela" = pelo menos ~120 px do calendario visiveis (o slot tem 1000 px: em tela baixa 25% nunca aparecia)
      new IntersectionObserver(([en]) => { inlineVisible = en.isIntersecting; viewed(); }, { threshold: 0, rootMargin: "-120px 0px -120px 0px" }).observe(slot);
    }

    /* Folha: criada uma vez no fim do body, escondida sem display:none para o iframe carregar com tamanho real */
    function buildSheet() {
      if (sheet) return;
      sheet = document.createElement("div");
      sheet.className = "book-sheet";
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      sheet.setAttribute("aria-label", "Book a 15 min call");
      sheet.setAttribute("aria-hidden", "true");
      sheet.setAttribute("inert", "");
      sheet.innerHTML = `<div class="book-sheet-backdrop"></div>
        <div class="book-sheet-box"><div class="book-sheet-head"><p class="title">Book a 15 min call</p>
        <button class="modal-close" type="button" aria-label="Close">${ICON.close}</button></div>
        <div class="book-sheet-body"><p class="cal-loading">Loading available times…</p></div>
        <p class="book-sheet-slow" hidden>Taking too long? <a href="${URL_EVENT}" target="_blank" rel="noopener" data-cta="sheet-fallback">Open the calendar in a new tab</a></p></div>`;
      document.body.appendChild(sheet);
      sheetBody = sheet.querySelector(".book-sheet-body");
      sheet.querySelector(".book-sheet-backdrop").addEventListener("click", () => closeSheet());
      sheet.querySelector(".modal-close").addEventListener("click", () => closeSheet());
    }
    const mountSheet = () => { if (!hasBookLinks) return; buildSheet(); mountIn(sheetBody); };

    function openSheet(from) {
      mountSheet();
      if (sheetOpen) return;
      sheetOpen = true;
      opener = from;
      lockedY = scrollY;
      sheet.removeAttribute("inert");
      sheet.setAttribute("aria-hidden", "false");
      sheet.classList.add("is-open");
      // toque duplo: a segunda batida nao pode cair no calendario recem-aberto (o X continua clicavel)
      sheetBody.classList.add("is-guard");
      clearTimeout(guardTimer);
      guardTimer = setTimeout(() => sheetBody.classList.remove("is-guard"), 400);
      const closeBtn = sheet.querySelector(".modal-close");
      closeBtn.focus({ preventScroll: true });
      requestAnimationFrame(() => { if (sheetOpen && document.activeElement !== closeBtn) closeBtn.focus({ preventScroll: true }); });
      // o resto da pagina sai do foco e do leitor de tela enquanto a folha esta aberta
      inerted = [...document.body.children].filter((el) => el !== sheet && !el.hasAttribute("inert"));
      inerted.forEach((el) => el.setAttribute("inert", ""));
      document.body.style.overflow = "hidden";
      history.pushState({ mqSheet: 1 }, "");   // o botao voltar do navegador fecha a folha
      clearTimeout(slowTimer);
      slowTimer = setTimeout(() => { if (sheetOpen && !sheetAlive) sheet.querySelector(".book-sheet-slow").hidden = false; }, 6000);
      viewed();
    }
    function closeSheet(fromPop) {
      if (!sheetOpen) return;
      sheetOpen = false;
      clearTimeout(slowTimer);
      sheet.classList.remove("is-open");
      sheet.setAttribute("inert", "");
      sheet.setAttribute("aria-hidden", "true");
      inerted.forEach((el) => el.removeAttribute("inert"));
      inerted = [];
      document.body.style.overflow = "";
      if (!fromPop && history.state && history.state.mqSheet) history.back();   // desfaz o estado da folha; o popstate seguinte nao acha folha aberta
      if (Math.abs(scrollY - lockedY) > 1) scrollTo({ top: lockedY, behavior: "instant" });
      opener?.focus({ preventScroll: true });
    }

    if (hasBookLinks) {
      // no lugar da rolagem ate o fim: o toque abre a folha (o book-call-click continua no listener global acima)
      document.addEventListener("click", (e) => {
        const a = e.target.closest('a[href$="#book"]');
        if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openSheet(a);
      });
      addEventListener("keydown", (e) => { if (e.key === "Escape" && sheetOpen) closeSheet(); });
      addEventListener("popstate", () => { if (sheetOpen) closeSheet(true); });
      // foco preso de forma simples, para navegadores sem inert
      document.addEventListener("focusin", (e) => { if (sheetOpen && !sheet.contains(e.target)) sheet.querySelector(".modal-close").focus({ preventScroll: true }); });
      // pre-carregamento, o que vier primeiro: primeira interacao (inclui o toque num botao de call) ou load + 1,5 s
      ["pointerdown", "touchstart", "scroll", "keydown"].forEach((t) => addEventListener(t, mountSheet, { once: true, passive: true }));
      // economia de dados (saveData ou 2g): sem o cronometrado, so na primeira interacao; sem navigator.connection (iOS), como sempre
      const conn = navigator.connection;
      const lowData = !!conn && (conn.saveData === true || /2g/.test(conn.effectiveType || ""));
      const idle = () => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(mountSheet, { timeout: 1500 }) : mountSheet()), 1500);
      if (!lowData) { if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true }); }
      // voltar de /booked (bfcache): pagina restaurada com a folha fechada e destravada, sem mexer no historico
      addEventListener("pageshow", (e) => {
        if (!e.persisted) return;
        closeSheet(true);
        if (history.state && history.state.mqSheet) history.replaceState(null, "");
        calSent.delete("calendly.event_scheduled");   // um novo agendamento volta a levar para /booked
      });
    }

    // etapas dentro do Calendly (folha e inline), cada uma medida uma vez
    addEventListener("message", (e) => {
      if (e.origin !== "https://calendly.com" || !e.data || typeof e.data.event !== "string") return;
      const ev = e.data.event;
      const from = sheetBody && e.source === frameWin(sheetBody) ? "sheet" : slot && e.source === frameWin(slot) ? "inline" : "";
      if (from === "sheet" && !sheetAlive) { sheetAlive = true; sheet.querySelector(".book-sheet-slow").hidden = true; }
      if ((ev === "calendly.profile_page_viewed" || ev === "calendly.event_type_viewed") && from) { loaded[from] = true; viewed(); }
      if (ev === "calendly.date_and_time_selected" && !calSent.has(ev)) { calSent.add(ev); track("calendly-time-selected"); }
      if (ev === "calendly.event_scheduled" && !calSent.has(ev)) {
        calSent.add(ev);
        track("call-booked");
        // if (window.fbq) window.fbq("track", "Schedule");   // ativar depois que o Zak remover a regra de URL do evento Schedule no Events Manager
        setTimeout(() => { closeSheet(true); location.href = (slot && slot.dataset.booked) || "booked"; }, 600);   // da tempo do evento sair; fecha a folha so no visual
      }
    });
  }

  /* ---- Secao vista (uma vez por secao; serve de profundidade de rolagem) ---- */
  const seen = new Set();
  const secObs = new IntersectionObserver((es) => es.forEach((en) => {
    const id = en.target.id;
    if (en.isIntersecting && id && !seen.has(id)) { seen.add(id); track("section-view", { section: id }); secObs.unobserve(en.target); }
  }), { threshold: 0, rootMargin: "0px 0px -40% 0px" });   // topo da secao passou de 60% da tela (nao depende da altura da secao)
  document.querySelectorAll("main section[id]").forEach((s) => secObs.observe(s));

  /* ---- FAQ: qual pergunta foi aberta (sem o texto do icone) ---- */
  document.querySelectorAll(".faq details").forEach((d) => d.addEventListener("toggle", () => {
    if (!d.open) return;
    const s = d.querySelector("summary");
    if (!s) return;
    const q = [...s.childNodes].filter((n) => !(n.nodeType === 1 && (n.getAttribute("aria-hidden") === "true" || n.classList.contains("plus"))))
      .map((n) => n.textContent).join("").trim().slice(0, 60);
    track("faq-open", { q });
  }));

  observeReveals();

  /* ?static: mostra tudo de uma vez (screenshots de pagina inteira) */
  if (/[?&]static/.test(location.search)) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    document.querySelectorAll(".tagline .w").forEach((w) => w.classList.add("is-on"));
    document.querySelectorAll(".wall-col, .marquee-track").forEach((c) => { c.style.animation = "none"; });
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
    document.documentElement.style.scrollBehavior = "auto";
  }
})();
