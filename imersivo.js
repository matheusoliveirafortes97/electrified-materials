/* Movimento 3D imersivo: a rolagem é uma câmera que atravessa os planos das imagens.
   Cada imagem surge do fundo, para enquanto o texto é lido e passa pela câmera,
   entregando a cena para a próxima etapa (e para o próximo capítulo). */
(() => {
  if (window.EMCO_REDUZIR) return;
  document.documentElement.classList.add("imersivo");

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const caps = [...document.querySelectorAll(".historia")].map((cap) => ({
    cap,
    quadros: [...cap.querySelectorAll(".quadro")],
    mapa: cap.querySelector(".mapa"),
    lado: cap.classList.contains("historia--esquerda") ? -1 : 1,
    passos: [...cap.querySelectorAll(".passo")],
    palco: cap.hasAttribute("data-saida-suave") ? cap.querySelector(".historia-palco") : null,
    faixas: [],
  }));
  // Cada imagem fica parada enquanto sua etapa está na tela: [ini, fim] em telas de rolagem.
  const medir = () => {
    for (const c of caps) {
      c.faixas = c.quadros.map((_, i) => {
        const p = c.passos.find((el) => Number(el.dataset.quadro) === i);
        if (!p) return [i, i];
        const H = window.EMCO.vh();
        const ini = p.offsetTop / H;
        return [ini, ini + Math.max(0, p.offsetHeight / H - 1)];
      });
    }
  };
  medir();
  addEventListener("resize", medir);
  addEventListener("load", medir);
  const canvas = document.querySelector(".cine-canvas");
  const faixa = document.querySelector(".faixa");
  const itens = [...document.querySelectorAll(".faixa-trilho li")];
  const celular = matchMedia("(max-width: 860px)");
  // r18: quem pede menos movimento no sistema mantém o vídeo da rolagem, mas sem giros e voos 3D
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  // r18 (celular): o mapa aproxima dos pinos conforme as unidades avançam (viewBox animado)
  const vistaLonge = [150, 20, 330, 490], vistaPerto = [236, 92, 290, 330];

  // Inclinação que segue o mouse (suavizada); no celular fica neutra.
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  // Patamar: perto do centro da etapa a imagem fica parada para a leitura.
  const patamar = (d) => Math.sign(d) * Math.max(0, Math.abs(d) - 0.22) / 0.78;

  const quadro = () => {
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    const H = window.EMCO.vh();
    const forca = calmo.matches ? 0 : celular.matches ? 0.55 : 1;

    for (const c of caps) {
      const r = c.cap.getBoundingClientRect();
      if (r.bottom < -H || r.top > 2 * H) continue;
      const s = -r.top / H; // 0 = 1ª etapa centralizada; 1 = 2ª etapa…

      c.quadros.forEach((q, i) => {
        const [ini, fim] = c.faixas[i] || [i, i];
        // Emenda (data-emenda no quadro seguinte): o vídeo anterior termina no mesmo quadro em que o
        // próximo começa. Entre as duas etapas nada voa: os dois ficam parados e trocam no meio do caminho.
        const prox = c.quadros[i + 1], ant = c.quadros[i - 1];
        let e = patamar(s < ini ? s - ini : s > fim ? s - fim : 0);
        let op = e < 0 ? clamp(1 + e * 1.15) : clamp(1 - e * 1.7);
        if (prox && prox.hasAttribute("data-emenda") && s > fim) {
          e = 0; op = s < (fim + c.faixas[i + 1][0]) / 2 ? 1 : 0;
        } else if (ant && q.hasAttribute("data-emenda") && s < ini) {
          e = 0; op = s >= (c.faixas[i - 1][1] + ini) / 2 ? 1 : 0;
        }
        const z = (e < 0 ? e * 950 : e * 460) * (calmo.matches ? 0 : 1); // vem do fundo / passa pela câmera
        const x = -c.lado * e * 7 * forca;                  // desliza na direção do texto
        const ry = (-c.lado * e * 16 + mx * 7) * forca;
        const rx = (e * 4 - my * 5) * forca;
        q.style.opacity = op.toFixed(3);
        q.style.transform =
          `translate3d(${x.toFixed(2)}vw, ${(my * -14).toFixed(1)}px, ${z.toFixed(1)}px) ` +
          `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
      });

      // r15: saída suave (data-saida-suave): quando o palco deixa de ficar fixo, a cena avança um pouco
      // para a câmera e dissolve no fundo, entregando a tela à próxima seção sem corte.
      if (c.palco) {
        const fora = s - (c.cap.offsetHeight / H - 1);
        if (fora > 0) {
          const u = clamp(fora / 0.75);
          c.palco.style.opacity = (1 - u).toFixed(3);
          c.palco.style.transform = `translate3d(0, ${(fora * H * 0.55).toFixed(1)}px, 0) scale(${(1 + u * 0.08).toFixed(4)})`;
        } else if (c.palco.style.opacity) { c.palco.style.opacity = ""; c.palco.style.transform = ""; }
      }

      if (c.mapa) {
        const e = clamp(s, -1, 3);
        if (celular.matches) {
          const u = clamp(s / 0.9), k = u * u * (3 - 2 * u);
          const vb = vistaLonge.map((a, i) => (a + (vistaPerto[i] - a) * k).toFixed(1)).join(" ");
          if (c.mapa.getAttribute("viewBox") !== vb) c.mapa.setAttribute("viewBox", vb);
        } else if (c.mapa.getAttribute("viewBox") !== "0 0 760 670") c.mapa.setAttribute("viewBox", "0 0 760 670");
        c.mapa.style.transform =
          `rotateX(${(24 - e * 5 - my * 6).toFixed(2)}deg) rotateZ(${(-6 + e * 3).toFixed(2)}deg) ` +
          `rotateY(${(mx * 10).toFixed(2)}deg) translateZ(${(e < 0 ? e * 400 : 0).toFixed(1)}px)`;
        if (calmo.matches) c.mapa.style.transform = "rotateX(18deg) rotateZ(-4deg)";
        c.mapa.style.opacity = clamp(1 + s * 1.2).toFixed(3);
      }
    }

    // Abertura: o vídeo ganha profundidade com o mouse.
    if (canvas) {
      canvas.style.transform = `scale(1.06) translate3d(${(mx * -16).toFixed(1)}px, ${(my * -10).toFixed(1)}px, 0)`;
    }

    // Faixa de materiais em curva: os itens giram conforme a posição na tela.
    if (faixa) {
      const r = faixa.getBoundingClientRect();
      if (r.bottom > 0 && r.top < H) {
        for (const li of itens) {
          const b = li.getBoundingClientRect();
          const u = clamp(((b.left + b.width / 2) / innerWidth - 0.5) * 2, -1.4, 1.4);
          // r18: no celular a curva é mais suave (tela estreita: com a curva cheia os itens sumiam nas bordas)
          const [g, zz, op] = celular.matches ? [0, 0, 0.35] : [32, 160, 0.6];
          li.style.transform = `rotateY(${(-u * g * (calmo.matches ? 0 : 1)).toFixed(2)}deg) translateZ(${(-Math.abs(u) * zz * (calmo.matches ? 0 : 1)).toFixed(1)}px)`;
          li.style.opacity = clamp(1.25 - Math.abs(u) * op).toFixed(3);
        }
      }
    }

    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
})();
