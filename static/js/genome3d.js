/* Genoma 3D: doble hélice con segmentos coloreados por familia funcional.
   Optimizado para iPhone/iOS: renderer solo cuando la vista está activa, render bajo demanda,
   geometrías compartidas / baja resolución en móvil y TODAS las etiquetas en una sola textura atlas. */
(function () {
  let intentionalLoss = false;
  const P = window.GLPolicy;
  const MOB = P.isMobile;
  let renderer = null, scene, camera, controls, container, group, labelsGroup;
  let segments = [];
  let selected = null;
  let spin = !MOB, showLabels = true;
  let onSelect = null;
  let requestRender = () => {};
  let mode = 'idle';
  let itemsCache = null;
  const view = { name: 'genome' };
  const R = 6, PITCH = 0.62, STEP = 0.42;

  // ---------- atlas de etiquetas ----------
  let atlasTex = null, atlasRects = {}, atlasCanvas = null;
  function buildAtlas() {
    const labels = segments.map(s => s.item.label);
    const H = 44, pad = 4;
    const c = atlasCanvas || document.createElement('canvas'); atlasCanvas = c;
    let ctx = c.getContext('2d');
    ctx.font = 'bold 30px system-ui, sans-serif';
    const widths = labels.map(t => Math.ceil(ctx.measureText(t).width) + 16);
    c.width = Math.max(4, Math.max.apply(null, widths.concat([4])));
    c.height = Math.max(4, labels.length * (H + pad));
    ctx = c.getContext('2d');
    atlasRects = {};
    labels.forEach((t, i) => {
      const y = i * (H + pad);
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(2,6,16,.55)'; ctx.fillRect(0, y, widths[i], H);
      ctx.fillStyle = segments[i].item.color; ctx.fillText(t, 8, y + 32);
      atlasRects[i] = { y, w: widths[i], h: H };
    });
    if (atlasTex) atlasTex.dispose();
    atlasTex = new THREE.CanvasTexture(c); atlasTex.minFilter = THREE.LinearFilter;
    segments.forEach((s, i) => applyAtlas(s, i));
  }
  function applyAtlas(seg, i) {
    const r = atlasRects[i]; if (!r || !seg.label) return;
    const t = atlasTex.clone(); t.needsUpdate = true;
    t.repeat.set(r.w / atlasCanvas.width, r.h / atlasCanvas.height);
    t.offset.set(0, 1 - (r.y + r.h) / atlasCanvas.height);
    if (seg.label.material.map) seg.label.material.map.dispose();
    seg.label.material.map = t; seg.label.material.needsUpdate = true;
    const sc = MOB ? 0.8 : 1.35;
    seg.label.scale.set(sc * r.w / r.h, sc, 1);
  }

  // geometrías compartidas
  let GEO = null;
  function geos() {
    if (GEO) return GEO;
    const radial = MOB ? 6 : 10, sseg = MOB ? 8 : 14;
    GEO = {
      half: new THREE.CylinderGeometry(0.34, 0.34, 1, radial),
      node: new THREE.SphereGeometry(0.62, sseg, MOB ? 6 : 10),
      nodeBig: new THREE.SphereGeometry(0.95, sseg, MOB ? 6 : 10),
      nodeB: new THREE.SphereGeometry(0.45, MOB ? 6 : 10, MOB ? 5 : 8),
    };
    return GEO;
  }

  function buildScene() {
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x02040a);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const l1 = new THREE.DirectionalLight(0xffffff, 0.9); l1.position.set(20, 30, 40); scene.add(l1);
    if (!MOB) { const l2 = new THREE.PointLight(0x22d3ee, 0.6, 200); l2.position.set(-30, -10, 20); scene.add(l2); }
    group = new THREE.Group(); scene.add(group);
    labelsGroup = new THREE.Group(); group.add(labelsGroup);
  }

  // ---------- 2D fallback ----------
  let canvas2d = null, notice = null;
  function ensure2d() {
    if (canvas2d) return;
    canvas2d = document.createElement('canvas'); canvas2d.className = 'fallback2d';
    container.appendChild(canvas2d);
    canvas2d.addEventListener('click', e => {
      const rect = canvas2d.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let best = null, bd = 20 * 20;
      segments.forEach(s => { if (!s._sx || !s.meshes[0].visible) return; const d = (s._sx - px) ** 2 + (s._sy - py) ** 2; if (d < bd) { bd = d; best = s; } });
      if (best) { select(best.item.id, true); draw2D(); }
    });
  }
  function showNotice(text) {
    if (!notice) { notice = document.createElement('div'); notice.className = 'view-notice'; container.appendChild(notice); }
    notice.textContent = text || ''; notice.hidden = !text;
  }
  function draw2D() {
    if (mode !== '2d' || !canvas2d) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2);
    const w = container.clientWidth, h = container.clientHeight;
    canvas2d.width = Math.round(w * dpr); canvas2d.height = Math.round(h * dpr);
    const ctx = canvas2d.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, w, h);
    const n = segments.length; if (!n) return;
    const pad = 14, rowH = (h - 2 * pad) / n;
    const cx = w * 0.42, amp = Math.min(w * 0.22, 90);
    const pts = segments.map((s, i) => ({ x: cx + Math.sin(i * PITCH) * amp, x2: cx + Math.sin(i * PITCH + Math.PI) * amp, y: pad + (i + 0.5) * rowH }));
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
    [0, 1].forEach(k => { ctx.beginPath(); pts.forEach((p, i) => { const x = k ? p.x2 : p.x; if (i === 0) ctx.moveTo(x, p.y); else ctx.lineTo(x, p.y); }); ctx.stroke(); });
    let visCount = 0; segments.forEach(s => { if (s.meshes[0].visible) visCount++; });
    const step = visCount <= 24 ? 1 : (visCount <= 60 ? 3 : Math.ceil(visCount / (MOB ? 14 : 20)));
    let k = 0;
    segments.forEach((s, i) => {
      const p = pts[i]; const on = s.meshes[0].visible;
      s._sx = p.x; s._sy = p.y;
      ctx.globalAlpha = on ? 1 : 0.12;
      ctx.strokeStyle = s.item.color; ctx.lineWidth = Math.max(1, Math.min(4, rowH * 0.55));
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y); ctx.stroke();
      ctx.fillStyle = s.item.color; ctx.beginPath(); ctx.arc(p.x, p.y, s === selected ? 5 : 3, 0, Math.PI * 2); ctx.fill();
      if (on && showLabels && ((k % step) === 0 || s === selected)) {
        ctx.fillStyle = s.item.color; ctx.font = (s === selected ? 'bold ' : '') + '10px system-ui, sans-serif';
        ctx.fillText(s.item.label, Math.max(p.x, p.x2) + 8, p.y + 3);
      }
      if (on) k++;
      ctx.globalAlpha = 1;
    });
  }

  // ---------- ciclo de vida ----------
  let savedCam = null;
  function createRenderer() {
    intentionalLoss = false;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !MOB, powerPreference: MOB ? 'low-power' : 'default' });
    } catch (e) { renderer = null; if (!intentionalLoss) view.lost = true; P.update(); return; }
    renderer.setPixelRatio(P.pixelRatio());
    const cv = renderer.domElement; cv.className = 'glcanvas';
    container.appendChild(cv);
    controls = new THREE.OrbitControls(camera, cv);
    controls.enableDamping = !MOB;
    controls.addEventListener('change', () => requestRender());
    cv.addEventListener('click', onClick);
    if (!MOB) cv.addEventListener('pointermove', onHover);
    cv.addEventListener('pointerdown', () => { if (spin) { spin = false; const c = document.getElementById('spinGenome'); if (c) c.checked = false; } });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!intentionalLoss) view.lost = true; setTimeout(() => P.update(), 0); });
    cv.addEventListener('webglcontextrestored', () => { view.lost = false; P.update(); });
    if (savedCam) { camera.position.copy(savedCam.pos); controls.target.copy(savedCam.target); savedCam = null; }
    resize(); controls.update(); requestRender();
  }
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
    if (m === '2d') { ensure2d(); canvas2d.hidden = false; showNotice(view.lost ? noticeTexts.lost : noticeTexts.mode2d); draw2D(); }
    else { if (canvas2d) canvas2d.hidden = true; showNotice(m === 'idle' ? noticeTexts.idle : ''); }
  }
  let noticeTexts = { lost: '', mode2d: '', idle: '' };
  function setNoticeTexts(t) { noticeTexts = t; if (mode !== '3d') onMode(mode); }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (renderer && w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); requestRender(); }
    if (mode === '2d') draw2D();
  }

  let lastSpin = 0;
  function init(el, cb) {
    container = el; onSelect = cb;
    buildScene();
    view.el = el;
    view.createRenderer = createRenderer;
    view.destroyRenderer = destroyRenderer;
    view.isReady = () => !!renderer;
    view.onMode = onMode;
    view.requestRender = () => { if (mode === '2d') draw2D(); else requestRender(); };
    P.register(view);
    requestRender = P.makeLoop(view, ts => {
      if (!renderer) return false;
      let again = false;
      if (spin && view.visible !== false) {
        if (ts - lastSpin > (MOB ? 40 : 16)) { group.rotation.y += 0.0025 * (MOB ? 2 : 1); lastSpin = ts; }
        again = true;
      }
      const changed = controls ? controls.update() : false;
      renderer.render(scene, camera);
      return again || !!changed;
    });
    window.addEventListener('resize', resize);
    P.update();
  }

  function clear() {
    while (group.children.length) { const c = group.children[0]; group.remove(c); }
    segments.forEach(s => { if (s.label && s.label.material.map) s.label.material.map.dispose(); if (s.label) s.label.material.dispose(); });
    labelsGroup = new THREE.Group(); group.add(labelsGroup);
    segments = []; selected = null;
  }

  function build(items) {
    itemsCache = items;
    clear();
    const G = geos();
    const n = items.length;
    const height = n * STEP;
    const backboneMat = [new THREE.MeshPhongMaterial({ color: 0x334155 }), new THREE.MeshPhongMaterial({ color: 0x1e293b })];
    const ptsA = [], ptsB = [];
    const matCache = {};
    const matFor = (color, k) => { const key = color + k; if (!matCache[key]) matCache[key] = k === 'a'
      ? new THREE.MeshPhongMaterial({ color: new THREE.Color(color), emissive: new THREE.Color(color).multiplyScalar(0.25), shininess: 60 })
      : k === 'b' ? new THREE.MeshPhongMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), shininess: 30 })
      : new THREE.MeshPhongMaterial({ color: new THREE.Color(color), emissive: new THREE.Color(color).multiplyScalar(0.35) }); return matCache[key]; };
    for (let i = 0; i < n; i++) {
      const y = i * STEP - height / 2;
      const a = i * PITCH;
      const pA = new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R);
      const pB = new THREE.Vector3(Math.cos(a + Math.PI) * R, y, Math.sin(a + Math.PI) * R);
      ptsA.push(pA); ptsB.push(pB);
      const it = items[i];
      const dir = pB.clone().sub(pA); const len = dir.length();
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      const half1 = new THREE.Mesh(G.half, matFor(it.color, 'a'));
      half1.quaternion.copy(q); half1.scale.set(1, len * 0.5, 1);
      half1.position.copy(pA.clone().add(mid).multiplyScalar(0.5));
      const half2 = new THREE.Mesh(G.half, matFor(it.color, 'b'));
      half2.quaternion.copy(q); half2.scale.set(1, len * 0.5, 1);
      half2.position.copy(pB.clone().add(mid).multiplyScalar(0.5));
      const node = new THREE.Mesh(it.kind === 'linc' ? G.nodeBig : G.node, matFor(it.color, 'n'));
      node.position.copy(pA);
      const nodeB = new THREE.Mesh(G.nodeB, backboneMat[1]);
      nodeB.position.copy(pB);
      [half1, half2, node].forEach(m => { m.userData.idx = segments.length; group.add(m); });
      group.add(nodeB);
      const lab = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }));
      lab.position.copy(pA.clone().multiplyScalar(1.45));
      labelsGroup.add(lab);
      segments.push({ item: it, meshes: [half1, half2, node], label: lab });
    }
    [ptsA, ptsB].forEach((pts, k) => {
      if (pts.length < 2) return;
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * (MOB ? 2 : 3), 0.28, MOB ? 5 : 8, false), backboneMat[k]);
      group.add(tube);
    });
    buildAtlas();
    labelsGroup.visible = showLabels;
    updateLabelVisibility();
    const dist = height * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.12;
    camera.position.set(dist * 0.25, height * 0.05, dist);
    controls && controls.target.set(0, 0, 0);
    controls && controls.update();
    requestRender(); if (mode === '2d') draw2D();
  }

  function updateLabelVisibility() {
    const vis = segments.filter(s => s.meshes[0].visible);
    const step = vis.length <= 24 ? 1 : (vis.length <= 60 ? 3 : (MOB ? 10 : 6));
    let k = 0; const show = new Map();
    segments.forEach(s => { if (s.meshes[0].visible) { show.set(s, (k % step) === 0); k++; } });
    segments.forEach(s => { s.label.visible = s.meshes[0].visible && (show.get(s) || s === selected); });
  }

  function setFilter(activeFamilies, query) {
    const q = (query || '').trim().toLowerCase();
    segments.forEach(s => {
      const famOk = !activeFamilies || activeFamilies.has(s.item.family);
      const qOk = !q || s.item.search.indexOf(q) >= 0;
      const on = famOk && qOk;
      s.meshes.forEach(m => { m.visible = on; });
    });
    updateLabelVisibility();
    requestRender(); if (mode === '2d') draw2D();
  }

  function pick(ev) {
    if (!renderer) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(mouse, camera);
    const objs = []; segments.forEach(s => s.meshes.forEach(m => { if (m.visible) objs.push(m); }));
    const hits = ray.intersectObjects(objs, false);
    return hits.length ? segments[hits[0].object.userData.idx] : null;
  }
  function onClick(ev) { const s = pick(ev); if (s) select(s.item.id, true); }
  function onHover(ev) { const s = pick(ev); renderer.domElement.style.cursor = s ? 'pointer' : 'grab'; }

  function highlight(seg, on) { seg.meshes.forEach(m => { m.scale.set(on ? 1.6 : 1, on ? 1.15 : 1, on ? 1.6 : 1); }); }
  function select(id, notify) {
    const seg = segments.find(s => s.item.id === id);
    if (!seg) return null;
    if (selected) highlight(selected, false);
    selected = seg; highlight(seg, true);
    updateLabelVisibility();
    requestRender(); if (mode === '2d') draw2D();
    if (notify && onSelect) onSelect(seg.item);
    return seg.item;
  }
  function focus(id) {
    const seg = segments.find(s => s.item.id === id);
    if (!seg) return;
    select(id, false);
    const p = seg.meshes[2].position;
    if (controls) { controls.target.set(0, p.y, 0); controls.update(); }
    camera.position.set(camera.position.x, p.y + 6, camera.position.z);
    requestRender();
  }
  function setSpin(v) { spin = v; requestRender(); }
  function setLabels(v) { showLabels = v; labelsGroup.visible = v; requestRender(); if (mode === '2d') draw2D(); }
  function find(q) {
    q = (q || '').trim().toLowerCase(); if (!q) return [];
    return segments.filter(s => s.item.search.indexOf(q) >= 0).map(s => s.item);
  }
  function stats() {
    return { mode, hasRenderer: !!renderer, pixelRatio: renderer ? renderer.getPixelRatio() : null, spin,
      canvas: renderer ? [renderer.domElement.width, renderer.domElement.height] : null,
      labelTextures: atlasTex ? 1 : 0 };
  }

  window.Genome3D = { init, build, setFilter, select, focus, setSpin, setLabels, find, resize, stats, setNoticeTexts,
    get spin() { return spin; } };
})();
