/* Scrollytelling EMCO: idioma, capítulos com palco fixo, faixa horizontal e mapa. */
(() => {
  const raiz = document.documentElement;
  /* Movimento: ligado por padrão (é a rolagem do visitante que move as cenas).
     Só fica estático se o visitante escolher "Reduzir movimento" no rodapé. */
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

  /* ── Idioma EN/PT ─────────────────────────────────────────────────────── */
  const salvo = localStorage.getItem("emco-idioma");
  const inicial = salvo || (/^pt/i.test(navigator.language || "") ? "pt" : "en");
  const aplicar = (l) => {
    raiz.dataset.lang = l;
    raiz.lang = l === "pt" ? "pt-BR" : "en";
    localStorage.setItem("emco-idioma", l);
  };
  aplicar(inicial);
  document.querySelectorAll(".idioma").forEach((b) =>
    b.addEventListener("click", () => aplicar(raiz.dataset.lang === "pt" ? "en" : "pt"))
  );

  /* ── Capítulos: o passo no centro da tela escolhe o quadro/pino ativo ─── */
  document.querySelectorAll(".historia").forEach((cap) => {
    const passos = [...cap.querySelectorAll(".passo")];
    const quadros = [...cap.querySelectorAll(".quadro")];
    const pinos = [...cap.querySelectorAll(".pino")];
    const indice = [...cap.querySelectorAll(".indice li")];
    const palco = cap.querySelector(".historia-palco");

    const ativar = (passo) => {
      const n = passos.indexOf(passo);
      passos.forEach((p) => p.classList.toggle("ativo", p === passo));
      const q = Number(passo.dataset.quadro ?? -1);
      quadros.forEach((el, i) => el.classList.toggle("ativo", i === q));
      indice.forEach((el, i) => el.classList.toggle("ativo", i === q));
      const pino = Number(passo.dataset.pino ?? -1);
      pinos.forEach((el, i) => el.classList.toggle("ativo", i === pino));
      palco && palco.style.setProperty("--progresso", (n + 1) / passos.length);
    };

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && ativar(e.target)),
      { rootMargin: "-45% 0px -45% 0px" }
    );
    passos.forEach((p) => io.observe(p));
    if (passos[0]) ativar(passos[0]);
  });

  /* ── Faixa horizontal: rolagem vertical vira deslocamento lateral ─────── */
  const faixa = document.querySelector(".faixa");
  const trilho = faixa && faixa.querySelector(".faixa-trilho");
  if (faixa && trilho && !reduzir) {
    let pedido = false;
    const mover = () => {
      pedido = false;
      const r = faixa.getBoundingClientRect();
      const curso = faixa.offsetHeight - window.EMCO.vh(); // r18: altura estável no celular
      const p = Math.min(1, Math.max(0, -r.top / (curso || 1)));
      const distancia = Math.max(0, trilho.scrollWidth - innerWidth);
      trilho.style.transform = `translate3d(${(-p * distancia).toFixed(1)}px, 0, 0)`;
    };
    const agendar = () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } };
    addEventListener("scroll", agendar, { passive: true });
    addEventListener("resize", agendar);
    mover();
  }
})();
