/* Escena 3D de la trayectoria Tierra–Luna–Tierra (Three.js local). Coordenadas EME2000/ICRF en miles de km.
   Optimizado para iPhone/iOS: renderer creado solo cuando la vista está activa, render bajo demanda,
   geometrías de baja resolución en móvil y etiquetas en una sola textura tipo atlas. */
(function () {
  let intentionalLoss = false;
  const S = 1 / 1000; // km -> unidades de escena (10^3 km)
  const R_EARTH = 6371 * S, R_MOON = 1737.4 * S;
  const P = window.GLPolicy;
  const MOB = P.isMobile;
  let renderer = null, scene, camera, controls, container;
  let trajLines = [], craft, earth, moon, shieldGroup, milestoneGroup;
  let data = [], colorMode = 'dose';
  let onPick = null, milestones = [];
  let requestRender = () => {};
  let mode = 'idle';
  let camInit = false;
  const view = { name: 'space' };

  // EME2000: X hacia el equinoccio, Z hacia el polo norte celeste. Three.js usa Y arriba: (x, z, -y)
  const V = (x, y, z) => new THREE.Vector3(x * S, z * S, -y * S);

  // ---------- etiquetas: UNA textura atlas compartida + sprites HTML en modo 2D ----------
  const labelDefs = {};   // key -> {text, color, scale}
  let atlasTex = null, atlasRects = {};
  const labelSprites = {}; // key -> sprite
  function defineLabel(key, text, color, scale) { labelDefs[key] = { text, color, scale }; }
  function buildAtlas() {
    const keys = Object.keys(labelDefs);
    const H = 56, pad = 6;
    const c = document.createElement('canvas'); let ctx = c.getContext('2d');
    ctx.font = 'bold 36px system-ui, sans-serif';
    const widths = keys.map(k => Math.ceil(ctx.measureText(labelDefs[k].text).width) + 20);
    const W = Math.max(4, Math.max.apply(null, widths.concat([4])));
    c.width = W; c.height = Math.max(4, keys.length * (H + pad));
    ctx = c.getContext('2d');
    atlasRects = {};
    keys.forEach((k, i) => {
      const y = i * (H + pad);
      ctx.font = 'bold 36px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(2,6,16,.65)'; ctx.fillRect(0, y, widths[i], H);
      ctx.fillStyle = labelDefs[k].color; ctx.fillText(labelDefs[k].text, 10, y + 40);
      atlasRects[k] = { x: 0, y, w: widths[i], h: H, W: c.width, H: c.height };
    });
    if (atlasTex) atlasTex.dispose();
    atlasTex = new THREE.CanvasTexture(c); atlasTex.minFilter = THREE.LinearFilter;
    Object.keys(labelSprites).forEach(k => applyAtlas(k));
  }
  function applyAtlas(k) {
    const sp = labelSprites[k]; if (!sp || !atlasTex || !atlasRects[k]) return;
    const r = atlasRects[k];
    const t = atlasTex.clone(); t.needsUpdate = true;
    // canvas Y hacia abajo -> UV hacia arriba
    t.repeat.set(r.w / r.W, r.h / r.H);
    t.offset.set(r.x / r.W, 1 - (r.y + r.h) / r.H);
    if (sp.material.map && sp.material.map !== atlasTex) sp.material.map.dispose();
    sp.material.map = t; sp.material.needsUpdate = true;
    const sc = labelDefs[k].scale;
    sp.scale.set(sc * r.w / r.h, sc, 1);
  }
  function makeLabel(key) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }));
    labelSprites[key] = sp;
    applyAtlas(key);
    return sp;
  }
  function setLabels(map) {
    Object.entries(map).forEach(([k, v]) => { if (labelDefs[k]) labelDefs[k].text = v; });
    buildAtlas();
    requestRender();
    if (mode === '2d') draw2D();
  }

  function stars() {
    const g = new THREE.BufferGeometry(); const n = MOB ? 700 : 2500; const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 3000 + Math.random() * 2000, u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      p[i * 3] = r * s * Math.cos(th); p[i * 3 + 1] = r * u; p[i * 3 + 2] = r * s * Math.sin(th);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fb3d9, size: 2.2, sizeAttenuation: false }));
  }

  const STOPS = [[0, [37, 99, 235]], [0.35, [34, 211, 238]], [0.6, [52, 211, 153]], [0.8, [245, 158, 11]], [1, [239, 68, 68]]];
  function palette(t) {
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < STOPS.length; i++) {
      if (t <= STOPS[i][0]) {
        const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i]; const f = (t - a) / (b - a || 1);
        return ca.map((v, k) => (v + (cb[k] - v) * f) / 255);
      }
    }
    return [1, 0, 0];
  }
  function cssColor(rgb) { return 'rgb(' + rgb.map(v => Math.round(v * 255)).join(',') + ')'; }
  let doseMin = 0, doseMax = 1;
  function colorFor(p) {
    if (colorMode === 'shield') return palette(p.f_geo);
    const d = p.dose || 0;
    const t = doseMax > doseMin ? (d - doseMin) / (doseMax - doseMin) : 0;
    return palette(t);
  }

  // ---------- escena (sin contexto WebGL) ----------
  let earthLabel, shieldLabel, moonLabel, nearLabel, farLabel, moonNearMark, moonFarMark;
  function buildScene() {
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x02040a);
    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20000);
    camera.position.set(120, 380, 520);
    scene.add(stars());
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(300, 200, 400); scene.add(sun);
    const seg = MOB ? [20, 14] : [48, 32];

    earth = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH, seg[0], seg[1]),
      new THREE.MeshPhongMaterial({ color: 0x1d4ed8, emissive: 0x071a3d, shininess: 12 }));
    scene.add(earth);
    earthLabel = makeLabel('earth'); earthLabel.position.set(0, R_EARTH + 5, 0); earth.add(earthLabel);

    shieldGroup = new THREE.Group();
    [1.5, 2.0, 3.0].forEach((k, i) => {
      const w = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH * k, MOB ? 14 : 18, MOB ? 9 : 12),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.16 - i * 0.03, depthWrite: false }));
      shieldGroup.add(w);
    });
    shieldLabel = makeLabel('shield'); shieldLabel.position.set(0, -R_EARTH * 2.2, 0); shieldGroup.add(shieldLabel);
    scene.add(shieldGroup);

    moon = new THREE.Mesh(new THREE.SphereGeometry(R_MOON, seg[0], seg[1]), new THREE.MeshPhongMaterial({ color: 0xb8bcc6, shininess: 2 }));
    scene.add(moon);
    moonNearMark = new THREE.Mesh(new THREE.SphereGeometry(R_MOON * 0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    moonFarMark = new THREE.Mesh(new THREE.SphereGeometry(R_MOON * 0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    moon.add(moonNearMark); moon.add(moonFarMark);
    nearLabel = makeLabel('near'); farLabel = makeLabel('far');
    moon.add(nearLabel); moon.add(farLabel);
    moonLabel = makeLabel('moon'); moonLabel.position.set(0, R_MOON + 3.5, 0); moon.add(moonLabel);

    craft = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.35 }));
    craft.add(halo);
    scene.add(craft);
    milestoneGroup = new THREE.Group(); scene.add(milestoneGroup);
  }

  // ---------- canvas 2D (modo ligero / fallback) ----------
  let canvas2d = null, notice = null;
  function ensure2d() {
    if (canvas2d) return;
    canvas2d = document.createElement('canvas'); canvas2d.className = 'fallback2d';
    container.appendChild(canvas2d);
    let down = null;
    canvas2d.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    canvas2d.addEventListener('pointerup', e => {
      if (!down || !data.length || !onPick) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
      const rect = canvas2d.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let best = -1, bd = 24 * 24;
      data.forEach((p, i) => { if (!p._sx) return; const d = (p._sx - px) ** 2 + (p._sy - py) ** 2; if (d < bd) { bd = d; best = i; } });
      if (best >= 0) onPick(best);
    });
  }
  function showNotice(text) {
    if (!notice) { notice = document.createElement('div'); notice.className = 'view-notice'; container.appendChild(notice); }
    notice.textContent = text || '';
    notice.hidden = !text;
  }

  // proyección cenital 2D: plano X–Y EME2000
  function draw2D() {
    if (mode !== '2d' || !canvas2d) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2);
    const w = container.clientWidth, h = container.clientHeight;
    canvas2d.width = Math.round(w * dpr); canvas2d.height = Math.round(h * dpr);
    const ctx = canvas2d.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, w, h);
    if (!data.length) return;
    let minX = 0, maxX = 0, minY = 0, maxY = 0;
    const pts = data.filter(p => isFinite(p.x) && isFinite(p.y));
    pts.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      if (p.moon) { minX = Math.min(minX, p.moon[0]); maxX = Math.max(maxX, p.moon[0]); minY = Math.min(minY, p.moon[1]); maxY = Math.max(maxY, p.moon[1]); } });
    const pad = 26;
    const sc = Math.min((w - 2 * pad) / Math.max(1, maxX - minX), (h - 2 * pad) / Math.max(1, maxY - minY));
    const ox = (w - (maxX - minX) * sc) / 2, oy = (h - (maxY - minY) * sc) / 2;
    const PX = x => ox + (x - minX) * sc, PY = y => h - (oy + (y - minY) * sc);
    // escudo
    if (shieldGroup.visible !== false) {
      ctx.strokeStyle = 'rgba(34,211,238,.35)'; ctx.setLineDash([3, 3]);
      [2.0].forEach(k => { ctx.beginPath(); ctx.arc(PX(0), PY(0), 6371 * k * sc, 0, Math.PI * 2); ctx.stroke(); });
      ctx.setLineDash([]);
    }
    // trayectoria
    ctx.lineWidth = 2;
    for (let i = 0; i < data.length - 1; i++) {
      const a = data[i], b = data[i + 1];
      if (![a.x, a.y, b.x, b.y].every(isFinite)) continue;
      ctx.strokeStyle = cssColor(colorFor(a));
      ctx.beginPath(); ctx.moveTo(PX(a.x), PY(a.y)); ctx.lineTo(PX(b.x), PY(b.y)); ctx.stroke();
    }
    data.forEach(p => { if (isFinite(p.x)) { p._sx = PX(p.x); p._sy = PY(p.y); } else { p._sx = null; } });
    // Tierra
    ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(PX(0), PY(0), Math.max(4, R_EARTH * 1000 * sc), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bfdbfe'; ctx.font = '11px system-ui, sans-serif'; ctx.fillText(labelDefs.earth.text, PX(0) + 7, PY(0) - 6);
    // Luna
    const p = data[currentIndex];
    if (p && p.moon && !moon.userData.hidden) {
      const mx = PX(p.moon[0]), my = PY(p.moon[1]);
      ctx.fillStyle = '#b8bcc6'; ctx.beginPath(); ctx.arc(mx, my, Math.max(3, R_MOON * 1000 * sc * 1.6), 0, Math.PI * 2); ctx.fill();
      const dx = -p.moon[0], dy = -p.moon[1], n = Math.hypot(dx, dy) || 1;
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(mx + dx / n * 6, my - dy / n * 6, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(mx - dx / n * 6, my + dy / n * 6, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.fillText(labelDefs.moon.text, mx + 8, my - 6);
    }
    // hitos
    if (milestoneGroup.visible !== false) milestones.forEach(m => {
      const q = nearest(m.t); if (!q || !isFinite(q.x)) return;
      ctx.fillStyle = m.kind === 'clave' ? '#facc15' : m.kind === 'oculto' ? '#e879f9' : '#e2e8f0';
      ctx.fillRect(PX(q.x) - 3, PY(q.y) - 3, 6, 6);
    });
    // nave
    if (p && isFinite(p.x)) {
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(PX(p.x), PY(p.y), 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    ctx.fillStyle = '#7f93b3'; ctx.fillText(labelDefs.top2d.text, 8, h - 8);
  }

  // ---------- ciclo de vida del renderer ----------
  function createRenderer() {
    intentionalLoss = false;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !MOB, alpha: false, powerPreference: MOB ? 'low-power' : 'default' });
    } catch (e) { renderer = null; if (!intentionalLoss) view.lost = true; P.update(); return; }
    renderer.setPixelRatio(P.pixelRatio());
    const cv = renderer.domElement;
    cv.className = 'glcanvas';
    container.appendChild(cv);
    controls = new THREE.OrbitControls(camera, cv);
    controls.enableDamping = !MOB; controls.dampingFactor = 0.08;
    controls.addEventListener('change', () => requestRender());
    controls.addEventListener('end', () => requestRender());
    cv.addEventListener('click', clickPick);
    cv.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (!intentionalLoss) view.lost = true;
      setTimeout(() => P.update(), 0);
    });
    cv.addEventListener('webglcontextrestored', () => { view.lost = false; P.update(); });
    if (savedCam) { camera.position.copy(savedCam.pos); controls.target.copy(savedCam.target); savedCam = null; }
    resize();
    if (!camInit && data.length) { camInit = true; cameraPreset('all'); }
    controls.update();
    requestRender();
  }
  let savedCam = null;
  function destroyRenderer() {
    if (!renderer) return;
    savedCam = { pos: camera.position.clone(), target: controls.target.clone() };
    try { controls.dispose(); } catch (e) { /* */ }
    const cv = renderer.domElement;
    try { renderer.dispose(); } catch (e) { /* */ }
    try { const ext = renderer.getContext().getExtension('WEBGL_lose_context'); if (ext && !view.lost) { intentionalLoss = true; ext.loseContext(); }; } catch (e) { /* */ }
    if (cv.parentNode) cv.parentNode.removeChild(cv);
    renderer = null; controls = null;
  }

  function onMode(m) {
    mode = m;
    if (m === '2d') { ensure2d(); canvas2d.hidden = false; showNotice(view.lost ? labelDefs.lost.text : labelDefs.mode2d.text); draw2D(); }
    else {
      if (canvas2d) canvas2d.hidden = true;
      if (m === 'idle') showNotice(labelDefs.idle.text); else showNotice('');
    }
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (renderer && w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); requestRender(); }
    if (mode === '2d') draw2D();
  }

  function init(el, pickCb, labels) {
    container = el; onPick = pickCb;
    Object.entries(labels).forEach(([k, v]) => defineLabel(k, v.text, v.color, v.scale));
    buildAtlas();
    buildScene();
    view.el = el;
    view.createRenderer = createRenderer;
    view.destroyRenderer = destroyRenderer;
    view.isReady = () => !!renderer;
    view.onMode = onMode;
    view.requestRender = () => { if (mode === '2d') draw2D(); else requestRender(); };
    P.register(view);
    requestRender = P.makeLoop(view, () => {
      if (!renderer) return false;
      const changed = controls ? controls.update() : false;
      renderer.render(scene, camera);
      return !!changed && !MOB ? true : (controls && controls.enableDamping && changed);
    });
    window.addEventListener('resize', resize);
    P.update();
  }

  function setData(traj) {
    data = traj;
    trajLines.forEach(l => { scene.remove(l); l.geometry.dispose(); if (l.material) l.material.dispose(); });
    trajLines = [];
    const doses = traj.map(p => p.dose || 0);
    doseMin = Math.min.apply(null, doses); doseMax = Math.max.apply(null, doses);
    const pos = [], col = [];
    for (let i = 0; i < traj.length - 1; i++) {
      const a = traj[i], b = traj[i + 1];
      if (![a.x, a.y, a.z, b.x, b.y, b.z].every(isFinite)) continue;
      const va = V(a.x, a.y, a.z), vb = V(b.x, b.y, b.z);
      const ca = colorFor(a), cb = colorFor(b);
      pos.push(va.x, va.y, va.z, vb.x, vb.y, vb.z); col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const line = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true }));
    scene.add(line); trajLines.push(line);
    const pp = [], pc = [];
    traj.forEach(p => { if (![p.x, p.y, p.z].every(isFinite)) return; const v = V(p.x, p.y, p.z); pp.push(v.x, v.y, v.z); const c = colorFor(p); pc.push(c[0], c[1], c[2]); });
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    pg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 4, vertexColors: true, sizeAttenuation: false }));
    pts.userData.pick = true;
    scene.add(pts); trajLines.push(pts);
    setIndex(currentIndex);
    if (renderer && !camInit) { camInit = true; cameraPreset('all'); }
    requestRender(); if (mode === '2d') draw2D();
  }

  const milestoneGeo = () => milestoneGroup.userData.geo || (milestoneGroup.userData.geo = new THREE.OctahedronGeometry(3.2));
  function addMilestones(list) {
    milestones = list;
    while (milestoneGroup.children.length) milestoneGroup.remove(milestoneGroup.children[0]);
    list.forEach(mst => {
      const p = nearest(mst.t);
      if (!p || ![p.x, p.y, p.z].every(isFinite)) return;
      const col = mst.kind === 'clave' ? 0xfacc15 : mst.kind === 'oculto' ? 0xe879f9 : 0xe2e8f0;
      const mk = new THREE.Mesh(milestoneGeo(), new THREE.MeshBasicMaterial({ color: col }));
      const v = V(p.x, p.y, p.z); mk.position.copy(v);
      milestoneGroup.add(mk);
      if (mst.labelKey && labelDefs[mst.labelKey]) { const s = makeLabel(mst.labelKey); s.position.copy(v).add(new THREE.Vector3(0, 7, 0)); milestoneGroup.add(s); }
    });
    requestRender(); if (mode === '2d') draw2D();
  }

  function nearest(tIso) {
    const t = Date.parse(tIso); let best = null, bd = Infinity;
    data.forEach(p => { const d = Math.abs(Date.parse(p.t) - t); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function nearestIndex(tIso) { const p = nearest(tIso); return p ? data.indexOf(p) : 0; }

  let currentIndex = 0;
  function setIndex(i) {
    if (!data.length) return;
    currentIndex = Math.max(0, Math.min(data.length - 1, Math.round(i)));
    const p = data[currentIndex];
    if ([p.x, p.y, p.z].every(isFinite)) craft.position.copy(V(p.x, p.y, p.z));
    if (p.moon) {
      moon.position.copy(V(p.moon[0], p.moon[1], p.moon[2]));
      const dir = moon.position.clone().negate().normalize();
      moonNearMark.position.copy(dir.clone().multiplyScalar(R_MOON * 1.02));
      moonFarMark.position.copy(dir.clone().multiplyScalar(-R_MOON * 1.02));
      nearLabel.position.copy(dir.clone().multiplyScalar(R_MOON * 1.05)).add(new THREE.Vector3(0, -3, 0));
      farLabel.position.copy(dir.clone().multiplyScalar(-R_MOON * 1.05)).add(new THREE.Vector3(0, 3, 0));
      moon.visible = !moon.userData.hidden;
    } else { moon.visible = false; }
    requestRender(); if (mode === '2d') draw2D();
  }

  function clickPick(ev) {
    if (!onPick || !data.length || !renderer) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.params.Points.threshold = MOB ? 6.0 : 3.0;
    ray.setFromCamera(mouse, camera);
    const pts = trajLines.find(l => l.userData.pick);
    if (!pts) return;
    const hits = ray.intersectObject(pts);
    if (hits.length) onPick(hits[0].index);
  }

  function setColorMode(m) { colorMode = m; setData(data); }
  function toggle(what, on) {
    if (what === 'shield') shieldGroup.visible = on;
    if (what === 'moon') { moon.userData.hidden = !on; moon.visible = on && !!(data[currentIndex] && data[currentIndex].moon); }
    if (what === 'milestones') milestoneGroup.visible = on;
    requestRender(); if (mode === '2d') draw2D();
  }
  function cameraPreset(name) {
    if (name === 'earth') { controls && controls.target.set(0, 0, 0); if (!controls && savedCam) savedCam.target.set(0, 0, 0); if (orbitMode === 'LEO') camera.position.set(14, 10, 16); else camera.position.set(30, 90, 130); }
    else if (name === 'moon') { const mp = moon.position; if (controls) controls.target.copy(mp); camera.position.copy(mp).add(new THREE.Vector3(25, 30, 45)); }
    else {
      const box = new THREE.Box3();
      data.forEach(p => { if ([p.x, p.y, p.z].every(isFinite)) box.expandByPoint(V(p.x, p.y, p.z)); });
      box.expandByPoint(new THREE.Vector3(0, 0, 0));
      const sph = box.getBoundingSphere(new THREE.Sphere());
      const c = sph.center;
      const vfov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = camera.aspect || 1;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
      const dist = sph.radius / Math.sin(Math.min(vfov, hfov) / 2) * 1.08;
      const dir = new THREE.Vector3(0.35, 0.55, 0.76).normalize();
      if (controls) controls.target.copy(c); else if (savedCam) savedCam.target.copy(c);
      camera.position.copy(c).add(dir.multiplyScalar(dist));
    }
    if (controls) controls.update();
    else if (savedCam) savedCam.pos.copy(camera.position);
    requestRender();
  }
  function legendRange() { return { doseMin, doseMax }; }
  function stats() {
    return { mode, hasRenderer: !!renderer, pixelRatio: renderer ? renderer.getPixelRatio() : null,
      canvas: renderer ? [renderer.domElement.width, renderer.domElement.height] : null };
  }

  let orbitMode = 'DEEP_SPACE';
  let saaMesh = null;
  function ensureSaaMesh() {
    if (saaMesh || !scene) return;
    // South Atlantic Anomaly approx center (-30 deg lat, -45 deg lon) on Earth surface
    const lat = -30 * Math.PI / 180, lon = -45 * Math.PI / 180;
    const r = R_EARTH * 1.03;
    const sx = r * Math.cos(lat) * Math.cos(lon);
    const sy = r * Math.sin(lat);
    const sz = -r * Math.cos(lat) * Math.sin(lon);
    saaMesh = new THREE.Mesh(
      new THREE.SphereGeometry(R_EARTH * 0.34, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, wireframe: false })
    );
    saaMesh.position.set(sx, sy, sz);
    saaMesh.visible = false;
    scene.add(saaMesh);
  }
  function setOrbitMode(modeStr) {
    orbitMode = modeStr === 'LEO' ? 'LEO' : 'DEEP_SPACE';
    if (scene) ensureSaaMesh();
    if (saaMesh) saaMesh.visible = (orbitMode === 'LEO');
    if (moon) {
      moon.userData.hidden = (orbitMode === 'LEO');
      moon.visible = (orbitMode !== 'LEO') && !!(data[currentIndex] && data[currentIndex].moon);
    }
    if (craft) {
      const sc = orbitMode === 'LEO' ? 0.22 : 1.0;
      craft.scale.set(sc, sc, sc);
    }
    if (shieldGroup) {
      shieldGroup.visible = (orbitMode !== 'LEO');
    }
    camInit = false;
    if (renderer && data.length) {
      if (orbitMode === 'LEO') {
        if (controls) controls.target.set(0, 0, 0);
        camera.position.set(14, 10, 16);
        if (controls) controls.update();
      } else {
        cameraPreset('all');
      }
      camInit = true;
    }
    requestRender(); if (mode === '2d') draw2D();
  }

  window.Space3D = { init, setData, setIndex, addMilestones, setColorMode, toggle, cameraPreset, nearestIndex, setOrbitMode, resize, legendRange,
    setLabels, stats, get index() { return currentIndex; }, palette };
})();
