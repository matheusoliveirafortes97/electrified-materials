/* Travessias: vídeos de transição entre capítulos, tocados pela rolagem (frente e trás).
   Cada .travessia declara data-total, data-desktop e data-mobile (padrão com {n}).
   Carregamento progressivo: só começa perto da tela, em passadas (1 a cada 8, 4, 2, 1),
   e mostra o quadro já carregado mais próximo enquanto o resto chega. */
(() => {
  const reduzir = !!window.EMCO_REDUZIR;
  const E = window.EMCO;
  const celular = E.celular; // r18: mesmo ponto de quebra do CSS (860px)

  document.querySelectorAll(".travessia").forEach((sec) => {
    const canvas = sec.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const total = Number(sec.dataset.total);
    const padrao = celular ? sec.dataset.mobile : sec.dataset.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const legendas = [...sec.querySelectorAll(".travessia-legenda")];
    const camM = celular ? E.camera(sec.dataset.camMobile) : null;
    const palco = sec.querySelector(".travessia-palco");
    let atual = 0, desenhado = -1, iniciado = false, visivel = false;

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const carregar = (i) => {
      if (quadros[i]) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { if (desenhado === -1 || Math.abs(Math.round(atual) - i) < Math.abs(Math.round(atual) - desenhado)) desenhar(true); };
      img.src = src(i);
      quadros[i] = img;
    };
    const iniciar = () => {
      if (iniciado) return;
      iniciado = true;
      carregar(0);
      carregar(total - 1);
      if (reduzir) return;
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 4 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 60); };
      lote();
    };

    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };
    function desenhar(forcar) {
      const j = maisProximo(Math.round(atual));
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      if (camM) {
        E.desenhar(ctx, img, cw, ch, camM, total > 1 ? j / (total - 1) : 0);
        if (palco.style.backgroundImage !== "none") palco.style.backgroundImage = "none"; // a imagem de espera não aparece nas bordas
        desenhado = j; return;
      }
      const e = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * e, h = img.naturalHeight * e;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    }
    const ajustar = () => { if (E.dimensionar(canvas)) desenhar(true); };
    const progresso = () => {
      const r = sec.getBoundingClientRect();
      const curso = sec.offsetHeight - E.vh();
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    // Começa a baixar 1,5 tela antes de chegar; anima só enquanto está perto.
    new IntersectionObserver(([e]) => { if (e.isIntersecting) iniciar(); }, { rootMargin: "150% 0px" }).observe(sec);
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) laco(); }, { rootMargin: "20% 0px" }).observe(sec);

    function laco() {
      if (!visivel) return;
      const p = progresso();
      const alvo = reduzir ? 0 : p * (total - 1);
      atual += (alvo - atual) * 0.2;            // suaviza sem perder o vínculo com a rolagem
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(false);
      for (const l of legendas) {
        const de = parseFloat(l.dataset.de || 0), ate = parseFloat(l.dataset.ate || 1);
        l.classList.toggle("ativo", p >= de && p <= ate);
      }
      requestAnimationFrame(laco);
    }
    addEventListener("resize", ajustar);
    ajustar();
  });
})();
