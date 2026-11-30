/* Animações dentro de um capítulo: o quadro .quadro-anim troca a imagem fixa por um vídeo
   em quadros, tocado pela rolagem enquanto a etapa está na tela (frente e trás).
   data-de / data-ate: posição da etapa (0 = 1ª etapa centralizada) onde o vídeo começa e termina. */
(() => {
  const reduzir = !!window.EMCO_REDUZIR;
  const celular = matchMedia("(max-width: 860px)").matches;

  document.querySelectorAll(".quadro-anim").forEach((el) => {
    const cap = el.closest(".historia");
    const canvas = el.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const total = Number(el.dataset.total);
    const padrao = celular ? el.dataset.mobile : el.dataset.desktop;
    const de = parseFloat(el.dataset.de ?? -0.6), ate = parseFloat(el.dataset.ate ?? 0.45);
    const esquerda = !!el.closest(".historia--esquerda");
    const focoBase = celular ? parseFloat(el.dataset.focoMobile ?? (esquerda ? 0.18 : 0.82)) : 0.5; // mesmo enquadramento do object-position das imagens
    // r14 (só desktop): data-foco="a,b,t0,t1" desloca o recorte horizontal conforme o vídeo avança;
    // data-zoom="a,b,t0,t1" vai de cover (0) a contain (1), para caber a composição inteira no fim.
    const curva = (attr, attrCel) => { // r17: data-zoom-mobile / data-foco-curva-mobile valem no celular
      if (celular) attr = attrCel;
      if (!attr) return null;
      const [a, b, t0, t1] = attr.split(",").map(Number);
      return (t) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0 || 1))); return a + (b - a) * u * u * (3 - 2 * u); };
    };
    const focoT = curva(el.dataset.foco, el.dataset.focoCurvaMobile), zoomT = curva(el.dataset.zoom, el.dataset.zoomMobile);
    const reg = el.dataset.id ? (window.EMCO_ANIM = window.EMCO_ANIM || {})[el.dataset.id] = { el, t: 0, caixa: null } : null;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    let atual = 0, desenhado = -1, iniciado = false, perto = false;

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const carregar = (i) => {
      if (quadros[i]) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => desenhar(true);
      img.src = src(i);
      quadros[i] = img;
    };
    const iniciar = () => {
      if (iniciado) return;
      iniciado = true;
      carregar(0);
      if (reduzir) return;
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 4 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 60); };
      lote();
    };
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; }
      return -1;
    };
    function desenhar(forcar) {
      const j = maisProximo(Math.round(atual));
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j], cw = canvas.width, ch = canvas.height;
      const t = total > 1 ? j / (total - 1) : 0;
      const capa = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const cont = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
      const e = zoomT ? capa + (cont - capa) * zoomT(t) : capa;
      const foco = focoT ? focoT(t) : focoBase;
      const w = img.naturalWidth * e, h = img.naturalHeight * e;
      const ox = (cw - w) * foco, oy = (ch - h) / 2;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, ox, oy, w, h);
      if (oy > 1) { // contain: as bordas de cima e de baixo dissolvem no fundo (sem linha reta)
        const g = ctx.createLinearGradient(0, oy, 0, oy + h);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.16, "#000"); g.addColorStop(0.82, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = "source-over";
      }
      if (cw - w > 2) { // r17: menor que o quadro (zoom > 1): as laterais também dissolvem
        const g = ctx.createLinearGradient(Math.max(ox, 0), 0, Math.min(ox + w, cw), 0);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.1, "#000"); g.addColorStop(0.9, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = "source-over";
      }
      if (reg) { reg.t = t; reg.caixa = { ox, oy, w, h, cw, ch }; }
      if (zoomT && el.style.backgroundImage !== "none") el.style.backgroundImage = "none"; // com contain, a imagem de espera não pode aparecer atrás
      desenhado = j;
    }
    const ajustar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(el.clientWidth * dpr);
      canvas.height = Math.round(el.clientHeight * dpr);
      desenhar(true);
    };

    new IntersectionObserver(([e]) => { if (e.isIntersecting) iniciar(); }, { rootMargin: "200% 0px" }).observe(cap);
    new IntersectionObserver(([e]) => { perto = e.isIntersecting; if (perto) laco(); }, { rootMargin: "30% 0px" }).observe(cap);

    function laco() {
      if (!perto) return;
      const s = -cap.getBoundingClientRect().top / innerHeight;
      const t = reduzir ? 0 : Math.min(1, Math.max(0, (s - de) / (ate - de)));
      const alvo = t * (total - 1);
      atual += (alvo - atual) * 0.22;
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(false);
      requestAnimationFrame(laco);
    }
    addEventListener("resize", ajustar);
    ajustar();
  });

  /* Rótulos ancorados no vídeo (ex.: Li / Ni / Co nas 3 saídas do refino).
     data-em = {"idDaAnimacao": [[tIni, tFim, x, y, flags?], ...]}: x, y em fração do quadro do vídeo.
     flags: "p" = rótulo compacto; "c" = centrado no ponto; "d" = só no desktop (no celular a saída fica fora do recorte).
     6º e 7º itens opcionais: deslocamento do rótulo em px, com linha-guia até o ponto. */
  const celularR = matchMedia("(max-width: 860px)");
  const rotulos = [...document.querySelectorAll("[data-em]")].map((r) => ({ r, em: JSON.parse(r.dataset.em), pai: r.offsetParent || r.parentElement }));
  if (!rotulos.length) return;
  const visivel = (el) => (el.style.opacity !== "" ? parseFloat(el.style.opacity) > 0.5 : el.classList.contains("ativo"));
  const atualizar = () => {
    for (const o of rotulos) {
      let pos = null;
      for (const [id, faixas] of Object.entries(o.em)) {
        const a = window.EMCO_ANIM && window.EMCO_ANIM[id];
        if (!a || !a.caixa || !visivel(a.el)) continue;
        const f = faixas.find(([t0, t1, , , fl = ""]) => a.t >= t0 - 1e-3 && a.t <= t1 + 1e-3 && !(celularR.matches && fl.includes("d")));
        if (!f) continue;
        const rc = a.el.getBoundingClientRect(), rp = o.r.parentElement.getBoundingClientRect(), k = a.caixa;
        pos = [rc.left - rp.left + ((k.ox + f[2] * k.w) / k.cw) * rc.width, rc.top - rp.top + ((k.oy + f[3] * k.h) / k.ch) * rc.height];
        o.r.classList.toggle("pequeno", (f[4] || "").includes("p"));
        o.r.classList.toggle("centro", (f[4] || "").includes("c")); // r17: centrado no ponto, sem bolinha (potes)
        // r17: [.., dx, dy] = o rótulo fica afastado do ponto (em px) e uma linha fina o liga à saída
        const dx = f[5] || 0, dy = f[6] || 0;
        o.r.classList.toggle("guiado", !!(dx || dy));
        if (dx || dy) {
          pos[0] += dx; pos[1] += dy;
          o.r.style.setProperty("--guia-l", Math.hypot(dx, dy).toFixed(1) + "px");
          o.r.style.setProperty("--guia-a", Math.atan2(-dy, -dx).toFixed(4) + "rad");
        }
        break;
      }
      o.r.classList.toggle("ativo", !!pos);
      if (pos) o.r.style.transform = "translate3d(" + pos[0].toFixed(1) + "px, " + pos[1].toFixed(1) + "px, 0)";
    }
    requestAnimationFrame(atualizar);
  };
  requestAnimationFrame(atualizar);
})();
