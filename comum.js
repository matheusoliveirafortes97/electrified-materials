/* r20 · Base comum de TODAS as páginas (home e internas), carregada antes dos outros scripts:
   - preferência de movimento (window.EMCO_REDUZIR) e botão "Reduzir movimento";
   - idioma EN/PT (fica salvo e vale ao trocar de página);
   - topo de vidro ao rolar;
   - menu: dropdown "Market Segments" (hover/clique/teclado/Esc/clique fora) e menu de tela cheia no celular. */
(() => {
  const raiz = document.documentElement;

  /* ── Movimento ─────────────────────────────────────────────────────────── */
  const reduzir = localStorage.getItem("emco-movimento") === "reduzido";
  window.EMCO_REDUZIR = reduzir;
  raiz.classList.toggle("mov-reduzido", reduzir);
  document.querySelectorAll(".movimento").forEach((b) => {
    b.setAttribute("aria-pressed", String(reduzir));
    if (reduzir) b.innerHTML = '<span class="en">Turn motion on</span><span class="pt">Ativar movimento</span>';
    b.addEventListener("click", () => {
      localStorage.setItem("emco-movimento", reduzir ? "normal" : "reduzido");
      location.reload();
    });
  });

  /* ── Idioma EN/PT ──────────────────────────────────────────────────────── */
  const salvo = localStorage.getItem("emco-idioma");
  const inicial = salvo || (/^pt/i.test(navigator.language || "") ? "pt" : "en");
  const aplicar = (l) => {
    raiz.dataset.lang = l;
    raiz.lang = l === "pt" ? "pt-BR" : "en";
    localStorage.setItem("emco-idioma", l);
    document.dispatchEvent(new CustomEvent("emco:idioma", { detail: l }));
  };
  aplicar(inicial);
  document.querySelectorAll(".idioma").forEach((b) =>
    b.addEventListener("click", () => aplicar(raiz.dataset.lang === "pt" ? "en" : "pt"))
  );

  /* ── Topo de vidro ao rolar ────────────────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const aoRolar = () => topo && topo.classList.toggle("rolou", scrollY > 40 || raiz.classList.contains("pagina-interna"));
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Dropdown "Market Segments" ────────────────────────────────────────── */
  const celular = () => matchMedia("(max-width: 860px)").matches;
  document.querySelectorAll(".menu-grupo").forEach((grupo) => {
    const pai = grupo.querySelector(".menu-pai");
    const sub = grupo.querySelector(".submenu");
    const itens = [...sub.querySelectorAll("a")];
    let fechar = 0, porHover = false;
    const abrir = (sim, focar) => {
      clearTimeout(fechar);
      if (!sim) porHover = false;
      grupo.classList.toggle("aberto", sim);
      pai.setAttribute("aria-expanded", String(sim));
      if (sim && focar != null) itens[focar === -1 ? itens.length - 1 : focar]?.focus();
    };
    const aberto = () => grupo.classList.contains("aberto");

    // Hover só com mouse de verdade e no desktop; um pequeno atraso deixa passar do botão ao submenu
    grupo.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || celular()) return;
      if (!aberto()) { abrir(true); porHover = true; } else clearTimeout(fechar);
    });
    grupo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !celular() && porHover) fechar = setTimeout(() => abrir(false), 180); });
    // clique: se o hover já abriu, o clique "fixa" o menu aberto em vez de fechá-lo
    pai.addEventListener("click", () => { if (porHover) { porHover = false; return; } abrir(!aberto()); });
    pai.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); abrir(true, 0); }
      if (e.key === "ArrowUp") { e.preventDefault(); abrir(true, -1); }
    });
    sub.addEventListener("keydown", (e) => {
      const i = itens.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); itens[(i + 1) % itens.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); itens[(i - 1 + itens.length) % itens.length].focus(); }
      if (e.key === "Home") { e.preventDefault(); itens[0].focus(); }
      if (e.key === "End") { e.preventDefault(); itens[itens.length - 1].focus(); }
    });
    sub.addEventListener("click", (e) => { if (e.target.closest("a")) abrir(false); });
    document.addEventListener("click", (e) => { if (aberto() && !grupo.contains(e.target)) abrir(false); });
    grupo.addEventListener("focusout", (e) => { if (!celular() && aberto() && !grupo.contains(e.relatedTarget)) abrir(false); });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && aberto()) { e.stopPropagation(); abrir(false); pai.focus(); }
    }, true);
  });

  /* ── Menu do celular: tela cheia, fecha no link, no Esc ou no botão ───── */
  const botaoMenu = document.querySelector(".menu-botao");
  const menu = document.getElementById("menu-principal");
  if (botaoMenu && menu) {
    const focaveis = () => [botaoMenu, ...menu.querySelectorAll("a, button")];
    const abrir = (sim) => {
      raiz.classList.toggle("menu-aberto", sim);
      botaoMenu.setAttribute("aria-expanded", String(sim));
      if (sim) setTimeout(() => menu.querySelector("a, button")?.focus({ preventScroll: true }), 80);
    };
    botaoMenu.addEventListener("click", () => abrir(!raiz.classList.contains("menu-aberto")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) abrir(false); });
    addEventListener("keydown", (e) => {
      if (!raiz.classList.contains("menu-aberto")) return;
      if (e.key === "Escape") { abrir(false); botaoMenu.focus(); }
      if (e.key === "Tab") { // o foco fica dentro do menu aberto
        const f = focaveis().filter((el) => el.offsetParent !== null), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    matchMedia("(max-width: 860px)").addEventListener("change", (m) => { if (!m.matches) abrir(false); });
  }
})();
