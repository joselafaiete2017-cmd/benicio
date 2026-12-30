import * as T from "three";
/* Bento 3D: ursinho original. Unidades = grade 200 x 270 (pés perto de y=4). */
(function () {
  const caixa = document.getElementById("bento"), cv = document.createElement("canvas");
  let r;
  try { r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { caixa.textContent = "🧸"; caixa.style.fontSize = "80px"; window.Bento = { pose() {}, pata: () => [142, 200] }; return; }
  // área desenhada maior que o elemento, para os braços não serem cortados
  const X = 140, BAIXO = -12, ALTO = 310;
  cv.style.cssText = `position:absolute;left:${(100 - X) / 2}%;width:${X * 2 / 2}%;top:${(270 - ALTO) / 270 * 100}%;height:${(ALTO - BAIXO) / 270 * 100}%`;
  caixa.setAttribute("role", "img"); caixa.setAttribute("aria-label", "Ursinho Bento"); caixa.style.height = "auto"; caixa.style.aspectRatio = "200/270"; caixa.append(cv);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
  const cena = new T.Scene(), cam = new T.OrthographicCamera(-X, X, ALTO, BAIXO, 1, 2000); cam.position.z = 800;
  cena.add(new T.HemisphereLight(0xffffff, 0xb0a080, 1.9));
  const sol = new T.DirectionalLight(0xfff0d8, 1.6); sol.position.set(-200, 420, 380); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -200, right: 200, top: 320, bottom: -100, far: 1200 }); sol.shadow.bias = -.001; sol.shadow.normalBias = 2; sol.shadow.radius = 5; cena.add(sol);
  const contra = new T.DirectionalLight(0xffdf9a, 1.3); contra.position.set(260, 200, -260); cena.add(contra);

  const std = (cor, rug = .9, extra) => new T.MeshStandardMaterial({ color: cor, roughness: rug, ...extra });
  const pelo = std(0xffd63a), creme = std(0xfff5d6), escuro = std(0x35190a, .35), cinza = std(0x9aa3b2), grafite = std(0x747d8d), verde = std(0xe2453c, .6), ouro = std(0xffc933, .35, { metalness: .3 }), rosa = std(0xff8f86), branco = std(0xffffff, .7);
  // trama do tecido
  const t = document.createElement("canvas"); t.width = t.height = 128; const g = t.getContext("2d");
  for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const v = ((x + y) % 4 ? 90 : 170) + Math.random() * 50; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
  cinza.bumpMap = new T.CanvasTexture(t); cinza.bumpMap.wrapS = cinza.bumpMap.wrapT = T.RepeatWrapping; cinza.bumpMap.repeat.set(4, 3); cinza.bumpScale = 3;

  // pelúcia: camadas finas de fios sobre a malha
  function camadas(cor, i, n) {
    const m = std(new T.Color(cor).multiplyScalar(.86 + .24 * i / n), 1);
    m.onBeforeCompile = s => {
      s.uniforms.h = { value: i / n };
      s.vertexShader = "uniform float h;varying vec3 vp;\n" + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed=position+normal*h*2.6;transformed.y-=h*h*1.1;vp=position;");
      s.fragmentShader = "uniform float h;varying vec3 vp;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nvec3 c=floor(vp*1.15);float q=fract(sin(dot(c,vec3(12.99,78.23,37.72)))*43758.55);if(q<h*.95+.05)discard;");
    };
    m.customProgramCacheKey = () => "pelo";
    return m;
  }
  const bases = new Map();
  function peca(pai, mat, raio, escala, pos, peludo) {
    const geo = new T.SphereGeometry(raio, 32, 22); geo.scale(...escala);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat); m.position.set(...pos); m.castShadow = m.receiveShadow = true; pai.add(m);
    if (peludo) {
      const cor = mat.color.getHex();
      if (!bases.has(cor)) bases.set(cor, Array.from({ length: 8 }, (_, i) => camadas(cor, i + 1, 8)));
      for (const c of bases.get(cor)) { const f = new T.Mesh(geo, c); f.receiveShadow = true; m.add(f); }
    }
    return m;
  }
  const grupo = (pai, x, y, z = 0) => { const o = new T.Group(); o.position.set(x, y, z); pai.add(o); return o; };

  const raiz = grupo(cena, 0, 0), corpo = grupo(raiz, 0, 0);
  // pernas
  const pernas = [-1, 1].map(l => {
    const p = grupo(corpo, l * 24, 66);
    peca(p, pelo, 24, [1, 1.3, 1], [0, -26, 0], true);
    peca(p, pelo, 21, [1.1, .75, 1.35], [0, -48, 8], true);
    peca(p, creme, 13, [1, .7, .35], [0, -49, 36]);
    return p;
  });
  // calças do macacão acompanham as pernas
  pernas.forEach(p => peca(p, cinza, 28, [1, .9, 1.04], [0, -20, 0]));
  // rabinho
  // tronco e macacão
  const tronco = grupo(corpo, 0, 0);
  peca(tronco, pelo, 52, [1.02, 1.08, .92], [0, 92, 0], true);
  peca(tronco, pelo, 13, [1, 1, 1], [0, 70, -52], true);
  const roupa = m => { m.scale.set(1.02, 1.08, .92); m.position.y = 92; m.castShadow = m.receiveShadow = true; tronco.add(m); return m; };
  roupa(new T.Mesh(new T.SphereGeometry(55.6, 64, 40, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), cinza));
  roupa(new T.Mesh(new T.SphereGeometry(57, 40, 24, Math.PI * .34, Math.PI * .32, Math.PI * .33, Math.PI * .23), cinza));
  const bolso = peca(tronco, grafite, 15, [1.15, .85, .25], [0, 74, 50]);
  peca(bolso, ouro, 3.5, [1, 1, .6], [0, 8, 4]);
  for (const l of [-1, 1]) {
    const curva = new T.CatmullRomCurve3([new T.Vector3(l * 24, 119, 49), new T.Vector3(l * 33, 137, 37), new T.Vector3(l * 36, 143, 6)]);
    const alca = new T.Mesh(new T.TubeGeometry(curva, 20, 5, 10), cinza); alca.castShadow = true; tronco.add(alca);
    peca(tronco, ouro, 6, [1, 1, .6], [l * 23, 118, 52]);
  }
  // cabeça
  const cabeca = grupo(tronco, 0, 134), rosto = grupo(cabeca, 0, 52);
  peca(rosto, pelo, 58, [1.12, .97, .94], [0, 0, 0], true);
  for (const l of [-1, 1]) {
    peca(rosto, pelo, 23, [1, 1, .6], [l * 49, 43, -4], true);
    peca(rosto, rosa, 12, [1, 1, .4], [l * 49, 42, 12]);
    peca(rosto, std(0xff7f78, .9, { transparent: true, opacity: .8 }), 10, [1.25, .75, .25], [l * 40, -18, 46]);
  }
  const focinho = grupo(rosto, 0, -22, 46);
  peca(focinho, creme, 22, [1.2, .85, .8], [0, 0, 0]);
  peca(focinho, escuro, 7.5, [1.25, .85, .8], [0, 8, 17]);
  const boca = new T.Mesh(new T.TorusGeometry(7.5, 1.7, 10, 24, Math.PI * .8), std(0x6b2414, .6));
  boca.position.set(0, -2, 18.5); boca.rotation.z = Math.PI * 1.1; focinho.add(boca);
  const lingua = peca(focinho, rosa, 3.6, [1.2, .8, .4], [0, -10, 18]);
  const brilho = new T.MeshBasicMaterial({ color: 0xffffff });
  const olhos = [-1, 1].map(l => {
    const o = grupo(rosto, l * 25, -1, 53), iris = grupo(o, 0, 0, 0);
    peca(iris, std(0x2a1206, .15), 11.5, [.95, 1.12, .55], [0, 0, 0]);
    peca(iris, brilho, 3.8, [1, 1, .5], [3.5, 5, 6]);
    peca(iris, brilho, 1.8, [1, 1, .5], [-3.5, -5, 6]);
    const sob = new T.Mesh(new T.TorusGeometry(9, 1.6, 8, 20, Math.PI * .5), std(0x8a520f)); sob.position.set(0, 13, 1); sob.rotation.z = Math.PI * .25; rosto.add(sob); sob.position.set(l * 25, 12, 55);
    return { o, iris };
  });
  // chapéu de aniversário
  const chapeu = grupo(rosto, 3, 52, 8); chapeu.rotation.z = -.14;
  const cone = new T.Mesh(new T.ConeGeometry(23, 52, 48), verde); cone.position.y = 24; cone.castShadow = true; chapeu.add(cone);
  for (const [y, raio] of [[13, 17.7], [30, 10.2]]) {
    const faixa = new T.Mesh(new T.TorusGeometry(raio, 2.6, 10, 48), branco); faixa.rotation.x = Math.PI / 2; faixa.position.y = y; chapeu.add(faixa);
  }
  const aba = new T.Mesh(new T.TorusGeometry(23, 3.5, 10, 48), ouro); aba.rotation.x = Math.PI / 2; aba.position.y = -1; chapeu.add(aba);
  peca(chapeu, ouro, 9, [1, 1, 1], [0, 52, 0], true);
  // braços
  const bracos = [-1, 1].map(l => {
    const b = grupo(tronco, l * 42, 130, 8);
    peca(b, pelo, 17, [1, 2.2, 1], [0, -29, 0], true);
    peca(b, pelo, 17.5, [1.05, 1, 1], [0, -56, 2], true);
    peca(b, creme, 8, [1, 1, .35], [0, -58, 20]);
    const pata = grupo(b, 0, -62, 8);
    return { b, pata };
  });

  let estado = null;
  const rad = d => d * Math.PI / 180;
  function desenhar(agora) {
    const u = estado; if (!u) return;
    const s = agora / 1000, pisca = (s % 3.6) < .14 ? .12 : 1;
    corpo.rotation.y = u.vira || 0;
    pernas[0].rotation.x = rad(u.pE); pernas[1].rotation.x = rad(u.pD);
    pernas[0].rotation.z = 0; pernas[1].rotation.z = 0;
    bracos[0].b.rotation.z = -rad(u.bE); bracos[1].b.rotation.z = -rad(u.bD);
    tronco.position.y = -(u.agacha || 0);
    cabeca.rotation.set(Math.sin(s * 1.3) * .012 - (u.cima || 0), u.olho * .045, -rad(u.cab));
    tronco.scale.set(1, 1 + Math.sin(s * 2.4) * .007, 1);
    olhos.forEach(({ o, iris }) => { o.scale.y = pisca; iris.position.x = u.olho * .4; });
    lingua.scale.setScalar(1 + .35 * Math.max(0, (Math.abs(u.bD) - 90) / 90));
    r.render(cena, cam);
  }
  function ajustar() {
    const w = caixa.clientWidth * X / 100, h = caixa.clientWidth * 1.35 * (ALTO - BAIXO) / 270, d = Math.min(devicePixelRatio || 1, 2);
    if (w && (cv.width !== Math.floor(w * d))) { r.setPixelRatio(d); r.setSize(w, h, false); }
  }
  (function laço(t) { requestAnimationFrame(laço); if (caixa.offsetParent && caixa.style.opacity !== "0") { ajustar(); desenhar(t); } })(0);
  const v = new T.Vector3();
  window.Bento = {
    pose(u) { estado = u; },
    // posição da pata direita na grade 200 x 270
    pata() { if (estado) { tronco.position.y = -(estado.agacha || 0); corpo.rotation.y = estado.vira || 0; bracos[1].b.rotation.z = -rad(estado.bD); } raiz.updateMatrixWorld(true); bracos[1].pata.getWorldPosition(v); return [v.x + 100, 270 - v.y]; }
  };
})();
