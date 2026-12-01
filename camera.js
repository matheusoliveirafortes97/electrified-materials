/* r18 · Base comum das animações por quadros (abertura, ponte e capítulos).
   - EMCO.vh(): altura estável da tela (100svh). No celular, a barra de endereço muda o innerHeight
     ao rolar; usar o svh evita saltos de quadro e recálculos durante a rolagem.
   - EMCO.celular: mesmo ponto de quebra do CSS (860px).
   - EMCO.camera(attr): "câmera" do celular para vídeos 16:9 numa tela vertical.
       attr = "t cx v cy | t cx v cy | ..."  (t = posição no vídeo 0..1)
       cx/cy = centro do enquadramento em fração do quadro (x) e da tela (y);
       v = fração da largura do vídeo visível (0 = preencher a tela, "cover").
     Entre as marcas a câmera anda numa curva suave (Hermite monotônica, sem ultrapassar).
   - EMCO.desenhar(ctx, img, cw, ch, cam): desenha com a câmera e dissolve as bordas
     quando o vídeo não preenche a tela (sem linha reta, sem fundo piscando). */
(() => {
  const E = (window.EMCO = window.EMCO || {});
  E.celular = matchMedia("(max-width: 860px)").matches;

  let sonda = null, vhCache = 0;
  E.vh = () => {
    if (!vhCache) {
      if (!sonda) {
        sonda = document.createElement("div");
        sonda.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
        document.documentElement.appendChild(sonda);
      }
      vhCache = sonda.offsetHeight || innerHeight;
    }
    return vhCache;
  };
  // só recalcula quando a largura muda (giro da tela), não quando a barra do navegador aparece/some
  let larg = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== larg || !E.celular) { larg = innerWidth; vhCache = 0; } });

  const hermite = (xs, ys) => {
    const n = xs.length;
    if (n === 1) return () => ys[0];
    const d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i] || 1));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
    };
  };

  E.camera = (attr) => {
    if (!attr) return null;
    const k = attr.split("|").map((s) => s.trim().split(/\s+/).map(Number)).sort((a, b) => a[0] - b[0]);
    const ts = k.map((r) => r[0]);
    const fx = hermite(ts, k.map((r) => r[1] ?? 0.5));
    const fy = hermite(ts, k.map((r) => r[3] ?? 0.5));
    const vs = k.map((r) => r[2] || 0); // 0 = cover; resolvido na hora de desenhar (depende da tela)
    return { em: (t) => ({ cx: fx(t), cy: fy(t), vs, ts }) };
  };

  // fração visível: interpola entre as marcas já resolvidas (cover vira número)
  const resolverV = (cam, t, vCapa) => hermite(cam.ts, cam.vs.map((v) => (v > 0 ? Math.min(v, 1) : vCapa)))(t);

  E.desenhar = (ctx, img, cw, ch, cam, t) => {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const capa = Math.max(cw / iw, ch / ih);
    const c = cam.em(t);
    const v = resolverV(c, t, cw / (capa * iw));
    const e = Math.max(cw / (v * iw), cw / iw); // nunca menor que a largura inteira do vídeo
    const w = iw * e, h = ih * e;
    let ox = cw / 2 - c.cx * w, oy = ch * c.cy - h / 2;
    if (w >= cw) ox = Math.min(0, Math.max(cw - w, ox));
    if (h >= ch) oy = Math.min(0, Math.max(ch - h, oy));
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, ox, oy, w, h);
    // bordas: o esmaecimento cresce junto com a sobra (contínuo, sem "estalo" quando deixa de cobrir)
    const sobraV = Math.max(0, Math.max(oy, ch - (oy + h))), sobraH = Math.max(0, Math.max(ox, cw - (ox + w)));
    if (sobraV > 0.5) {
      const f = Math.min(0.18, (sobraV / h) * 1.6);
      const g = ctx.createLinearGradient(0, oy, 0, oy + h);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(f, "#000"); g.addColorStop(1 - f, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
    }
    if (sobraH > 0.5) {
      const f = Math.min(0.12, (sobraH / w) * 1.6);
      const g = ctx.createLinearGradient(ox, 0, ox + w, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(f, "#000"); g.addColorStop(1 - f, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-in"; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
    }
    return { ox, oy, w, h, cw, ch };
  };

  // Canvas: só muda o tamanho se a área realmente mudou (trocar width/height apaga o desenho).
  E.dimensionar = (canvas, el) => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round((el || canvas).clientWidth * dpr), h = Math.round((el || canvas).clientHeight * dpr);
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h;
    return true;
  };
})();
