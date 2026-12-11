/* r20 · Interações das páginas internas: revelar ao rolar, WhatsApp, biografias, abas e lista
   do Newsroom (lida de dados/noticias.json) e vídeos do YouTube que só carregam no clique. */
(() => {
  const S = window.SITE || {};
  const raiz = document.documentElement;
  const pt = () => raiz.dataset.lang === "pt";

  /* ── Revelar ao rolar ──────────────────────────────────────────────────── */
  const io = "IntersectionObserver" in window && !window.EMCO_REDUZIR
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }), { threshold: 0.12 })
    : null;
  const observar = (raizEl) => raizEl.querySelectorAll(".revelar:not(.visto)").forEach((el) => (io ? io.observe(el) : el.classList.add("visto")));
  observar(document);

  /* ── WhatsApp flutuante ────────────────────────────────────────────────── */
  const whats = document.querySelector(".whats");
  if (whats && S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    whats.href = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    const aoRolar = () => whats.classList.toggle("visivel", scrollY > innerHeight * 0.5);
    addEventListener("scroll", aoRolar, { passive: true });
    aoRolar();
  }

  /* ── Biografias: abre e fecha no próprio cartão ────────────────────────── */
  document.querySelectorAll(".perfil-mais").forEach((b) => {
    const bio = document.getElementById(b.getAttribute("aria-controls"));
    // biografia curta (só 1 parágrafo que cabe no recorte) não precisa de botão
    const precisa = () => bio.scrollHeight > bio.clientHeight + 4 || bio.querySelector("div p");
    if (!precisa()) { b.hidden = true; bio.classList.add("inteira"); return; }
    b.addEventListener("click", () => {
      const abrir = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(abrir));
      bio.classList.toggle("inteira", abrir);
      if (!abrir) b.closest(".perfil").scrollIntoView({ block: "nearest", behavior: window.EMCO_REDUZIR ? "auto" : "smooth" });
    });
  });

  /* ── Abas (Newsroom): teclado com setas, Home/End; a aba fica no endereço (#media) ── */
  document.querySelectorAll(".abas").forEach((lista) => {
    const abas = [...lista.querySelectorAll('[role="tab"]')];
    const selecionar = (aba, focar, gravar) => {
      abas.forEach((a) => {
        const sim = a === aba;
        a.setAttribute("aria-selected", String(sim));
        a.tabIndex = sim ? 0 : -1;
        document.getElementById(a.getAttribute("aria-controls")).hidden = !sim;
      });
      if (focar) aba.focus();
      if (gravar) history.replaceState(null, "", "#" + aba.id.replace("aba-", ""));
    };
    abas.forEach((a, i) => {
      a.addEventListener("click", () => selecionar(a, false, true));
      a.addEventListener("keydown", (e) => {
        const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        selecionar(abas[(n + abas.length) % abas.length], true, true);
      });
    });
    const doEndereco = () => { const a = document.getElementById("aba-" + location.hash.slice(1)); if (a) selecionar(a, false, false); };
    addEventListener("hashchange", doEndereco);
    doEndereco();
  });

  /* ── Newsroom: a lista vem de dados/noticias.json (basta editar o JSON) ─── */
  const caixa = document.querySelector("[data-noticias]");
  const MES = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                pt: ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."] };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bi = (en, ptx) => `<span class="en">${en}</span><span class="pt">${ptx}</span>`;
  const quando = (iso) => {
    const [a, m, d] = iso.split("-").map(Number);
    return `<time datetime="${esc(iso)}">${bi(`${MES.en[m - 1]} ${d}, ${a}`, `${d} ${MES.pt[m - 1]} ${a}`)}</time>`;
  };
  const SETA = '<svg class="seta" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 13 14 6M8 6h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const modelos = {
    press: (n) => `<article class="noticia"><div class="noticia-meta">${quando(n.data)}<span>${bi("Press release", "Comunicado")}</span></div>
      <h3><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.titulo)}</a></h3><span class="noticia-ler">${bi("Read release", "Ler comunicado")}${SETA}</span></article>`,
    media: (n) => `<article class="noticia noticia--midia"><div class="noticia-meta">${quando(n.data)}<span>${esc(n.fonte)}</span></div>
      <h3><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.titulo)}</a></h3><p>${esc(n.resumo)}</p><span class="noticia-ler">${bi("Read more", "Leia mais")}${SETA}</span></article>`,
    video: (n, pre) => `<article class="noticia noticia--video"><div class="video" data-youtube="${esc(n.youtube)}">
      <img src="${n.capa ? esc(pre + n.capa) : `https://i.ytimg.com/vi/${esc(n.youtube)}/hqdefault.jpg`}" alt="" width="1280" height="720" loading="lazy" decoding="async">
      <button class="video-play" type="button" aria-label="${esc("Play video: " + n.titulo)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l10.5-6.5L8 5.5Z"/></svg></button></div>
      <div class="noticia-meta">${quando(n.data)}<span>${esc(n.fonte || "")}</span></div>
      <h3><a href="${esc(n.url || "https://youtu.be/" + n.youtube)}" target="_blank" rel="noopener">${esc(n.titulo)}</a></h3><span class="noticia-ler">${bi("Watch on YouTube", "Assistir no YouTube")}${SETA}</span></article>`,
  };
  if (caixa) {
    fetch(caixa.dataset.noticias, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((dados) => {
        for (const k of Object.keys(modelos)) {
          const lista = caixa.querySelector(`[data-lista="${k}"]`);
          if (!lista || !Array.isArray(dados[k])) continue;
          const itens = [...dados[k]].sort((a, b) => (a.data < b.data ? 1 : -1));
          lista.innerHTML = itens.map((n) => modelos[k](n, caixa.dataset.pre || "")).join("");
          const cont = document.querySelector(`[data-n="${k}"]`);
          if (cont) cont.textContent = itens.length;
        }
      })
      .catch(() => { /* fica a versão estática gerada no HTML */ });
  }

  /* ── Vídeo do YouTube: só carrega (youtube-nocookie) quando a pessoa clica ── */
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".video-play");
    if (!b) return;
    const v = b.closest(".video");
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.youtube)}?autoplay=1&rel=0`;
    f.title = b.getAttribute("aria-label").replace(/^Play video: /, "");
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    v.replaceChildren(f);
    v.classList.add("tocando");
  });
})();
