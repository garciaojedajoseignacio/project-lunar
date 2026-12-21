/* Política de rendimiento y ciclo de vida WebGL (compartida por Espacio 3D y Genoma 3D).
   - Móvil / iOS: un solo contexto WebGL activo a la vez (el que está en pantalla), pixel ratio <= 1.25.
   - Escritorio: pixel ratio <= 1.75.
   - Render bajo demanda: se dibuja solo cuando algo cambia (cámara, controles, reproducción, giro).
   - Manejo de pérdida de contexto WebGL y modo ligero 2D. */
(function () {
  const ua = navigator.userAgent || '';
  const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const narrow = () => (window.innerWidth || 9999) <= 820; // solo el viewport (screen.width puede ser menor que la ventana en algunos entornos)
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const isMobile = isIOS || narrow() || (coarse && (window.innerWidth || 9999) <= 1024);
  const views = {}; // name -> view
  let forced2D = false;
  try { forced2D = localStorage.getItem('visor_modo_2d') === '1'; } catch (e) { /* sin almacenamiento */ }
  const listeners = [];

  function pixelRatio() {
    const dpr = window.devicePixelRatio || 1;
    return Math.min(dpr, isMobile ? 1.25 : 1.75);
  }

  function webglAvailable() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
      return true;
    } catch (e) { return false; }
  }
  const hasWebGL = webglAvailable();

  function notify() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  /** view: { name, el, createRenderer(), destroyRenderer(), isReady(), draw(), wantsSpin(), onMode(mode) } */
  function register(view) {
    views[view.name] = view;
    view.visible = false; view.lost = false; view.active = false;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { view.visible = en.isIntersecting && en.intersectionRatio > 0.02; });
        scheduleUpdate();
      }, { threshold: [0, 0.02, 0.2] });
      io.observe(view.el);
    } else {
      view.visible = true;
    }
  }

  let pending = false;
  function scheduleUpdate() { if (pending) return; pending = true; setTimeout(() => { pending = false; update(); }, 60); }

  function mode(view) {
    if (forced2D || !hasWebGL || view.lost) return '2d';
    if (isMobile && !view.active) return 'idle';
    return '3d';
  }

  function update() {
    const list = Object.values(views);
    if (isMobile) {
      // elegir UNA vista activa: la visible; si ambas visibles, la más cercana al centro; preferencia explícita del usuario
      const vis = list.filter(v => v.visible);
      let chosen = null;
      if (preferred && views[preferred] && views[preferred].visible) chosen = views[preferred];
      else if (vis.length === 1) chosen = vis[0];
      else if (vis.length > 1) {
        const mid = window.innerHeight / 2;
        chosen = vis.slice().sort((a, b) => {
          const ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
          return Math.abs((ra.top + ra.bottom) / 2 - mid) - Math.abs((rb.top + rb.bottom) / 2 - mid);
        })[0];
      }
      list.forEach(v => { v.active = v === chosen; });
    } else {
      list.forEach(v => { v.active = true; });
    }
    list.forEach(v => {
      const m = mode(v);
      if (m === '3d') { if (!v.isReady()) v.createRenderer(); }
      else if (v.isReady()) v.destroyRenderer();
      if (v.mode !== m) { v.mode = m; if (v.onMode) v.onMode(m); }
      v.requestRender();
    });
    notify();
  }

  let preferred = null;
  function prefer(name) { preferred = name; update(); }

  function set2D(on) {
    forced2D = !!on;
    try { localStorage.setItem('visor_modo_2d', forced2D ? '1' : '0'); } catch (e) { /* */ }
    Object.values(views).forEach(v => { v.lost = false; });
    update();
  }

  document.addEventListener('visibilitychange', () => { Object.values(views).forEach(v => v.requestRender()); });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('orientationchange', scheduleUpdate);

  /** Bucle bajo demanda para una vista. */
  function makeLoop(view, step) {
    let raf = 0;
    function frame(ts) {
      raf = 0;
      if (document.hidden || !view.isReady()) return;
      const again = step(ts);
      if (again) raf = requestAnimationFrame(frame);
    }
    return function request() { if (!raf && view.isReady() && !document.hidden) raf = requestAnimationFrame(frame); };
  }

  window.GLPolicy = { isMobile, isIOS, pixelRatio, hasWebGL, register, update: scheduleUpdate, prefer, set2D,
    get forced2D() { return forced2D; }, onChange(fn) { listeners.push(fn); }, makeLoop, views };
})();
