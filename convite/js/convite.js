(function () {
  "use strict";
  const C = window.CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- textos e imagens vindos do config.js ---------- */
  $$("[data-cfg]").forEach(e => e.textContent = C[e.dataset.cfg]);
  $$("[data-img]").forEach(e => e.src = C.imagens[e.dataset.img]);
  $("#fundo").style.backgroundImage = `url("${C.imagens.fundo}")`;
  $("#caixa").style.backgroundImage = `url("${C.imagens.caixa}")`;
  $(".medalha b").classList.toggle("longo", String(C.idade).length > 3);
  if (String(C.idade).trim() === "1") $("#aninhos").textContent = "aninho!";

  const inicio = /^\d{4}-\d\d-\d\d$/.test(C.data) ? new Date(`${C.data}T${C.horario || "00:00"}:00`) : null;
  const dataOk = inicio && !isNaN(inicio);
  $("#vData").textContent = dataOk ? inicio.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "[DATA]";
  $("#vHora").textContent = C.horario || "[HORÁRIO]";
  if (C.endereco && !C.endereco.startsWith("["))
    $("#btnMapa").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(C.endereco);
  else $("#btnMapa").hidden = true;

  $("#cData").textContent = dataOk ? inicio.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) : "[DATA]";
  $("#cHora").textContent = C.horario ? "às " + C.horario : "[HORÁRIO]";
  if (String(C.idade).trim() === "1") $("#cAninhos").textContent = "aninho!";

  /* ---------- calendário ---------- */
  $("#btnAgenda").onclick = () => {
    if (!dataOk || !C.horario) { $("#avisoAgenda").textContent = "A data e o horário serão informados em breve."; return; }
    const fim = new Date(+inicio + C.duracaoHoras * 36e5);
    const f = d => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const titulo = `Aniversário de ${C.nome}`, onde = `${C.local} - ${C.endereco}`;
    $("#agGoogle").href = "https://calendar.google.com/calendar/render?" +
      new URLSearchParams({ action: "TEMPLATE", text: titulo, dates: `${f(inicio)}/${f(fim)}`, location: onde, details: C.textoConvite });
    const esc = s => String(s).replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Convite//PT", "BEGIN:VEVENT", `UID:${f(inicio)}@convite`,
      `DTSTAMP:${f(new Date())}`, `DTSTART:${f(inicio)}`, `DTEND:${f(fim)}`, `SUMMARY:${esc(titulo)}`,
      `LOCATION:${esc(onde)}`, `DESCRIPTION:${esc(C.textoConvite)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    $("#agIcs").href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    $("#agendas").hidden = false;
  };

  /* ---------- som: efeitos sintetizados + música ---------- */
  let audio, sons = true;
  function tom(freq, dur, vol = .12, tipo = "sine", atraso = 0, ate) {
    if (!sons || !audio) return;
    const t = audio.currentTime + atraso, o = audio.createOscillator(), g = audio.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  }
  const notas = (lista, passo, vol = .11) => lista.forEach((f, i) => tom(f, .5, vol, "sine", i * passo));
  const fanfarra = () => notas([523, 659, 784, 1047, 784, 1047, 1319], .1);
  const pulo = () => tom(260, .3, .14, "sine", 0, 720);
  const ops = () => { tom(392, .18, .12, "triangle", 0, 330); tom(294, .35, .12, "triangle", .2, 220); };
  function vento(dur) {
    if (!sons || !audio) return;
    const n = Math.floor(audio.sampleRate * dur), b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const f = audio.createBufferSource(), filtro = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime;
    f.buffer = b; filtro.type = "bandpass"; filtro.Q.value = 1.4; g.gain.value = .16;
    filtro.frequency.setValueAtTime(300, t); filtro.frequency.linearRampToValueAtTime(1100, t + dur * .5); filtro.frequency.linearRampToValueAtTime(350, t + dur);
    f.connect(filtro).connect(g).connect(audio.destination); f.start();
  }
  $("#btnSom").onclick = e => { sons = !sons; e.currentTarget.setAttribute("aria-pressed", sons); };
  const musica = C.musica ? new Audio() : null, btnM = $("#btnMusica");
  if (musica) { musica.loop = true; musica.volume = .45; musica.preload = "none"; musica.src = C.musica; } else btnM.hidden = true;
  if (musica) {
    musica.onplay = () => btnM.setAttribute("aria-pressed", "true");
    musica.onpause = () => btnM.setAttribute("aria-pressed", "false");
  }
  let musicaRecusada = false;
  const tocarMusica = () => musica && musica.play().catch(() => {});
  btnM.onclick = () => { if (musica.paused) { musicaRecusada = false; tocarMusica(); } else { musicaRecusada = true; musica.pause(); } };
  document.addEventListener("visibilitychange", () => {
    if (!musica) return;
    if (document.hidden) { musica.dataset.voltar = musica.paused ? "" : "1"; musica.pause(); }
    else if (musica.dataset.voltar) tocarMusica();
  });

  /* ---------- confete e balões (gravidade, resistência do ar, pouso) ---------- */
  const tela = $("#confete"), ctx = tela.getContext("2d");
  let pecas = [], animando = false, antes = 0;
  function explodir(n, px, py) {
    if (reduzido) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    tela.width = innerWidth * d; tela.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const cores = ["#d63a33", "#f6bd2b", "#6cab4b", "#5aa6e6", "#ff9fc0", "#fff3b0"];
    for (let i = 0; i < n; i++) {
      const balao = i % 18 === 0, ang = -Math.PI / 2 + (Math.random() - .5) * 1.3, v = 350 + Math.random() * 800;
      pecas.push({ x: px + (Math.random() - .5) * 90, y: py, balao, cor: cores[(balao ? i / 18 : i) % 5],
        vx: balao ? (Math.random() - .5) * 380 : Math.cos(ang) * v, vy: Math.sin(ang) * (balao ? 120 : v),
        r: balao ? 15 + Math.random() * 8 : 3 + Math.random() * 4, fase: Math.random() * 7, giro: Math.random() * 7,
        k: balao ? 1.1 : 2.6 + Math.random() * 1.6, chao: innerHeight * (.88 + Math.random() * .1), idade: 0 });
    }
    if (!animando) { animando = true; antes = 0; requestAnimationFrame(quadro); }
  }
  function quadro(agora) {
    const dt = Math.min(.033, antes ? (agora - antes) / 1000 : .016); antes = agora;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pecas = pecas.filter(p => p.idade < 6 && p.y > -80);
    for (const p of pecas) {
      p.idade += dt;
      const parado = !p.balao && p.y >= p.chao && p.vy > 0;
      if (!parado) {
        p.fase += dt * (p.balao ? 2 : 9);
        p.vx += (-p.k * p.vx + Math.sin(p.fase) * (p.balao ? 40 : 160)) * dt;
        p.vy += ((p.balao ? -620 : 900) - p.k * p.vy) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.giro += dt * (p.balao ? 0 : 4);
      }
      ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = Math.max(0, Math.min(1, (6 - p.idade) / 1.2));
      if (p.balao) {
        ctx.rotate(p.vx / 500);
        const g = ctx.createRadialGradient(-p.r * .35, -p.r * .45, 1, 0, 0, p.r * 1.3);
        g.addColorStop(0, "#fff"); g.addColorStop(.25, p.cor); g.addColorStop(1, p.cor);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 1.22, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#6b4a2a"; ctx.beginPath(); ctx.moveTo(0, p.r * 1.22); ctx.quadraticCurveTo(-p.vx / 8, p.r * 2.2, -p.vx / 14, p.r * 3.1); ctx.stroke();
      } else {
        ctx.rotate(p.giro); ctx.scale(1, parado ? .35 : Math.cos(p.fase));
        ctx.fillStyle = p.cor; ctx.fillRect(-p.r, -p.r * .65, p.r * 2, p.r * 1.3);
      }
      ctx.restore();
    }
    if (pecas.length) requestAnimationFrame(quadro); else { animando = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------- simulação física da abertura ----------
     Palco em grade de 100 x 125. Gravidade G em unidades/s². */
  const palco = $("#palco"), bento = $("#bento"), laco = $("#laco"), cordas = $("#cordas"), tampa = $("#tampa"), interior = $("#interior"), sombra = $("#sombraBento");
  const P = id => document.getElementById(id);
  const G = 420, CHAO = 122;
  let vez = 0, rodando = false;
  const inicial = () => ({ x: 50, y: 113, s: .72, giro: 0, bE: 18, bD: -18, pE: 0, pD: 0, cab: 0, olho: 0, cima: 0, agacha: 0, alt: 0, vira: 0 });
  let u, nos, puxao, preso, solto, olhar, ar, arco, fita, comprimento, voo, iman;

  function zerar() {
    u = inicial(); nos = 1; puxao = 0; preso = false; solto = false; olhar = false; voo = null; iman = 0;
    ar = { x: -45, y: 0, ax: -45, ay: 0, sobe: 0 };          // vento atual e vento desejado
    arco = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 };        // laço preso a uma mola
    comprimento = 44;
    fita = Array.from({ length: 16 }, (_, i) => ({ x: 50 - i * .4, y: 42 + i * 2.9, ox: 50 - i * .4, oy: 42 + i * 2.9 }));
    tampa.style.transform = "";
  }
  function pintar() {
    const k = palco.clientWidth / 100, w = 34 * k, h = w * 1.35;
    bento.style.transform = `translate(${u.x * k - w / 2}px,${(u.y - u.alt) * k - h * .985}px) rotate(${u.giro}deg) scale(${u.s})`;
    bento.style.transformOrigin = "50% 98.5%";
    const perto = Math.max(0, 1 - u.alt / 30);
    sombra.style.opacity = bento.style.opacity === "1" ? .25 + .55 * perto : 0;
    sombra.style.transform = `translate(${(u.x - 11) * k}px,${(u.y - 3) * k}px) scale(${u.s * (.6 + .4 * perto)})`;
    Bento.pose(u);
  }
  function pata() {
    const [lx, ly] = Bento.pata();
    const g = u.giro * Math.PI / 180, dx = (lx - 100) * .17 * u.s, dy = (ly - 266) * .17 * u.s;
    return [u.x + dx * Math.cos(g) - dy * Math.sin(g), u.y - u.alt + dx * Math.sin(g) + dy * Math.cos(g)];
  }
  const no = () => [50 + arco.x, 42 + arco.y];

  function passo(dt, t) {
    // vento com inércia e turbulência
    const q = 1 - Math.exp(-6 * dt);
    ar.x += (ar.ax - ar.x) * q; ar.y += (ar.ay - ar.y) * q;
    const rx = Math.sin(t * 5.3) * 28 + Math.sin(t * 11.7) * 14, ry = Math.sin(t * 7.1) * 18;
    // laço: mola amortecida empurrada pelo vento
    const mola = (p, v, alvo, rigidez, amort) => { arco[v] += ((alvo - arco[p]) * rigidez - arco[v] * amort) * dt; arco[p] += arco[v] * dt; };
    mola("x", "vx", (ar.x + rx) * .025 - puxao * 5, 45, 5);
    mola("y", "vy", -ar.sobe * 9 + (ar.y + ry) * .022 + puxao * 3, 45, 5);
    mola("a", "va", (ar.x + rx) * .05 - puxao * 8, 60, 6);
    // fita: integração de Verlet com gravidade, arrasto e comprimento fixo
    const [nx, ny] = no(), fim = fita[fita.length - 1];
    let mao = null;
    if (preso) { mao = pata(); comprimento = Math.max(comprimento, Math.hypot(mao[0] - nx, mao[1] - ny) * 1.01); }
    fita.forEach((p, i) => {
      if (i === 0 && !solto) { p.x = p.ox = nx; p.y = p.oy = ny; return; }
      const vx = (p.x - p.ox) * .975, vy = (p.y - p.oy) * .975, leve = .5 + .5 * i / fita.length;
      p.ox = p.x; p.oy = p.y;
      p.x += vx + (ar.x + rx) * leve * dt * dt;
      p.y += vy + (G * .8 + (ar.y + ry) * leve) * dt * dt;
      if (p.y > CHAO) { p.y = CHAO; p.ox += (p.x - p.ox) * .5; }
    });
    if (iman && !preso) { const [mx, my] = pata(); fim.x += (mx - fim.x) * iman; fim.y += (my - fim.y) * iman; }
    const seg = comprimento / (fita.length - 1);
    for (let it = 0; it < 14; it++) {
      for (let i = 1; i < fita.length; i++) {
        const a = fita[i - 1], b = fita[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, c = (d - seg) / d;
        const wa = i === 1 && !solto ? 0 : .5, wb = i === fita.length - 1 && mao ? 0 : 1 - wa;
        a.x += dx * c * wa; a.y += dy * c * wa; b.x -= dx * c * wb; b.y -= dy * c * wb;
      }
      if (mao) { fim.x = mao[0]; fim.y = mao[1]; }
    }
    // tampa: voo balístico, giro, quique e atrito no chão
    if (voo) {
      voo.vy += G * dt; voo.x += voo.vx * dt; voo.y += voo.vy * dt; voo.a += voo.va * dt; voo.vx *= 1 - .25 * dt;
      const piso = 63;                                       // deslocamento até encostar no chão
      if (voo.y > piso && voo.vy > 0) {
        voo.y = piso; voo.vy *= -.28; voo.vx *= .55; voo.va *= .35;
        if (Math.abs(voo.vy) < 14) voo.vy = 0;
      }
      if (voo.y >= piso - 2) { const plano = Math.round(voo.a / 180) * 180; voo.va += ((plano - voo.a) * 90 - voo.va * 11) * dt; }
      const k = palco.clientWidth / 100;
      tampa.style.transform = `translate(${voo.x * k}px,${voo.y * k}px) rotate(${voo.a}deg)`;
    }
    // olhar acompanha a ponta da fita
    if (olhar) {
      const s = 1 - Math.exp(-8 * dt), lim = (v, m) => Math.max(-m, Math.min(m, v));
      u.olho += (lim((fim.x - u.x) * .35, 6) - u.olho) * s;
      u.cab += (lim((fim.x - u.x - 10) * .5, 12) - u.cab) * s;
      u.cima += (lim((u.y - 30 - fim.y) * .012, .35) - u.cima) * s;
    }
  }
  // fita de cetim: faixa com largura, torção e brilho, calculada sobre os pontos da física
  function cetim(pontos, largura) {
    const lado1 = [], lado2 = [], meio = [];
    pontos.forEach((p, i) => {
      const a = pontos[Math.max(0, i - 1)], b = pontos[Math.min(pontos.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const w = largura / 2 * (.55 + .45 * Math.abs(Math.cos(i * .34 + arco.x * .12)));
      const nx = -dy / d * w, ny = dx / d * w;
      lado1.push(`${p.x + nx} ${p.y + ny}`); lado2.push(`${p.x - nx} ${p.y - ny}`); meio.push(`${p.x + nx * .35} ${p.y + ny * .35}`);
    });
    const f = pontos[pontos.length - 1], g = pontos[pontos.length - 2];
    const corte = `${f.x - (f.x - g.x) * .7} ${f.y - (f.y - g.y) * .7}`;       // ponta em V
    return `<path d="M${lado1.join("L")}L${corte}L${lado2.reverse().join("L")}Z" fill="#c9251f" stroke="#740c0a" stroke-width=".35" stroke-linejoin="round"/>
      <path d="M${meio.join("L")}" fill="none" stroke="#ff8d7d" stroke-width="${largura * .16}" stroke-linecap="round" opacity=".8"/>`;
  }
  const DEFS = `<defs>
    <linearGradient id="cA" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#ff6a59"/><stop offset=".22" stop-color="#e5342b"/><stop offset=".45" stop-color="#a81511"/><stop offset=".68" stop-color="#e0332a"/><stop offset="1" stop-color="#7c0b09"/></linearGradient>
    <linearGradient id="cB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a0f0c"/><stop offset=".35" stop-color="#e93c32"/><stop offset=".55" stop-color="#ff8172"/><stop offset=".75" stop-color="#cf2821"/><stop offset="1" stop-color="#7c0b09"/></linearGradient>
    <radialGradient id="cD" cx=".7" cy=".6" r=".7"><stop offset="0" stop-color="#3d0303"/><stop offset="1" stop-color="#8d100d"/></radialGradient>
    <filter id="macio" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>`;
  function desenharLaco() {
    const k = palco.clientWidth / 100, s = Math.max(0, nos);
    laco.style.transform = `translate(${arco.x * k}px,${arco.y * k}px) rotate(${arco.a}deg)`;
    const o = Math.max(-6, Math.min(6, arco.vy * .25 + arco.va * .05));
    // uma alça (a direita é o espelho da esquerda)
    const alca = v => `
      <path d="M97 66C78 40 44 ${6 + v} 20 ${14 + v}C3 ${21 + v} 4 ${60 + v} 17 ${75 + v}C34 ${91 + v} 72 84 98 76Z" fill="url(#cA)" stroke="#6d0907" stroke-width="1"/>
      <path d="M93 67C72 52 47 ${31 + v} 27 ${33 + v}C17 ${37 + v} 17 ${54 + v} 27 ${60 + v}C45 ${69 + v} 70 68 93 72Z" fill="url(#cD)"/>
      <path d="M27 ${60 + v}C45 ${69 + v} 70 68 93 72L97 76C72 ${82 + v / 2} 40 ${86 + v} 17 ${75 + v}Z" fill="url(#cB)" opacity=".75"/>
      <path d="M92 58C70 34 45 ${13 + v} 24 ${20 + v}" fill="none" stroke="#ffd0c6" stroke-width="4.5" stroke-linecap="round" opacity=".75" filter="url(#macio)"/>
      <path d="M13 ${34 + v}C10 ${50 + v} 15 ${66 + v} 26 ${74 + v}" fill="none" stroke="#ff9a8c" stroke-width="3" stroke-linecap="round" opacity=".7" filter="url(#macio)"/>
      <path d="M95 70C80 62 68 55 56 52M95 74C79 76 66 77 52 79M94 66C86 56 80 49 72 42" fill="none" stroke="#6d0907" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>`;
    const q = Math.max(-7, Math.min(7, arco.vx * .35));
    const cauda = `<path d="M94 76C${84 - q} 90 ${72 - q} 100 ${58 - q * 2} 108L${72 - q * 2} 107L${74 - q * 2} 119C${88 - q} 106 100 94 108 80Z" fill="url(#cA)" stroke="#6d0907" stroke-width="1"/>
      <path d="M106 76C${116 - q} 90 ${128 - q} 100 ${144 - q * 2} 106L${130 - q * 2} 107L${129 - q * 2} 119C${114 - q} 106 100 94 92 80Z" fill="url(#cA)" stroke="#6d0907" stroke-width="1"/>
      <path d="M96 82Q${84 - q} 98 ${70 - q * 2} 108M104 82Q${116 - q} 98 ${132 - q * 2} 108" fill="none" stroke="#ff9a8c" stroke-width="2.5" opacity=".65" filter="url(#macio)"/>`;
    laco.innerHTML = s > .03 ? DEFS + cauda +
      `<g transform="translate(100 72) scale(${s}) translate(-100 -72)">${alca(o)}<g transform="matrix(-1 0 0 1 200 0)">${alca(-o)}</g></g>
       <path d="M87 58Q100 52 113 58Q119 71 112 85Q100 91 88 85Q81 71 87 58Z" fill="url(#cB)" stroke="#6d0907" stroke-width="1.2"/>
       <path d="M92 58Q97 71 93 87M108 58Q103 71 107 87" fill="none" stroke="#6d0907" stroke-width="1.6" opacity=".6"/>
       <path d="M96 61Q103 60 107 63" fill="none" stroke="#ffd0c6" stroke-width="3" stroke-linecap="round" filter="url(#macio)"/>` : "";
    let desenho = cetim(fita, 4.2);
    if (s > .03) {
      const [nx, ny] = no(), fx = 50 + (voo ? 20 : 0);
      const presa = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return { x: (1 - t) * (1 - t) * nx + 2 * t * (1 - t) * (50 + arco.x * .3) + t * t * fx, y: (1 - t) * (1 - t) * ny + 2 * t * (1 - t) * ((ny + 50) / 2 + 2) + t * t * 50 }; });
      desenho = cetim(presa, 5) + desenho;
    }
    cordas.innerHTML = desenho;
  }
  // relógio único da física, com passo fixo
  let ultimo = 0, sobra = 0, tempo = 0;
  (function ciclo(agora) {
    requestAnimationFrame(ciclo);
    const dt = Math.min(.1, ultimo ? (agora - ultimo) / 1000 : 0); ultimo = agora || 0;
    if (reduzido || !u || $("#abertura").hidden || !palco.clientWidth) return;
    for (sobra += dt; sobra >= 1 / 90; sobra -= 1 / 90) passo(1 / 90, tempo += 1 / 90);
    pintar(); desenharLaco();
  })();

  /* ---------- movimentos do Bento ---------- */
  const suave = t => t * t * t * (t * (t * 6 - 15) + 10);   // aceleração e frenagem contínuas
  function espera(ms, id) { return new Promise((ok, no) => setTimeout(() => id === vez ? ok() : no("fim"), ms)); }
  function mover(alvo, ms, id, extra, curva = suave) {
    const de = { ...u };
    return new Promise((ok, no) => {
      let t0;
      requestAnimationFrame(function f(t) {
        if (id !== vez) return no("fim");
        t0 ??= t; const p = Math.min(1, (t - t0) / ms), e = curva(p);
        for (const k in alvo) u[k] = de[k] + (alvo[k] - de[k]) * e;
        extra && extra(e, p); pintar();
        p < 1 ? requestAnimationFrame(f) : ok();
      });
    });
  }
  // caminhada: a passada depende da distância percorrida, para os pés não deslizarem
  function andar(x, ms, id, extra = {}) {
    const x0 = u.x, y0 = u.y, passos = Math.max(2, Math.round(Math.hypot(x - x0, (extra.y ?? y0) - y0) / 8));
    const b = u.bE;
    return mover({ x, ...extra }, ms, id, (e, p) => {
      const forca = Math.min(1, p * 6, (1 - p) * 6), f = Math.sin(e * passos * Math.PI);
      u.pE = f * 30 * forca; u.pD = -u.pE; u.bE = b + f * 16 * forca;
      u.giro = f * 2 * forca; u.alt = Math.cos(e * passos * Math.PI) ** 2 * 1.1 * forca;
    }, p => p < .5 ? p * p * (3 - 2 * p) : p * p * (3 - 2 * p));
  }
  // pulo: agacha, sai do chão em parábola e amortece a queda
  async function pular(altura, id, { x = u.x, ar: noAr = {}, topo } = {}) {
    await mover({ agacha: 10, bD: -25, bE: 40 }, 220, id);
    pulo();
    const subida = Math.sqrt(2 * altura / G), total = subida * 2 * 1000, de = { ...u };
    let chegou = false;
    await mover({}, total, id, (e, p) => {
      const a = Math.min(1, p / .42), s = suave(a);
      u.alt = altura * 4 * p * (1 - p);
      u.x = de.x + (x - de.x) * p;
      u.agacha = de.agacha * Math.max(0, 1 - p * 6);
      for (const k in noAr) u[k] = de[k] + (noAr[k] - de[k]) * s;
      u.pE = 14 * Math.sin(Math.PI * p); u.pD = -10 * Math.sin(Math.PI * p);
      if (topo && !chegou && p >= .38) { iman = Math.min(1, (p - .38) / .12); if (p >= .5) { chegou = true; topo(); } }
    }, p => p);
    u.alt = 0; u.pE = u.pD = 0;
    tom(90, .16, .16, "sine", 0, 55);
    await mover({ agacha: 8 }, 90, id);
    await mover({ agacha: 0 }, 260, id);
  }
  const rajada = (x, y) => { ar.ax = x; ar.ay = y; };

  async function abrir() {
    if (rodando) return;
    rodando = true; const id = ++vez;
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume && audio.resume();
    if (!musicaRecusada) tocarMusica();
    if (reduzido) return revelar();
    document.body.classList.add("rodando");
    palco.classList.add("usado"); $("#tocar").hidden = true; $("#pular").hidden = false;
    try {
      // 1. algo se mexe dentro da caixa: impulsos que crescem e se dissipam
      const quadros = Array.from({ length: 41 }, (_, i) => {
        const p = i / 40, forca = Math.sin(Math.PI * p) ** 2 * (.4 + p);
        return { transform: `rotate(${Math.sin(p * 46) * forca * 1.1}deg)` };
      });
      $("#caixa").animate(quadros, { duration: 1300 }); tampa.animate(quadros, { duration: 1300 });
      for (let i = 0; i < 4; i++) tom(95 + i * 14, .14, .12, "triangle", .2 + i * .22);
      await espera(1400, id);
      // 2. a portinha abre
      palco.classList.add("porta-visivel"); notas([659, 988], .12); await espera(550, id);
      palco.classList.add("porta-aberta"); tom(330, .5, .08, "triangle", 0, 440); await espera(450, id);
      // 3. o ursinho sai
      bento.style.opacity = 1; u.y = 112; u.s = .55; pintar();
      await mover({ y: 114, s: .72 }, 700, id);
      // 4. olha para os lados e acena
      await mover({ olho: -5, cab: -8, vira: -.35 }, 500, id); await espera(250, id);
      await mover({ olho: 5, cab: 8, vira: .35 }, 700, id); await espera(250, id);
      await mover({ olho: 0, cab: 0, vira: 0, bD: -145 }, 500, id);
      for (const a of [-128, -152, -130]) await mover({ bD: a }, 190, id);
      await mover({ bD: -18, vira: -.9 }, 350, id);
      await andar(22, 1600, id, { y: CHAO, s: 1 });
      // 5. o vento aumenta e levanta o laço
      await mover({ vira: .4 }, 350, id);
      olhar = true; vento(2.4); rajada(-170, -40); ar.sobe = 1;
      await espera(900, id);
      // 1ª tentativa: uma rajada leva a fita para cima
      vento(1); setTimeout(() => id === vez && rajada(120, -330), 230);
      await pular(10, id, { ar: { bD: -152, bE: 55 } });
      ops(); await mover({ bD: -30, bE: 18 }, 300, id); rajada(-150, -30); await espera(600, id);
      // 2ª tentativa: chega perto, a fita escapa e ele se desequilibra
      await andar(27, 650, id);
      vento(1); setTimeout(() => id === vez && rajada(190, -260), 260);
      await pular(13, id, { x: 30, ar: { bD: -160, bE: 85, giro: 6 } });
      olhar = false; ops();
      await mover({ giro: 13, bE: 95, bD: -75, pE: -18 }, 260, id);
      await mover({ giro: -7, bE: -15, bD: -35, pE: 0 }, 300, id);
      await mover({ giro: 0, bE: 18, bD: -18 }, 300, id);
      // 3ª tentativa: o vento acalma e ele alcança
      olhar = true; rajada(-135, -25); await andar(23, 750, id); await espera(400, id);
      await pular(11, id, { ar: { bD: -150, bE: 60 }, topo: () => { preso = true; iman = 0; olhar = false; notas([784, 988, 1175, 1568], .09, .13); } });
      // puxa a fita, firmando o peso do corpo
      rajada(-60, 0); ar.sobe = .3;
      await mover({ bD: -100, bE: -55, vira: .5, cab: 6, olho: 5, cima: .15 }, 500, id);
      for (let i = 1; i <= 3; i++) {
        tom(220 + i * 80, .4, .1, "triangle", 0, 330 + i * 130);
        await mover({ x: 23 - i * 1.6, giro: -6 - i * 4, agacha: 3 + i * 1.5 }, 430, id, e => puxao = .3 + .2 * (i - 1) + .2 * e);
        if (i < 3) await mover({ x: 23 - i * .9, giro: -3, agacha: 1 }, 300, id, e => puxao = (.3 + .2 * i) * (1 - e * .5));
      }
      // 6. o laço se desfaz e a fita cai; o urso recupera o equilíbrio
      tom(1200, .35, .12, "triangle", 0, 300); vento(1.2);
      await mover({ giro: -18, x: 16, bD: -60, agacha: 0 }, 380, id, e => { nos = 1 - e; puxao = 1; });
      solto = true; preso = false; laco.style.opacity = 0;
      await mover({ giro: 0, x: 18, bD: -18, bE: 18, cima: 0, pE: 0 }, 650, id);
      // 7. a tampa é lançada, gira no ar e cai
      interior.animate([{ opacity: 0 }, { opacity: .9 }], { duration: 700, fill: "forwards", easing: "ease-out" });
      voo = { x: 0, y: 0, a: 0, vx: 30, vy: -185, va: 150 };
      // o convite está guardado dentro da caixa
      const carta = $("#carta");
      // 8. confetes e balões
      const r = $("#caixa").getBoundingClientRect();
      explodir(170, r.left + r.width / 2, r.top); fanfarra(); navigator.vibrate && navigator.vibrate([40, 60, 90]);
      await mover({ vira: .35, cima: .3, cab: 6 }, 450, id);
      setTimeout(() => id === vez && tom(80, .25, .18, "sine", 0, 45), 650);   // a tampa bate no chão
      await espera(600, id);
      await mover({ vira: 0, cima: 0, cab: -6, olho: 0 }, 400, id);
      // comemora
      await pular(9, id, { ar: { bD: -152, bE: 152 } });
      // 9. o convite sobe de dentro da caixa
      const cartao = $("#cartinha");
      cartao.animate([
        { transform: "translateY(0) scale(.85)", opacity: 0 },
        { opacity: 1, offset: .15 },
        { transform: "translateY(-106%) scale(1.03)", offset: .8 },
        { transform: "translateY(-100%) scale(1)", opacity: 1 }
      ], { duration: 1500, fill: "forwards", easing: "cubic-bezier(.3,.7,.3,1)" });
      notas([523, 659, 784, 1047], .16, .09);
      mover({ vira: .45, cab: 8, olho: 5, cima: .2, bD: -110, bE: 18 }, 700, id).catch(() => {});
      await espera(2300, id);
      // 10. a tela salta para dentro da caixa
      await mergulhar(cartao, id);
      // 11. convite completo
      revelar(true);
    } catch (e) { if (e !== "fim") { console.error(e); revelar(); } }
  }

  async function mergulhar(alvo, id) {
    const camera = $("#camera"), c = camera.getBoundingClientRect(), a = alvo.getBoundingClientRect();
    const cx = a.left + a.width / 2, cy = a.top + a.height / 2;
    camera.style.transformOrigin = `${cx - c.left}px ${cy - c.top}px`;
    const dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy, escala = Math.max(innerWidth / a.width, innerHeight / a.height) * 1.15;
    vento(1.8);
    camera.animate([
      { transform: "translate(0,0) scale(1)" },
      { transform: `translate(0,${innerHeight * .025}px) scale(.94)`, offset: .22 },      // toma impulso
      { transform: `translate(${dx * .5}px,${dy * .5 - innerHeight * .12}px) scale(1.7)`, offset: .58 },  // salta
      { transform: `translate(${dx}px,${dy}px) scale(${escala})` }                        // cai para dentro
    ], { duration: 1700, fill: "forwards", easing: "cubic-bezier(.45,0,.75,.6)" });
    await espera(1150, id);
    const tunel = $("#mergulho"); tunel.hidden = false;
    tunel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550, fill: "forwards" });
    $$("#mergulho i").forEach((q, i) => q.animate(
      [{ transform: "scale(0) rotate(0deg)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "scale(2.6) rotate(8deg)", opacity: 1 }],
      { duration: 1100, delay: i * 190, fill: "both", easing: "cubic-bezier(.5,0,1,.6)" }));
    notas([784, 988, 1175, 1568, 1976], .11, .08);
    await espera(1100, id);
  }

  function limparMergulho() {
    const tunel = $("#mergulho");
    [tunel, ...$$("#mergulho i"), $("#cartinha")].forEach(e => e.getAnimations().forEach(a => a.cancel()));
    tunel.hidden = true; document.body.classList.remove("saindo");
  }

  function revelar(daCaixa) {
    vez++; rodando = false;
    const tunel = $("#mergulho"), atual = vez;
    if (daCaixa === true) {
      document.body.classList.add("saindo");
      const sumir = tunel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 150, fill: "forwards" });
      sumir.onfinish = () => { if (atual === vez) tunel.hidden = true; };
    } else limparMergulho();
    document.body.classList.remove("abrindo", "rodando");
    $("#abertura").hidden = true; $("#pular").hidden = true; $("#convite").hidden = false;
    scrollTo(0, 0); explodir(28, 0, innerHeight * .92); explodir(28, innerWidth, innerHeight * .92);
    $("#convite h2").focus({ preventScroll: true });
  }

  function reiniciar() {
    vez++; rodando = false; pecas = []; zerar();
    $("#abertura").hidden = false; $("#convite").hidden = true; $("#tocar").hidden = false;
    document.body.classList.add("abrindo"); palco.className = "";
    $$("#camera,#tampa,#interior,#caixa,#carta").forEach(e => e.getAnimations().forEach(a => a.cancel()));
    $("#carta").classList.remove("fora"); $("#carta").style.visibility = "";
    limparMergulho(); $("#camera").style.transformOrigin = "";
    laco.style.opacity = 1; bento.style.opacity = 0;
    pintar(); scrollTo(0, 0);
  }
  $("#tocar").onclick = abrir;
  $("#pular").onclick = () => revelar();
  $("#btnRever").onclick = reiniciar;
  addEventListener("resize", pintar);
  zerar(); document.body.classList.add("abrindo"); pintar(); desenharLaco();

  /* ---------- janelas (confirmação e fotos) ---------- */
  let focoAnterior;
  function abrirModal(m) {
    focoAnterior = document.activeElement; m.hidden = false; document.body.classList.add("travado");
    $("#convite").inert = true; $("#controles").inert = true;
  }
  function fecharModais() {
    const havia = $$(".modal").some(m => !m.hidden);
    $$(".modal").forEach(m => m.hidden = true); document.body.classList.remove("travado");
    $("#convite").inert = false; $("#controles").inert = false;
    if (havia && focoAnterior) focoAnterior.focus({ preventScroll: true });
  }
  $$(".fechar").forEach(b => b.onclick = fecharModais);
  $$(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) fecharModais(); }));

  /* ---------- confirmação pelo WhatsApp ---------- */
  $$(".confirmar").forEach(b => b.onclick = () => {
    $("#erro").textContent = ""; $("#linkZap").hidden = true; $("#imgRsvp").src = C.imagens.confirmacao;
    abrirModal($("#modalRsvp")); $("#convidado").focus();
  });
  $("#form").onsubmit = e => {
    e.preventDefault();
    const nome = $("#convidado").value.trim().replace(/\s+/g, " "), erro = $("#erro");
    $("#linkZap").hidden = true;
    if (nome.split(" ").filter(p => p.length > 1).length < 2) {
      erro.textContent = "Por favor, escreva seu nome e sobrenome."; $("#convidado").focus(); return;
    }
    const qtd = Math.min(20, Math.max(0, parseInt($("#acomp").value, 10) || 0));
    $("#acomp").value = qtd;
    const numero = String(C.whatsapp).replace(/\D/g, "");
    if (numero.length < 10) { erro.textContent = "O WhatsApp do anfitrião ainda não foi configurado."; return; }
    erro.textContent = "";
    const msg = `Olá! Estou confirmando minha presença no aniversário de ${C.nome}.\n\nNome completo: ${nome}\nQuantidade de acompanhantes: ${qtd}\n\nObrigado pelo convite!`;
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
    const link = $("#linkZap"); link.href = url; link.hidden = false;
    $("#imgRsvp").src = C.imagens.enviado;
    window.open(url, "_blank", "noopener");
  };

  /* ---------- galeria ---------- */
  let atual = 0;
  const mostrar = i => {
    atual = (i + C.fotos.length) % C.fotos.length; const f = C.fotos[atual];
    const fig = $("figure"); fig.style.animation = "none"; fig.offsetWidth; fig.style.animation = "";
    $("#fotoGrande").src = f.arquivo; $("#fotoGrande").alt = f.legenda; $("#legenda").textContent = f.legenda;
  };
  C.fotos.forEach((f, i) => {
    const b = document.createElement("button"), img = new Image();
    b.type = "button"; b.setAttribute("aria-label", "Ampliar " + f.legenda);
    img.loading = "lazy"; img.alt = f.legenda; img.src = f.arquivo; b.append(img);
    const nomeFoto = document.createElement("span"); nomeFoto.textContent = f.legenda; b.append(nomeFoto);
    b.onclick = () => { mostrar(i); abrirModal($("#modalFoto")); $("#modalFoto .fechar").focus(); };
    $("#galeria").append(b);
  });
  $(".ant").onclick = () => mostrar(atual - 1);
  $(".prox").onclick = () => mostrar(atual + 1);
  let toqueX;
  $("#modalFoto").addEventListener("touchstart", e => toqueX = e.touches[0].clientX, { passive: true });
  $("#modalFoto").addEventListener("touchend", e => { const d = e.changedTouches[0].clientX - toqueX; if (Math.abs(d) > 50) mostrar(atual + (d < 0 ? 1 : -1)); });
  addEventListener("keydown", e => {
    if (e.key === "Escape") fecharModais();
    if (!$("#modalFoto").hidden && e.key === "ArrowLeft") mostrar(atual - 1);
    if (!$("#modalFoto").hidden && e.key === "ArrowRight") mostrar(atual + 1);
  });

  /* ---------- decorações: abelhas, borboletas, partículas, entradas ---------- */
  if (!reduzido) {
    const abelha = '<svg width="30" height="24" viewBox="0 0 30 24"><ellipse cx="11" cy="6" rx="5" ry="6" fill="#fffc"/><ellipse cx="18" cy="6" rx="5" ry="6" fill="#fffc"/><ellipse cx="15" cy="15" rx="10" ry="7" fill="#ffcd2e"/><path d="M12 8.5v13M18 8.5v13" stroke="#3b2510" stroke-width="3"/><circle cx="23" cy="13" r="1.5" fill="#3b2510"/></svg>';
    const borboleta = c => `<svg width="34" height="28" viewBox="0 0 34 28" fill="${c}"><ellipse cx="9" cy="9" rx="9" ry="8"/><ellipse cx="25" cy="9" rx="9" ry="8"/><ellipse cx="11" cy="20" rx="6" ry="6"/><ellipse cx="23" cy="20" rx="6" ry="6"/><rect x="15.5" y="4" width="3" height="21" rx="1.5" fill="#4a2d15"/></svg>`;
    const m = $("#magia");
    [abelha, borboleta("#e8604f"), abelha, borboleta("#8f7be0"), borboleta("#ffb52e")].forEach((svg, i) => {
      const e = document.createElement("div"); e.className = "voa"; e.innerHTML = svg;
      e.style.cssText = `--t:${16 + i * 4}s;--d:${-i * 5}s;--y:${12 + i * 17}vh`; m.append(e);
    });
    for (let i = 0; i < 22; i++) {
      const e = document.createElement("i"); e.className = "po";
      e.style.cssText = `left:${Math.random() * 100}%;--t:${9 + Math.random() * 10}s;--d:${-Math.random() * 18}s`; m.append(e);
    }
    addEventListener("pointermove", e => $("#fundo").style.transform = `translate(${(.5 - e.clientX / innerWidth) * 16}px,${(.5 - e.clientY / innerHeight) * 12}px)`, { passive: true });
    addEventListener("scroll", () => $("#fundo").style.transform = `translateY(${-Math.min(20, scrollY / 40)}px)`, { passive: true });
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("visivel"); obs.unobserve(x.target); } }), { threshold: .1 });
      $$(".faixa,.texto,dl div").forEach(e => { if (!e.closest("#galeria")) { e.classList.add("revelar"); obs.observe(e); } });
    }
  }
})();
