/* Gráficos 2D nativos en Canvas (sin librerías externas). Eje X en horas de vuelo con etiquetas UTC. */
(function () {
  const FONT = '11px system-ui, sans-serif';

  function fmt(v) {
    if (v === null || v === undefined || !isFinite(v)) return '';
    const a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 10000) return (v / 1000).toLocaleString('es-CL', { maximumFractionDigits: 0 }) + 'k';
    if (a >= 100) return v.toLocaleString('es-CL', { maximumFractionDigits: 0 });
    if (a >= 1) return v.toLocaleString('es-CL', { maximumFractionDigits: 2 });
    if (a >= 0.001) return v.toLocaleString('es-CL', { maximumFractionDigits: 4 });
    return v.toExponential(1).replace('.', ',');
  }

  /**
   * opts: { series:[{x:[], y:[], color, label, dash, width, axis:'left'|'right', step}],
   *         xLabels:[{x, text}], bands:[{x0,x1,color,label}], hlines:[{y,color,label,axis}],
   *         vlines:[{x,color,label}], cursorX, yLog, yRightLog, yLabel, yRightLabel, xTitle }
   */
  function draw(canvas, opts) {
    const dpr = window.GLPolicy ? Math.min(GLPolicy.pixelRatio(), 2) : Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 600;
    // Altura CSS fija: se toma UNA sola vez del atributo original y se guarda en data-css-h.
    // (Asignar canvas.height cambia el atributo height, así que releerlo multiplicaría la altura por dpr en cada redibujado.)
    if (!canvas.dataset.cssH) canvas.dataset.cssH = String(parseInt(canvas.getAttribute('height') || '220', 10) || 220);
    const cssH = Math.min(parseInt(canvas.dataset.cssH, 10) || 220, 600);
    if (canvas.style.height !== cssH + 'px') canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    const hasRight = opts.series.some(s => s.axis === 'right');
    // leyenda: se reparte en varias filas si no cabe a lo ancho (móvil 390 px)
    const legendFont = cssW < 480 ? '10px system-ui, sans-serif' : FONT;
    const legendRows = (() => {
      const c = canvas.getContext('2d'); c.font = legendFont;
      const maxW = cssW - 8; let rows = 1, lx = 4;
      opts.series.forEach(s => { if (!s.label) return; const w = 15 + c.measureText(s.label).width + 12; if (lx + w > maxW && lx > 4) { rows++; lx = 4; } lx += w; });
      (opts.hlines || []).forEach(h => { if (!h.label) return; const w = 15 + c.measureText(h.label).width + 12; if (lx + w > maxW && lx > 4) { rows++; lx = 4; } lx += w; });
      return rows;
    })();
    const m = { l: 58, r: hasRight ? 56 : 14, t: 10 + 13 * legendRows, b: 40 };
    const W = cssW - m.l - m.r, H = cssH - m.t - m.b;
    let xmin = Infinity, xmax = -Infinity;
    opts.series.forEach(s => s.x.forEach(v => { if (v < xmin) xmin = v; if (v > xmax) xmax = v; }));
    if (!isFinite(xmin)) { xmin = 0; xmax = 1; }
    if (opts.xmin !== undefined) xmin = opts.xmin;
    if (opts.xmax !== undefined) xmax = opts.xmax;
    if (xmax === xmin) xmax = xmin + 1;

    function range(axis, log) {
      let lo = Infinity, hi = -Infinity;
      opts.series.filter(s => (s.axis || 'left') === axis).forEach(s => s.y.forEach(v => {
        if (v === null || !isFinite(v)) return;
        if (log && v <= 0) return;
        if (v < lo) lo = v; if (v > hi) hi = v;
      }));
      (opts.hlines || []).filter(h => (h.axis || 'left') === axis).forEach(h => { if (h.y < lo) lo = h.y; if (h.y > hi) hi = h.y; });
      if (!isFinite(lo)) { lo = 0; hi = 1; }
      if (log) { lo = Math.pow(10, Math.floor(Math.log10(lo))); hi = Math.pow(10, Math.ceil(Math.log10(hi))); if (hi === lo) hi = lo * 10; }
      else { if (lo > 0 && lo < hi * 0.5) lo = 0; if (hi === lo) hi = lo + 1; else hi = hi + (hi - lo) * 0.08; if (lo < 0) lo -= (hi - lo) * 0.05; }
      return [lo, hi];
    }
    const [l0, l1] = range('left', opts.yLog);
    const [r0, r1] = hasRight ? range('right', opts.yRightLog) : [0, 1];
    const X = x => m.l + (x - xmin) / (xmax - xmin) * W;
    const Y = (y, axis) => {
      const right = axis === 'right';
      const lo = right ? r0 : l0, hi = right ? r1 : l1, log = right ? opts.yRightLog : opts.yLog;
      if (log) return m.t + H - (Math.log10(Math.max(y, lo)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) * H;
      return m.t + H - (y - lo) / (hi - lo) * H;
    };

    // bandas
    (opts.bands || []).forEach(b => {
      ctx.fillStyle = b.color;
      const x0 = X(Math.max(b.x0, xmin)), x1 = X(Math.min(b.x1, xmax));
      if (x1 > x0) ctx.fillRect(x0, m.t, x1 - x0, H);
      if (b.label && x1 > x0) { ctx.fillStyle = b.labelColor || '#e9d5ff'; ctx.font = FONT; ctx.fillText(b.label, x0 + 3, m.t + 11); }
    });

    // rejilla y ticks Y
    ctx.font = FONT; ctx.lineWidth = 1;
    function ticks(lo, hi, log) {
      const out = [];
      if (log) { for (let e = Math.log10(lo); e <= Math.log10(hi) + 1e-9; e++) out.push(Math.pow(10, e)); }
      else { const n = 4; for (let i = 0; i <= n; i++) out.push(lo + (hi - lo) * i / n); }
      return out;
    }
    ticks(l0, l1, opts.yLog).forEach(v => {
      const y = Y(v, 'left');
      ctx.strokeStyle = 'rgba(148,163,184,.13)'; ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + W, y); ctx.stroke();
      ctx.fillStyle = '#93a4bf'; ctx.textAlign = 'right'; ctx.fillText(fmt(v), m.l - 6, y + 4);
    });
    if (hasRight) ticks(r0, r1, opts.yRightLog).forEach(v => {
      const y = Y(v, 'right'); ctx.fillStyle = '#93a4bf'; ctx.textAlign = 'left'; ctx.fillText(fmt(v), m.l + W + 6, y + 4);
    });
    ctx.strokeStyle = '#2a3d60'; ctx.strokeRect(m.l, m.t, W, H);

    // etiquetas X
    ctx.textAlign = 'center'; ctx.fillStyle = '#93a4bf';
    let lastLblRight = -Infinity;
    (opts.xLabels || []).forEach(l => {
      if (l.x < xmin || l.x > xmax) return;
      const x = X(l.x);
      const half = ctx.measureText(l.text).width / 2;
      if (x - half < lastLblRight + 6) return; // evita etiquetas de fecha superpuestas en pantallas angostas
      lastLblRight = x + half;
      ctx.strokeStyle = 'rgba(148,163,184,.18)'; ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + H); ctx.stroke();
      ctx.fillText(l.text, x, m.t + H + 15);
    });
    if (opts.xTitle) { ctx.fillStyle = '#7f93b3'; ctx.fillText(opts.xTitle, m.l + W / 2, cssH - 6); }
    if (opts.yLabel) { ctx.save(); ctx.translate(12, m.t + H / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#7f93b3'; ctx.fillText(opts.yLabel, 0, 0); ctx.restore(); }

    // líneas horizontales / verticales
    (opts.hlines || []).forEach(h => {
      const y = Y(h.y, h.axis || 'left');
      ctx.strokeStyle = h.color; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(m.l + W, y); ctx.stroke(); ctx.setLineDash([]);
      // la etiqueta de la línea horizontal va en la leyenda (evita duplicados y solapes en móvil)
    });
    (opts.vlines || []).forEach(v => {
      if (v.x < xmin || v.x > xmax) return;
      const x = X(v.x); ctx.strokeStyle = v.color; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + H); ctx.stroke(); ctx.setLineDash([]);
    });

    // series
    opts.series.forEach(s => {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.8; ctx.setLineDash(s.dash || []);
      ctx.beginPath(); let started = false; let px = 0, py = 0;
      for (let i = 0; i < s.x.length; i++) {
        const yv = s.y[i];
        if (yv === null || yv === undefined || !isFinite(yv)) { started = false; continue; }
        const x = X(s.x[i]), y = Y(yv, s.axis || 'left');
        if (!started) { ctx.moveTo(x, y); started = true; }
        else { if (s.step) ctx.lineTo(x, py); ctx.lineTo(x, y); }
        px = x; py = y;
      }
      ctx.stroke(); ctx.setLineDash([]);
    });

    // cursor
    if (opts.cursorX !== undefined && opts.cursorX >= xmin && opts.cursorX <= xmax) {
      const x = X(opts.cursorX); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + H); ctx.stroke();
    }

    // leyenda
    let lx = 4, ly = 12; ctx.textAlign = 'left'; ctx.font = legendFont;
    const legendItem = (color, label, dash) => {
      const w = 15 + ctx.measureText(label).width + 12;
      if (lx + w > cssW - 4 && lx > 4) { lx = 4; ly += 13; }
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(lx, ly - 3); ctx.lineTo(lx + 12, ly - 3); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#cbd5e1'; ctx.fillText(label, lx + 15, ly);
      lx += w;
    };
    opts.series.forEach(s => { if (s.label) legendItem(s.color, s.label, s.dash); });
    (opts.hlines || []).forEach(h => { if (h.label) legendItem(h.color, h.label, [5, 4]); });
  }

  window.Charts = { draw, fmt };
})();
