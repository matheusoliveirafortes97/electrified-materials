/* Scrollytelling EMCO: idioma, capítulos com palco fixo, faixa horizontal e mapa. */
(() => {
  const raiz = document.documentElement;
  /* r20: movimento e idioma passaram para comum.js (valem em todas as páginas). */
  const reduzir = !!window.EMCO_REDUZIR;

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
