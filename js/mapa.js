
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var LON0 = -96.06, LAT0 = 19.06;
  var KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110574;
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function proy(p) { return [(p[0] - LON0) * KX, (LAT0 - p[1]) * KY]; }
  function desproy(x, y) { return [x / KX + LON0, LAT0 - y / KY]; }
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(n);
    return n;
  }
  function ruta(coords, cerrar) {
    var s = '';
    for (var i = 0; i < coords.length; i++) {
      var q = proy(coords[i]);
      s += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    }
    return cerrar ? s + 'Z' : s;
  }

  
  function Mapa(contenedor, svg, opciones) {
    this.c = contenedor; this.svg = svg; this.o = opciones || {};
    this.s = 0.05; this.tx = 0; this.ty = 0;
    this.marcador = null; this.precision = 0; this.seleccion = null;
    this.construir();
    this.eventos();
    this.ajustar(false);
  }

  Mapa.prototype.construir = function () {
    var svg = this.svg, B = window.BASE_OSM || {};
    ['vias', 'urbano', 'verde', 'agua', 'rios', 'humedal', 'costa', 'rotulos', 'lugares'].forEach(function (k) { B[k] = B[k] || []; });
    svg.setAttribute('aria-hidden', 'true');
    var defs = this.defs = el('defs', {}, svg);
    this.mundo = el('g', { 'class': 'mundo' }, svg);
    var m = this.mundo;

    el('rect', { x: -30000, y: -30000, width: 60000, height: 60000, 'class': 'm-tierra' }, m);
    function capa(lista, clase, cerrar) {
      var d = ''; lista.forEach(function (r) { d += ruta(r, cerrar); });
      if (d) el('path', { d: d, 'class': clase }, m);
    }
    capa(B.urbano, 'm-urbano', true);
    capa(B.verde, 'm-verde', true);
    capa(B.humedal, 'm-humedal', true);
    capa(B.agua, 'm-agua', true);
    capa(B.rios, 'm-rio', false);
    if (B.costa.length) {
      var c0 = B.costa[0], c1 = B.costa[B.costa.length - 1];
      var mar = B.costa.concat([[c1[0], 19.3], [-95.7, 19.3], [-95.7, c0[1]]]);
      el('path', { d: ruta(mar, true), 'class': 'm-mar' }, m);
      el('path', { d: ruta(B.costa, false), 'class': 'm-costa' }, m);
    }
    var dv = { 1: '', 2: '', 3: '', 4: '' };
    B.vias.forEach(function (v) { dv[v.n] += ruta(v.c, false); });
    el('path', { d: dv[1], 'class': 'm-via m-via--1' }, m);
    el('path', { d: dv[2], 'class': 'm-via m-via--2' }, m);
    el('path', { d: dv[3] + dv[4], 'class': 'm-via-borde m-via-borde--3' }, m);
    el('path', { d: dv[4], 'class': 'm-via-borde m-via-borde--4' }, m);
    el('path', { d: dv[3], 'class': 'm-via m-via--3' }, m);
    el('path', { d: dv[4], 'class': 'm-via m-via--4' }, m);

    var gt = this.gRotulos = el('g', { 'class': 'm-rotulos' }, m);
    this.rotulos = B.rotulos.map(function (r, i) {
      el('path', { id: 'rt-' + i, d: ruta(r.c, false) }, defs);
      var t = el('text', { 'class': 'm-rotulo', dy: '0.35em' }, gt);
      var tp = el('textPath', { href: '#rt-' + i, startOffset: '50%', 'text-anchor': 'middle' }, t);
      tp.textContent = r.t;
      return { n: t, largo: r.m, texto: r.t };
    });

    this.circPrec = el('circle', { r: 0, 'class': 'm-precision', visibility: 'hidden' }, m);
    this.capa = el('g', { 'class': 'capa' }, svg);
  };

  Mapa.prototype.tam = function () { var r = this.svg.getBoundingClientRect(); return { w: r.width || 600, h: r.height || 440 }; };
  Mapa.prototype.aPantalla = function (p) { var q = proy(p); return [q[0] * this.s + this.tx, q[1] * this.s + this.ty]; };
  Mapa.prototype.aLonLat = function (x, y) { return desproy((x - this.tx) / this.s, (y - this.ty) / this.s); };
  Mapa.prototype.metrosPorPixel = function () { return 1 / this.s; };

  var MARGEN_M = 900;
  Mapa.prototype.limites = function () {
    var a = [Infinity, Infinity, -Infinity, -Infinity];
    (window.FRACCIONAMIENTOS || []).forEach(function (f) {
      if (!f.ref) return; var q = proy(f.ref);
      a[0] = Math.min(a[0], q[0]); a[1] = Math.min(a[1], q[1]); a[2] = Math.max(a[2], q[0]); a[3] = Math.max(a[3], q[1]);
    });
    return [a[0] - MARGEN_M, a[1] - MARGEN_M, a[2] + MARGEN_M, a[3] + MARGEN_M];
  };
  Mapa.prototype.areaUtil = function () {
    var t = this.tam(), m = (this.o.margen && this.o.margen()) || {}, base = t.w < 600 ? 6 : 48;
    var l = (m.l || 0) + base, r = (m.r || 0) + base, s = (m.t || 0) + base, b = (m.b || 0) + base;
    return { x: l, y: s, w: Math.max(80, t.w - l - r), h: Math.max(80, t.h - s - b) };
  };
  Mapa.prototype.escalaAjuste = function () {
    var b = this.limites(), a = this.areaUtil();
    return Math.min(a.w / (b[2] - b[0]), a.h / (b[3] - b[1]));
  };
  Mapa.prototype.ajustar = function (animar) {
    var b = this.limites(), a = this.areaUtil(), s = this.escalaAjuste();
    this.sAjuste = s; this.enAjuste = true;
    this.irA(s, a.x + a.w / 2 - (b[0] + b[2]) / 2 * s, a.y + a.h / 2 - (b[1] + b[3]) / 2 * s, animar);
  };
  Mapa.prototype.limitarEscala = function (s) { var f = this.sAjuste || s; return Math.max(f * 0.5, Math.min(f * 16, s)); };

  Mapa.prototype.irA = function (s, tx, ty, animar) {
    var self = this;
    if (!animar || reducido) { this.s = s; this.tx = tx; this.ty = ty; return this.pintar(); }
    var s0 = this.s, x0 = this.tx, y0 = this.ty, t0 = performance.now(), dur = 520;
    cancelAnimationFrame(this.raf);
    (function paso(ahora) {
      var k = Math.min(1, (ahora - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      self.s = s0 + (s - s0) * e; self.tx = x0 + (tx - x0) * e; self.ty = y0 + (ty - y0) * e;
      self.pintar();
      if (k < 1) self.raf = requestAnimationFrame(paso);
    })(t0);
  };
  Mapa.prototype.centrarEn = function (p, factor) {
    var a = this.areaUtil(), s = this.limitarEscala((this.sAjuste || this.s) * (factor || 2.6)), q = proy(p);
    this.enAjuste = false;
    this.irA(s, a.x + a.w / 2 - q[0] * s, a.y + a.h / 2 - q[1] * s, true);
  };
  Mapa.prototype.zoom = function (f, cx, cy) {
    var t = this.tam(); if (cx == null) { var a = this.areaUtil(); cx = a.x + a.w / 2; cy = a.y + a.h / 2; }
    var s = this.limitarEscala(this.s * f), k = s / this.s;
    this.enAjuste = false;
    this.irA(s, cx - (cx - this.tx) * k, cy - (cy - this.ty) * k, Math.abs(f - 1) > 0.3);
  };
  Mapa.prototype.mover = function (dx, dy) { this.tx += dx; this.ty += dy; this.enAjuste = false; this.pintar(); };

  Mapa.prototype.pintar = function () {
    var self = this, s = this.s, t = this.tam();
    this.mundo.setAttribute('transform', 'translate(' + this.tx.toFixed(2) + ' ' + this.ty.toFixed(2) + ') scale(' + s.toFixed(6) + ')');
    var fs = 11.5 / s;
    this.gRotulos.setAttribute('font-size', fs.toFixed(2));
    this.gRotulos.setAttribute('stroke-width', (3.2 / s).toFixed(2));
    this.rotulos.forEach(function (r) { r.n.style.display = r.largo * s > r.texto.length * 7 + 40 ? '' : 'none'; });
    if (this.marcador && this.precision > 0) {
      var q0 = proy(this.marcador);
      this.circPrec.setAttribute('cx', q0[0]); this.circPrec.setAttribute('cy', q0[1]); this.circPrec.setAttribute('r', this.precision);
      this.circPrec.setAttribute('visibility', 'visible');
    } else this.circPrec.setAttribute('visibility', 'hidden');
    if (this.o.alCambiar) this.o.alCambiar(this);

    var capa = this.capa, ocupado = [], m = (this.o.margen && this.o.margen()) || {};
    while (capa.firstChild) capa.removeChild(capa.firstChild);
    function libre(x, y, w, h) {
      if (x < (m.l || 0) + 4 || y < (m.t || 0) + 4 || x + w > t.w - (m.r || 0) - 4 || y + h > t.h - (m.b || 0) - 4) return false;
      for (var i = 0; i < ocupado.length; i++) { var o = ocupado[i]; if (x < o[0] + o[2] && x + w > o[0] && y < o[1] + o[3] && y + h > o[1]) return false; }
      ocupado.push([x, y, w, h]); return true;
    }
    if (this.marcador) { var pm = this.aPantalla(this.marcador); ocupado.push([pm[0] - 16, pm[1] - 44, 32, 48]); }
    var F = window.FRACCIONAMIENTOS || [];
    F.forEach(function (f) { if (f.ref) { var q = self.aPantalla(f.ref); ocupado.push([q[0] - 12, q[1] - 30, 24, 32]); } });
    var PIN = 'M0 0 C-2 -7 -11 -12 -11 -21 A11 11 0 1 1 11 -21 C11 -12 2 -7 0 0Z';
    F.forEach(function (f) {
      if (!f.ref) return;
      var p = self.aPantalla(f.ref), sel = self.seleccion === f.id;
      var g = el('g', { 'class': 'm-ref' + (sel ? ' m-ref--sel' : ''), 'data-ref': f.id, transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }, capa);
      if (sel) el('circle', { r: 18, 'class': 'm-ref__pulso' }, g);
      el('ellipse', { rx: 6, ry: 2.4, 'class': 'm-ref__sombra' }, g);
      var pin = el('g', { 'class': 'm-ref__pin', transform: sel ? 'scale(1.3)' : '' }, g);
      el('path', { d: PIN, 'class': 'm-ref__punto' }, pin);
      el('circle', { cx: 0, cy: -21, r: 4.6, 'class': 'm-ref__centro' }, pin);
      var titulo = el('title', {}, g); titulo.textContent = f.nombre + ' · fraccionamiento con cobertura';
      var w = f.nombre.length * 6.9 + 16, h = 22, yc = p[1] - (sel ? 27 : 21);
      var lado = libre(p[0] + 16, yc - h / 2, w, h) ? 1 : (libre(p[0] - 16 - w, yc - h / 2, w, h) ? -1 : 0);
      if (!lado && sel) lado = 1;
      if (lado) {
        var x = lado > 0 ? p[0] + 16 : p[0] - 16 - w;
        var et = el('g', { 'class': 'm-etiqueta-ref' + (sel ? ' sel' : ''), 'data-ref': f.id }, capa);
        el('rect', { x: x, y: yc - h / 2, width: w, height: h, rx: h / 2 }, et);
        var tx = el('text', { x: x + w / 2, y: yc + 4, 'text-anchor': 'middle' }, et); tx.textContent = f.nombre;
      }
    });
    (window.BASE_OSM || {}).lugares && window.BASE_OSM.lugares.forEach(function (l) {
      var p = self.aPantalla(l.c), w = l.nombre.length * (l.tipo === 'localidad' ? 7.2 : 6.6);
      if (libre(p[0] - w / 2, p[1] - 11, w, 16)) {
        var tx = el('text', { x: p[0], y: p[1], 'text-anchor': 'middle', 'class': 'm-lugar m-lugar--' + l.tipo }, capa); tx.textContent = l.nombre;
      }
    });
    if (this.marcador) {
      var q = this.aPantalla(this.marcador), g = el('g', { 'class': 'm-marcador', transform: 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')' }, capa);
      el('ellipse', { rx: 9, ry: 3.5, 'class': 'sombra' }, g);
      el('path', { d: 'M0 0 C-3 -9 -14 -16 -14 -28 A14 14 0 1 1 14 -28 C14 -16 3 -9 0 0Z', 'class': 'pin' }, g);
      el('circle', { cx: 0, cy: -28, r: 5.5, 'class': 'pin-punto' }, g);
    }
    this.pintarEscala(capa, t, m);
  };

  Mapa.prototype.pintarEscala = function (capa, t, m) {
    var mpp = 1 / this.s, pasos = [50, 100, 200, 250, 500, 1000, 2000, 5000], dist = pasos[0];
    for (var i = 0; i < pasos.length; i++) if (pasos[i] / mpp <= 110) dist = pasos[i];
    var w = dist / mpp, x = (m.l || 0) + 16, y = t.h - (m.b || 0) - 18;
    var g = el('g', { 'class': 'm-escala', transform: 'translate(' + x + ' ' + y + ')' }, capa);
    el('path', { d: 'M0 -6 V0 H' + w.toFixed(1) + ' V-6' }, g);
    var tx = el('text', { x: w + 8, y: 0 }, g); tx.textContent = dist >= 1000 ? dist / 1000 + ' km' : dist + ' m';
  };

  Mapa.prototype.ponerMarcador = function (p, centrar, precision) {
    this.marcador = p; this.precision = precision || 0; this.pintar();
    if (centrar) this.centrarEn(p, 3.2);
  };
  Mapa.prototype.quitarMarcador = function () { this.marcador = null; this.precision = 0; this.pintar(); };
  Mapa.prototype.seleccionar = function (id) { this.seleccion = id; this.pintar(); };

  Mapa.prototype.redimensionar = function () {
    var antes = this.sAjuste;
    this.sAjuste = this.escalaAjuste();
    if (this.enAjuste || !antes) this.ajustar(false); else this.pintar();
  };

  Mapa.prototype.eventos = function () {
    var self = this, svg = this.svg, punteros = {}, modo = null, inicio = null, movido = false, pinza = null, objetivo = null;
    function pos(e) { var r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

    svg.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      svg.setPointerCapture(e.pointerId);
      punteros[e.pointerId] = pos(e);
      var ids = Object.keys(punteros);
      if (ids.length === 2) {
        var a = punteros[ids[0]], b = punteros[ids[1]];
        pinza = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: self.s }; modo = 'pinza'; return;
      }
      modo = e.target.closest('.m-marcador') ? 'marcador' : 'mover';
      inicio = pos(e); movido = false; objetivo = e.target;
    });
    svg.addEventListener('pointermove', function (e) {
      if (!(e.pointerId in punteros)) return;
      var p = pos(e), prev = punteros[e.pointerId]; punteros[e.pointerId] = p;
      if (modo === 'pinza') {
        var ids = Object.keys(punteros); if (ids.length < 2) return;
        var a = punteros[ids[0]], b = punteros[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        var s = self.limitarEscala(pinza.s * d / pinza.d), k = s / self.s, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
        self.s = s; self.tx = cx - (cx - self.tx) * k; self.ty = cy - (cy - self.ty) * k; self.enAjuste = false; self.pintar(); return;
      }
      if (!movido && Math.hypot(p[0] - inicio[0], p[1] - inicio[1]) > 5) { movido = true; self.c.classList.add('arrastrando'); }
      if (!movido) return;
      if (modo === 'marcador') { self.marcador = self.aLonLat(p[0], p[1]); self.precision = 0; self.pintar(); }
      else self.mover(p[0] - prev[0], p[1] - prev[1]);
    });
    function fin(e) {
      if (!(e.pointerId in punteros)) return;
      delete punteros[e.pointerId];
      self.c.classList.remove('arrastrando');
      if (modo === 'pinza') { if (!Object.keys(punteros).length) modo = null; return; }
      if (e.type === 'pointercancel') { modo = null; return; }
      var p = pos(e);
      if (modo === 'marcador' && movido) self.avisar(self.marcador, 'arrastre');
      else if (!movido) {
        var ref = objetivo && objetivo.closest && objetivo.closest('[data-ref]');
        if (ref && self.o.alElegirRef) self.o.alElegirRef(ref.getAttribute('data-ref'));
        else { self.marcador = self.aLonLat(p[0], p[1]); self.precision = 0; self.pintar(); self.avisar(self.marcador, 'clic'); }
      }
      modo = null;
    }
    svg.addEventListener('pointerup', fin);
    svg.addEventListener('pointercancel', fin);

    svg.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey) && !self.c.classList.contains('mapa--completo')) {
        if (self.o.pista) self.o.pista('Usa Ctrl + rueda para acercar el mapa');
        return;
      }
      e.preventDefault();
      var p = pos(e); self.zoom(e.deltaY < 0 ? 1.25 : 0.8, p[0], p[1]);
    }, { passive: false });

    this.c.addEventListener('keydown', function (e) {
      if (e.target !== self.c) return;
      var paso = 60, a = self.areaUtil(), k = e.key;
      if (k === 'ArrowLeft') self.mover(paso, 0);
      else if (k === 'ArrowRight') self.mover(-paso, 0);
      else if (k === 'ArrowUp') self.mover(0, paso);
      else if (k === 'ArrowDown') self.mover(0, -paso);
      else if (k === '+' || k === '=') self.zoom(1.4);
      else if (k === '-' || k === '_') self.zoom(1 / 1.4);
      else if (k === '0' || k === 'Home') self.ajustar(true);
      else if (k === 'Enter' || k === ' ') { self.marcador = self.aLonLat(a.x + a.w / 2, a.y + a.h / 2); self.precision = 0; self.pintar(); self.avisar(self.marcador, 'teclado'); }
      else return;
      e.preventDefault();
    });

    var tmr;
    window.addEventListener('resize', function () { clearTimeout(tmr); tmr = setTimeout(function () { self.redimensionar(); }, 120); });
  };

  Mapa.prototype.avisar = function (p, origen) { if (this.o.alMarcar) this.o.alMarcar(p, origen); };

  window.MapaCobertura = { Mapa: Mapa, proy: proy, desproy: desproy };
})();
