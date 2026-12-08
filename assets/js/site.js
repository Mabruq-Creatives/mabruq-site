/* Mabruq Creatives — landing V2: navegacao, revelar, hooks, frase, cards de video e modal. */
(() => {
  const REVIEW = false; // mostra os marcadores [CONFIRMAR]; trocar para false antes de publicar o site
  if (REVIEW || /[?&]review/.test(location.search)) document.documentElement.classList.add("review");

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const data = window.PORTFOLIO || { library: "", tabs: [], items: [] };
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

  function card(item) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `vcard reveal${item.vertical ? "" : " h"}`;
    b.setAttribute("aria-label", "Play video");
    // so o video: sem nome, rotulo ou duracao
    b.innerHTML = `
      <div class="vthumb">
        ${item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy" decoding="async">` : `<div class="vskeleton"></div>`}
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
  /* ---- Umami: eventos (o script so entra na versao publicada, via deploy.py) ---- */
  function track(name, data) { try { if (window.umami) window.umami.track(name, data); } catch (_) {} }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (href.includes("#book") || href.includes("calendly.com")) track("book-call-click", { page: location.pathname });
    else if (href.includes("wa.link") || href.includes("wa.me")) track("whatsapp-click", { page: location.pathname });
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
    workTabs.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (b) show(b.dataset.work); });
    workTabs.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const k = btns.findIndex((b) => b.getAttribute("aria-selected") === "true");
      const next = btns[(k + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length];
      next.focus(); show(next.dataset.work);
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
          .map((i) => `<div class="wall-item"><img src="${i.poster}" alt="" decoding="async"></div>`).join("");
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
      el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${el.dataset.youtube}?autoplay=1&rel=0&modestbranding=1&start=${el.dataset.start || 0}"
        title="How Jack made $20k partnering with Mabruq" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    }, { once: true });
  });

  /* ---- Calendly embutido: carrega perto da seção; depois do agendamento vai para /booked ---- */
  const slot = document.querySelector("[data-calendly]");
  if (slot) {
    const URL_CAL = "https://calendly.com/mabruqcreatives/discovery-call-with-the-founder-zakwan-clone?hide_gdpr_banner=1&background_color=1c1a14&text_color=f5f0e6&primary_color=d9a441";
    const mount = () => {
      if (slot.dataset.mounted) return;
      slot.dataset.mounted = "1";
      const init = () => window.Calendly && window.Calendly.initInlineWidget({ url: URL_CAL, parentElement: slot });
      if (window.Calendly) return init();
      const s = document.createElement("script");
      s.src = "https://assets.calendly.com/assets/external/widget.js";
      s.async = true;
      s.onload = init;
      document.head.appendChild(s);
    };
    const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { mount(); near.disconnect(); } }, { rootMargin: "1200px 0px" });
    near.observe(slot);
    addEventListener("message", (e) => {
      if (e.origin === "https://calendly.com" && e.data && e.data.event === "calendly.event_scheduled") {
        track("call-booked");
        setTimeout(() => { location.href = slot.dataset.booked || "booked"; }, 400);   // da tempo do evento sair
      }
    });
  }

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
