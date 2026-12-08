
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var on = function (s, ev, fn) { var n = document.querySelector(s); if (n) n.addEventListener(ev, fn); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var body = document.body;
  var params = new URLSearchParams(location.search);
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = window.CONTACTO || {}, TEL = C.whatsapp.numero;
  var FRACC = window.FRACCIONAMIENTOS || [];
  var MENSAJES = {
    hogar: '¡Hola! Me interesa el plan Riviera 200 de Conectared. Quisiera conocer la disponibilidad del servicio para mi hogar en Riviera Veracruzana.',
    negocio: '¡Hola! Me interesa el plan Riviera Comercial de Conectared. Quisiera recibir información y consultar la cobertura para mi negocio en Riviera Veracruzana.',
    general: '¡Hola! Quisiera información sobre el internet de Conectared en Riviera Veracruzana.',
    cobertura: '¡Hola! Me interesa contratar internet en la Riviera Veracruzana y quisiera consultar si tienen cobertura en mi domicilio.'
  };
  var estado = { segmento: 'hogar', zona: null, punto: null, busqueda: null, utm: {} };

  if (params.get('captura') === '1') { body.classList.add('captura'); Array.prototype.forEach.call(document.images, function (i) { i.loading = 'eager'; }); }
  var modoRevision = params.get('revision') === '1' || params.get('panel') === '1';
  if (params.get('pendientes') === '1') body.classList.add('ver-pendientes');
  if (modoRevision) body.classList.add('modo-revision');

  
  var aviso = $('#aviso'), tAviso;
  function avisar(txt) {
    aviso.textContent = txt; aviso.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.hidden = true; }, 3800);
  }

  
  function ponerSegmento(seg, desdeFormulario) {
    if (seg !== 'hogar' && seg !== 'negocio') return;
    estado.segmento = seg;
    body.setAttribute('data-segmento', seg);
    if (!desdeFormulario) { var r = $('input[name="segmento"][value="' + seg + '"]'); if (r) r.checked = true; }
    pintarPlanElegido();
    $$('.solo-negocio').forEach(function (n) { n.hidden = seg !== 'negocio'; });
    ['#f-negocio', '#f-giro'].forEach(function (s) { $(s).required = seg === 'negocio'; });
    actualizarEnlaces();
  }

  function pintarPlanElegido() {
    var pe = $('#plan-elegido'); if (!pe) return;
    var neg = estado.segmento === 'negocio';
    pe.innerHTML = 'Plan de interés: <b>' + (neg ? 'Riviera Comercial · $1,199 al mes' : 'Riviera 200 · $899 con pronto pago') + '</b>' +
      (estado.zona ? '<span class="zona-elegida"><svg class="i" aria-hidden="true"><use href="#i-ubicacion"/></svg>' + estado.zona + '</span>' : '');
  }

  (function () {
    var seg = params.get('segmento');
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (params.get(k)) estado.utm[k] = params.get(k); });
    var camp = (estado.utm.utm_campaign || '').toLowerCase();
    if (!seg && /negocio|comercial/.test(camp)) seg = 'negocio';
    if (!seg && /^#(negocio|negocios|plan-negocio)$/.test(location.hash)) seg = 'negocio';
    ponerSegmento(seg === 'negocio' ? 'negocio' : 'hogar');
    var info = 'Segmento: ' + estado.segmento + (Object.keys(estado.utm).length ? ' · ' + Object.keys(estado.utm).map(function (k) { return k + '=' + estado.utm[k]; }).join(' · ') : ' · sin UTM');
    if ($('#revision-utm')) $('#revision-utm').textContent = info;
  })();

  
  function mensaje(tipo) {
    var t = tipo === 'auto' ? estado.segmento : tipo, m = MENSAJES[t] || MENSAJES.general;
    if (t === 'cobertura') {
      if (estado.busqueda) m += ' Mi fraccionamiento es ' + estado.busqueda + '.';
      return m;
    }
    if (estado.zona && t !== 'general') m += ' Mi fraccionamiento es ' + estado.zona + '.';
    return m;
  }
  function actualizarEnlaces() {
    $$('.js-wa').forEach(function (a) {
      a.href = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(mensaje(a.getAttribute('data-msg') || 'auto'));
      a.target = '_blank'; a.rel = 'noopener';
    });
  }
  
  function aplicarContacto() {
    $$('.js-tg').forEach(function (a) { a.href = C.telegram.url; a.target = '_blank'; a.rel = 'noopener'; a.removeAttribute('aria-disabled'); });
    $$('.js-tel').forEach(function (a) { a.href = 'tel:' + C.telefono.tel; });
    $$('[data-red]').forEach(function (a) {
      var r = (C.redes || []).filter(function (x) { return x.id === a.getAttribute('data-red'); })[0];
      if (r) { a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; }
    });
    $$('[data-horario]').forEach(function (n) {
      n.innerHTML = (C.horario || []).map(function (h) { return '<span class="horario__fila"><b>' + h.dias + '</b> ' + h.horas + '</span>'; }).join('');
    });
  }
  aplicarContacto();
  document.addEventListener('click', function (e) {
    var tg = e.target.closest('.js-tg');
    if (tg && body.classList.contains('captura')) { e.preventDefault(); return; }
    var pend = e.target.closest('.js-pendiente');
    if (pend) { e.preventDefault(); avisar(body.classList.contains('ver-pendientes') ? pend.getAttribute('data-pendiente') : 'Este documento estará disponible próximamente.'); return; }
    var plan = e.target.closest('.js-ir-plan');
    if (plan) {
      ponerSegmento(plan.getAttribute('data-segmento'));
      var art = $(plan.getAttribute('href'));
      if (art) { art.classList.add('resaltado'); setTimeout(function () { art.classList.remove('resaltado'); }, 1800); }
    }
    var sol = e.target.closest('.js-solicitar');
    if (sol) ponerSegmento(sol.getAttribute('data-segmento'));
  });

  
  var enc = $('#encabezado'), nav = $('#nav'), menuBtn = $('#menu-btn');
  function cerrarMenu() {
    nav.classList.remove('abierto'); menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menú'); $('use', menuBtn).setAttribute('href', '#i-menu');
    body.style.overflow = ''; document.documentElement.classList.remove('menu-abierto');
  }
  menuBtn.addEventListener('click', function () {
    var abrir = !nav.classList.contains('abierto');
    if (!abrir) return cerrarMenu();
    nav.classList.add('abierto'); menuBtn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('menu-abierto');
    menuBtn.setAttribute('aria-label', 'Cerrar menú'); $('use', menuBtn).setAttribute('href', '#i-cerrar');
    body.style.overflow = 'hidden';
    var primero = $('a', nav); if (primero) primero.focus();
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (nav.classList.contains('abierto')) { cerrarMenu(); menuBtn.focus(); } salirCompleto(); } });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1024) cerrarMenu(); });
  window.addEventListener('scroll', function () { enc.classList.toggle('con-borde', window.scrollY > 8); }, { passive: true });

  if ('IntersectionObserver' in window) {
    var enlaces = $$('.nav ul a');
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        enlaces.forEach(function (a) { a.classList.toggle('activo', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['planes', 'cobertura', 'hogar', 'negocios', 'preguntas'].forEach(function (id) { io.observe(document.getElementById(id)); });

    var flot = $('#flotante'), fBtn = $('#flotante-btn'), fMenu = $('#flotante-menu');
    function cerrarFlotante() { fMenu.hidden = true; fBtn.setAttribute('aria-expanded', 'false'); flot.classList.remove('abierto'); }
    fBtn.addEventListener('click', function () {
      var abrir = fMenu.hidden; fMenu.hidden = !abrir; fBtn.setAttribute('aria-expanded', abrir ? 'true' : 'false'); flot.classList.toggle('abierto', abrir);
    });
    document.addEventListener('click', function (e) { if (!fMenu.hidden && !e.target.closest('#flotante')) cerrarFlotante(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !fMenu.hidden) { cerrarFlotante(); fBtn.focus(); } });
    fMenu.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarFlotante(); });
    var vis = { hero: true, mapa: false, solicitud: false, pie: false };
    var io2 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { vis[en.target.getAttribute('data-f')] = en.isIntersecting; });
      var ver = !vis.hero && !vis.mapa && !vis.solicitud && !vis.pie;
      flot.classList.toggle('visible', ver);
      if (!ver) cerrarFlotante();
    });
    $('#inicio').setAttribute('data-f', 'hero'); $('#solicitud').setAttribute('data-f', 'solicitud'); $('.pie').setAttribute('data-f', 'pie'); $('.cob').setAttribute('data-f', 'mapa');
    io2.observe($('#inicio')); io2.observe($('#solicitud')); io2.observe($('.pie')); io2.observe($('.cob'));

    if (!reducido && !body.classList.contains('captura')) {
      var io3 = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('visible'); io3.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      $$('.seccion__cabeza, .negocios__cabeza, .plan, .planes__notas, .cob, .collage, .usos, .neg-mosaico, .prioridad, .ilus, .pasos li, .identidad__texto, .mosaico-vz, .acordeon details').forEach(function (n) {
        if (n.getBoundingClientRect().top > window.innerHeight) { n.classList.add('revelar'); io3.observe(n); }
      });
    }
  }

  
  var MC = window.MapaCobertura;
  var res = $('#resultado'), buscar = $('#buscar'), sug = $('#sugerencias'), pista = $('#mapa-pista');
  var mapaEl = $('#mapa'), tPista;

  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function porId(id) { return FRACC.filter(function (f) { return f.id === id; })[0]; }
  function mostrarPista(txt) {
    pista.textContent = txt; pista.classList.remove('oculta');
    clearTimeout(tPista); tPista = setTimeout(function () { pista.classList.add('oculta'); }, 2600);
  }

  var panelCob = $('#cob-panel');
  function margenMapa() {
    var full = mapaEl.classList.contains('mapa--completo'), ancho = window.innerWidth;
    var m = ancho < 1024 ? { l: 8, t: 70, r: 64, b: 64 } : { l: 0, t: 28, r: 64, b: 28 };
    if (!full && ancho >= 1024) m.l = panelCob.offsetWidth + 16;
    return m;
  }
  var mapa = new MC.Mapa(mapaEl, $('#mapa-svg'), {
    alMarcar: function (p, origen) { estado.zona = null; estado.busqueda = null; marcarChip(null); mapa.seleccionar(null); pintarPlanElegido(); consultarPunto(p, origen); },
    alElegirRef: function (id) { elegirFracc(id); },
    pista: mostrarPista,
    margen: margenMapa
  });
  setTimeout(function () { pista.classList.add('oculta'); }, 5000);

  $('#zoom-mas').addEventListener('click', function () { mapa.zoom(1.5); });
  $('#zoom-menos').addEventListener('click', function () { mapa.zoom(1 / 1.5); });
  $('#zoom-reset').addEventListener('click', function () { mapa.ajustar(true); });
  var btnFull = $('#mapa-full');
  function salirCompleto() {
    if (!mapaEl.classList.contains('mapa--completo')) return;
    mapaEl.classList.remove('mapa--completo'); body.style.overflow = '';
    btnFull.setAttribute('aria-label', 'Ampliar mapa'); $('use', btnFull).setAttribute('href', '#i-expandir');
    requestAnimationFrame(function () { mapa.redimensionar(); });
  }
  btnFull.addEventListener('click', function () {
    if (mapaEl.classList.contains('mapa--completo')) return salirCompleto();
    mapaEl.classList.add('mapa--completo'); body.style.overflow = 'hidden';
    btnFull.setAttribute('aria-label', 'Salir de pantalla completa'); $('use', btnFull).setAttribute('href', '#i-contraer');
    requestAnimationFrame(function () { mapa.redimensionar(); mapaEl.focus(); });
  });

  var chips = $('#fracc-chips');
  FRACC.forEach(function (f) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" class="chip" aria-pressed="false" data-id="' + f.id + '">' + f.nombre + '</button>';
    chips.appendChild(li);
  });
  chips.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) elegirFracc(b.getAttribute('data-id')); });
  function marcarChip(id) { $$('.chip', chips).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === id)); }); }

  var activa = -1, opciones = [];
  function coincidencias(q) {
    q = norm(q); if (q.length < 2) return [];
    return FRACC.filter(function (f) { return [f.nombre].concat(f.alias || []).some(function (a) { return norm(a).indexOf(q) !== -1; }); });
  }
  function pintarSugerencias() {
    opciones = coincidencias(buscar.value); activa = -1;
    if (!opciones.length) { sug.hidden = true; buscar.setAttribute('aria-expanded', 'false'); return; }
    sug.innerHTML = opciones.map(function (f, i) {
      return '<li role="option" id="op-' + i + '" data-id="' + f.id + '" aria-selected="false"><svg class="i" aria-hidden="true"><use href="#i-ubicacion"/></svg>' + f.nombre + '<small>Con cobertura</small></li>';
    }).join('');
    sug.hidden = false; buscar.setAttribute('aria-expanded', 'true');
  }
  function cerrarSug() { sug.hidden = true; buscar.setAttribute('aria-expanded', 'false'); buscar.removeAttribute('aria-activedescendant'); }
  buscar.addEventListener('input', pintarSugerencias);
  buscar.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (sug.hidden) pintarSugerencias(); if (!opciones.length) return;
      e.preventDefault(); activa = (activa + (e.key === 'ArrowDown' ? 1 : -1) + opciones.length) % opciones.length;
      $$('li', sug).forEach(function (li, i) { li.setAttribute('aria-selected', String(i === activa)); });
      buscar.setAttribute('aria-activedescendant', 'op-' + activa);
    } else if (e.key === 'Enter') { e.preventDefault(); ejecutarBusqueda(); }
    else if (e.key === 'Escape') cerrarSug();
  });
  sug.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); elegirFracc(li.getAttribute('data-id')); } });
  buscar.addEventListener('blur', function () { setTimeout(cerrarSug, 120); });
  $('#buscar-ir').addEventListener('click', ejecutarBusqueda);

  function ejecutarBusqueda() {
    var q = buscar.value.trim();
    if (activa >= 0 && opciones[activa]) return elegirFracc(opciones[activa].id);
    if (!q) { buscar.focus(); return mostrarResultado('inicial'); }
    var m = coincidencias(q); cerrarSug();
    estado.busqueda = (!m.length && !/\d/.test(q)) ? q.replace(/\s+/g, ' ').replace(/^fracc(ionamiento)?\.?\s+/i, '').slice(0, 60) : null; actualizarEnlaces();
    if (m.length === 1 || (m.length && norm(m[0].nombre) === norm(q))) return elegirFracc(m[0].id);
    mostrarResultado('cargando');
    setTimeout(function () { mostrarResultado(m.length ? 'varias' : 'no-encontrada', { q: q, opciones: m }); }, reducido ? 0 : 700);
  }

  function elegirFracc(id) {
    var f = porId(id); if (!f) return;
    cerrarSug(); buscar.value = f.nombre; estado.zona = f.nombre; estado.busqueda = null; marcarChip(id); actualizarEnlaces();
    zonaSel.value = f.nombre; zonaSel.dispatchEvent(new Event('change')); pintarPlanElegido(); // se conserva en el formulario
    mostrarResultado('cargando');
    setTimeout(function () {
      if (f.ref) { mapa.quitarMarcador(); mapa.seleccionar(id); mapa.centrarEn(f.ref, 3.2); estado.punto = f.ref; }
      else { mapa.seleccionar(null); mapa.quitarMarcador(); estado.punto = null; }
      mostrarResultado('confirmado', { f: f });
    }, reducido ? 0 : 500);
  }

  
  function consultarPunto(p, origen, precisionGps) {
    estado.punto = p; actualizarEnlaces();
    mostrarResultado('cargando');
    setTimeout(function () { mostrarResultado('consultar', { origen: origen, prec: precisionGps }); }, reducido ? 0 : 350);
  }

  $('#mi-ubicacion').addEventListener('click', function () {
    if (!navigator.geolocation) return mostrarResultado('error', { geo: true });
    mostrarResultado('cargando');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var p = [pos.coords.longitude, pos.coords.latitude];
      var lejos = Math.abs(p[0] + 96.06) > 0.25 || Math.abs(p[1] - 19.06) > 0.25;
      if (lejos) return mostrarResultado('lejos');
      estado.zona = null; estado.busqueda = null; marcarChip(null); pintarPlanElegido();
      var prec = pos.coords.accuracy || 0;
      mapa.ponerMarcador(p, true, prec); consultarPunto(p, 'gps', prec);
    }, function () { mostrarResultado('error', { geo: true }); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });

  function icono(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function btnWa(txt, msg) { return '<a class="btn btn--marca btn--sm js-wa" data-msg="' + (msg || 'auto') + '" href="#"><img src="marca/iconos/icono-whatsapp.png" alt="" width="18" height="18">' + (txt || 'WhatsApp') + '</a>'; }
  var BTN_SOL = '<a class="btn btn--linea btn--sm" href="#solicitud" data-accion="solicitud">Que me contacten</a>';

  function mostrarResultado(est, d) {
    d = d || {};
    var h = '', tipo = 'neutro', ic = 'mapa', etq = '', tit = '', txt = '', acc = '', extra = '';
    switch (est) {
      case 'inicial':
        ic = 'buscar'; tit = 'Consulte su cobertura';
        txt = 'Escriba su fraccionamiento, elija uno de la lista o toque el mapa para marcar su domicilio.'; break;
      case 'cargando':
        res.setAttribute('data-estado', est); res.setAttribute('aria-busy', 'true');
        res.innerHTML = '<div class="res res--neutro"><span class="res__icono">' + icono('reloj') + '</span><div><p class="res__estado">Consultando</p><p class="res__titulo">Revisando la zona…</p><div class="esqueleto" style="margin-top:10px;width:90%"></div><div class="esqueleto" style="margin-top:8px;width:60%"></div></div></div>';
        return;
      case 'confirmado':
        var f = d.f || porId('punta-tiburon');
        tipo = 'ok'; ic = 'exito'; etq = 'Con cobertura · ' + f.nombre;
        tit = 'Contamos con cobertura en esta zona.';
        txt = 'Consulte la disponibilidad específica en su domicilio.';
        acc = btnWa('Contratar por WhatsApp') + '<a class="btn btn--linea btn--sm" href="#solicitud" data-accion="solicitud">Solicitar instalación</a>'; break;
      case 'consultar':
        tipo = 'neutro'; ic = 'ubicacion'; etq = d.origen === 'gps' ? 'Su ubicación' : 'Ubicación marcada';
        tit = 'Consulte la disponibilidad del servicio en esta ubicación con uno de nuestros asesores.';
        txt = 'Le confirmamos la cobertura y la factibilidad técnica en su domicilio antes de instalar.';
        acc = btnWa('Consultar por WhatsApp', 'cobertura') + BTN_SOL; break;
      case 'lejos':
        tipo = 'aviso'; ic = 'ubicacion'; etq = 'Fuera del área';
        tit = 'Su ubicación actual está lejos de la Riviera Veracruzana';
        txt = 'Busque su fraccionamiento o marque en el mapa el domicilio donde desea el servicio.'; break;
      case 'no-encontrada':
        ic = 'buscar'; etq = 'Sin resultados';
        tit = '“' + esc(d.q || 'Villa del Mar') + '” no está en la lista de fraccionamientos';
        txt = 'Podríamos tener cobertura en su zona. Consulte la disponibilidad del servicio con uno de nuestros asesores, o marque su domicilio en el mapa.';
        acc = btnWa('Consultar por WhatsApp', 'cobertura') + '<button type="button" class="btn btn--linea btn--sm" data-accion="enfocar-mapa">Marcar en el mapa</button>'; break;
      case 'varias':
        ic = 'buscar'; etq = 'Varias coincidencias'; tit = '¿Cuál de estos es su fraccionamiento?';
        acc = (d.opciones || []).map(function (f) { return '<button type="button" class="chip" data-accion="elegir" data-id="' + f.id + '">' + f.nombre + '</button>'; }).join(''); break;
      case 'error':
        tipo = 'error'; ic = 'error'; etq = 'Error';
        tit = d.geo ? 'No pudimos obtener su ubicación' : 'No pudimos hacer la consulta';
        txt = d.geo ? 'Revise que su navegador tenga permiso de ubicación o marque su domicilio en el mapa.' : 'Revise su conexión e inténtelo de nuevo. También puede escribirnos.';
        acc = '<button type="button" class="btn btn--linea btn--sm" data-accion="' + (d.geo ? 'enfocar-mapa' : 'reintentar') + '">' + icono('refrescar') + (d.geo ? 'Marcar en el mapa' : 'Reintentar') + '</button>' + btnWa(); break;
      case 'solicitud':
        tipo = 'ok'; ic = 'mensaje'; etq = 'Siguiente paso';
        tit = 'Su ubicación ya está en la solicitud';
        txt = 'Complete sus datos en el formulario y le contactamos para confirmar la instalación.';
        acc = '<a class="btn btn--marca btn--sm" href="#solicitud">Ir al formulario</a>' + btnWa('Mejor por WhatsApp'); break;
    }
    res.setAttribute('data-estado', est); res.removeAttribute('aria-busy');
    h = '<div class="res res--' + tipo + '"><span class="res__icono">' + icono(ic) + '</span><div>' +
      (etq ? '<p class="res__estado">' + etq + '</p>' : '') + '<p class="res__titulo">' + tit + '</p>' +
      (txt ? '<p class="res__texto">' + txt + '</p>' : '') + '</div>' +
      (acc ? '<div class="res__acciones">' + acc + '</div>' : '') + extra + '</div>';
    res.innerHTML = h;
    actualizarEnlaces();
  }
  res.addEventListener('click', function (e) {
    var b = e.target.closest('[data-accion]'); if (!b) return;
    var a = b.getAttribute('data-accion');
    if (a === 'enfocar-mapa') { mapaEl.focus(); mostrarPista('Toque el mapa o use Enter para marcar el centro'); }
    else if (a === 'reintentar') { estado.punto ? consultarPunto(estado.punto) : mostrarResultado('inicial'); }
    else if (a === 'elegir') elegirFracc(b.getAttribute('data-id'));
    else if (a === 'solicitud') { llevarAFormulario(); mostrarResultado('solicitud'); }
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  
  var form = $('#formulario'), zonaSel = $('#f-zona'), formEstado = $('#form-estado'), enviar = $('#enviar');
  FRACC.forEach(function (f) { var o = document.createElement('option'); o.value = f.nombre; o.textContent = f.nombre; zonaSel.appendChild(o); });
  (function () { var o = document.createElement('option'); o.value = 'otra'; o.textContent = 'Otro fraccionamiento o zona'; zonaSel.appendChild(o); })();
  zonaSel.addEventListener('change', function () {
    var otra = zonaSel.value === 'otra';
    $('#zona-otra').hidden = !otra; $('#f-zona-otra').required = otra;
    if (!otra) { $('#f-zona-otra').value = ''; $('#e-zona-otra').textContent = ''; $('#f-zona-otra').removeAttribute('aria-invalid'); }
  });
  function ponerMedio() {
    var m = $('input[name="medio"]:checked'), tg = m && m.value === 'telegram';
    $('#campo-telegram').hidden = !tg;
    if (!tg) { $('#f-telegram').value = ''; $('#e-telegram').textContent = ''; $('#f-telegram').removeAttribute('aria-invalid'); }
  }
  $$('input[name="medio"]').forEach(function (r) { r.addEventListener('change', ponerMedio); });
  $$('input[name="segmento"]').forEach(function (r) { r.addEventListener('change', function () { ponerSegmento(r.value, true); }); });

  function llevarAFormulario() {
    if (estado.zona) { zonaSel.value = estado.zona; zonaSel.dispatchEvent(new Event('change')); }
    var ua = $('#ubicacion-adjunta');
    if (estado.punto) {
      $('span', ua).textContent = 'Ubicación del mapa adjunta' + (estado.zona ? ' · ' + estado.zona : '');
      ua.hidden = false;
    }
  }
  $('#quitar-ubicacion').addEventListener('click', function () { $('#ubicacion-adjunta').hidden = true; estado.punto = null; });

  var tel = $('#f-tel');
  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '').slice(0, 10);
    tel.value = [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
  });

  $('#agregar-correo').addEventListener('click', function () {
    var c = $('#campo-correo'), b = $('#agregar-correo'); c.hidden = false; b.setAttribute('aria-expanded', 'true'); b.hidden = true; $('#f-correo').focus();
  });

  var reglas = [
    ['#f-nombre', function (v) { return v.trim().length < 3 ? 'Escriba su nombre completo.' : (/\d/.test(v) ? 'El nombre no debe llevar números.' : ''); }],
    ['#f-tel', function (v) { var d = v.replace(/\D/g, ''); return !d ? 'Escriba su teléfono para poder contactarle.' : (d.length !== 10 ? 'El teléfono debe tener 10 dígitos.' : (/^[01]/.test(d) ? 'Revise el teléfono: no debe iniciar con 0 ni con 1.' : '')); }],
    ['#f-zona', function (v) { return v ? '' : 'Elija su fraccionamiento o zona.'; }],
    ['#f-zona-otra', function (v, n) { return n.required && v.trim().length < 3 ? 'Escriba su zona o calle.' : ''; }],
    ['#f-negocio', function (v, n) { return n.required && v.trim().length < 2 ? 'Escriba el nombre de su negocio.' : ''; }],
    ['#f-giro', function (v, n) { return n.required && !v ? 'Elija el giro de su negocio.' : ''; }],
    ['#f-telegram', function (v) { v = v.trim().replace(/^@/, ''); return v && !/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) ? 'Revise su usuario de Telegram: de 5 a 32 letras, números o guion bajo (puede dejarlo vacío).' : ''; }],
    ['#f-correo', function (v) { return v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Revise su correo; parece incompleto.' : ''; }],
    ['#f-privacidad', function (v, n) { return n.checked ? '' : 'Necesitamos su autorización para contactarle.'; }]
  ];
  function validarCampo(sel) {
    var n = $(sel), r = reglas.filter(function (x) { return x[0] === sel; })[0], err = $('.campo__error', n.closest('.campo'));
    var oculto = n.closest('[hidden]');
    var msg = oculto ? '' : r[1](n.value, n);
    err.textContent = msg;
    if (msg) n.setAttribute('aria-invalid', 'true'); else n.removeAttribute('aria-invalid');
    return msg;
  }
  reglas.forEach(function (r) {
    var n = $(r[0]);
    n.addEventListener('blur', function () { if (n.value || n.type === 'checkbox') validarCampo(r[0]); });
    n.addEventListener(n.tagName === 'SELECT' || n.type === 'checkbox' ? 'change' : 'input', function () { if (n.getAttribute('aria-invalid')) validarCampo(r[0]); });
  });

  function validarTodo() {
    var errores = [];
    reglas.forEach(function (r) { var m = validarCampo(r[0]); if (m) errores.push([r[0], m]); });
    if (errores.length) {
      formEstado.className = 'formulario__estado formulario__estado--resumen'; formEstado.hidden = false;
      formEstado.setAttribute('role', 'alert');
      formEstado.setAttribute('tabindex', '-1');
      formEstado.innerHTML = '<h3>' + icono('advertencia') + 'Revise ' + (errores.length === 1 ? '1 dato' : errores.length + ' datos') + ' antes de enviar</h3>' +
        '<ul class="resumen-errores">' + errores.map(function (e) { return '<li><a href="' + e[0] + '" data-campo="' + e[0] + '">' + esc(e[1]) + '</a></li>'; }).join('') + '</ul>';
      form.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
      formEstado.focus({ preventScroll: true }); // el lector de pantalla anuncia el resumen; cada enlace lleva al campo
    } else { formEstado.hidden = true; formEstado.removeAttribute('role'); }
    return !errores.length;
  }

  function estadoEnviando(on) {
    enviar.classList.toggle('enviando', on); enviar.setAttribute('aria-busy', String(on)); enviar.setAttribute('aria-disabled', String(on));
    $('.btn__texto', enviar).textContent = on ? 'Enviando…' : 'Enviar solicitud';
  }

  function mostrarFinal(tipo) {
    estadoEnviando(false);
    formEstado.hidden = false; formEstado.setAttribute('role', tipo === 'exito' ? 'status' : 'alert');
    if (tipo === 'exito') {
      var nombre = $('#f-nombre').value.trim().split(' ')[0];
      form.classList.add('enviado');
      formEstado.className = 'formulario__estado formulario__estado--exito';
      formEstado.innerHTML = '<h3>' + icono('exito') + (nombre ? '¡Gracias, ' + esc(nombre) + '!' : '¡Gracias!') + '</h3>' +
        '<p>Recibimos su solicitud para <b>' + (estado.segmento === 'negocio' ? 'Riviera Comercial' : 'Riviera 200') + '</b>. Un asesor de Conectared le contactará en horario de atención para confirmar la cobertura en su domicilio.</p>' +
        '<p>Si desea avanzar más rápido, escríbanos por WhatsApp.</p>' +
        '<div class="fila-ctas" style="margin-top:4px">' + btnWa('Escribir por WhatsApp').replace('btn--sm', 'btn--lg') + '<button type="button" class="btn btn--secundario btn--lg" data-accion="nueva">Enviar otra solicitud</button></div>' +
        '<p class="estado-proto">Vista previa: confirmación simulada. No se envió ni se guardó ningún dato.</p>';
      actualizarEnlaces();
    } else {
      form.classList.remove('enviado');
      formEstado.className = 'formulario__estado formulario__estado--error';
      formEstado.innerHTML = '<h3>' + icono('error') + 'No pudimos enviar su solicitud</h3>' +
        '<p>Sus datos siguen aquí. Inténtelo de nuevo en un momento o escríbanos directamente.</p>' +
        '<div class="fila-ctas" style="margin-top:4px"><button type="submit" class="btn btn--marca btn--sm">' + icono('refrescar') + 'Reintentar</button>' + btnWa() + '</div>' +
        '<p class="estado-proto">Vista previa: error simulado para revisión.</p>';
      actualizarEnlaces();
    }
    formEstado.focus && formEstado.setAttribute('tabindex', '-1');
    formEstado.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
  }
  formEstado.addEventListener('click', function (e) {
    var l = e.target.closest('a[data-campo]');
    if (l) { e.preventDefault(); var c = $(l.getAttribute('data-campo')); if (c) { c.scrollIntoView({ block: 'center', behavior: reducido ? 'auto' : 'smooth' }); c.focus({ preventScroll: true }); } return; }
    var b = e.target.closest('[data-accion="nueva"]'); if (!b) return;
    form.reset(); form.classList.remove('enviado'); formEstado.hidden = true; ponerSegmento(estado.segmento);
    $('#ubicacion-adjunta').hidden = true; $('#zona-otra').hidden = true; ponerMedio(); idEnvio = null; enviando = false;
    $('#f-nombre').focus();
  });

  var enviando = false, idEnvio = null;
  function datosFormulario() {
    var v = function (s) { return $(s).value.trim(); };
    var pt = estado.punto || null;
    return {
      id_solicitud: idEnvio, segmento: estado.segmento, plan: estado.segmento === 'negocio' ? 'riviera-comercial' : 'riviera-200',
      nombre: v('#f-nombre'), telefono: $('#f-tel').value.replace(/\D/g, ''), correo: v('#f-correo'),
      medio: ($('input[name="medio"]:checked') || {}).value, telegram_usuario: v('#f-telegram').replace(/^@/, '') ? '@' + v('#f-telegram').replace(/^@/, '') : '',
      zona: zonaSel.value === 'otra' ? 'Otro fraccionamiento o zona' : zonaSel.value, zona_otra: zonaSel.value === 'otra' ? v('#f-zona-otra') : '',
      punto: pt, negocio: v('#f-negocio'), giro: $('#f-giro').value, utm: estado.utm
    };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('#f-web').value) return; // campo trampa: se ignora en silencio
    if (enviando || form.classList.contains('enviado')) return; // evita envíos duplicados (doble toque, Enter repetido)
    if (!validarTodo()) return;
    enviando = true; idEnvio = idEnvio || window.Leads.idSolicitud();
    formEstado.hidden = true; estadoEnviando(true);
    var payload = window.Leads.construirPayload(datosFormulario());
    window.Leads.enviar(payload, { espera: reducido ? 300 : 1400 }).then(function () { enviando = false; mostrarFinal('exito'); },
      function () { enviando = false; mostrarFinal('error'); });
  });

  
  var dlg = $('#aviso-privacidad'), dlgOrigen = null;
  if (dlg) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.js-privacidad'); if (!a) return;
      e.preventDefault(); dlgOrigen = a;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
    function cerrarDlg() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); if (dlgOrigen) dlgOrigen.focus(); }
    $('#priv-cerrar').addEventListener('click', cerrarDlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) cerrarDlg(); }); // clic en el fondo
  }

  
  $$('.acordeon details').forEach(function (d) {
    var s = $('summary', d), c = $('summary ~ div', d), anim = null;
    s.addEventListener('click', function (e) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !c.animate) return; // sin animación: comportamiento nativo
      e.preventDefault();
      if (d.classList.contains('cerrando')) { if (anim) anim.cancel(); anim = null; d.classList.remove('cerrando'); return; } // tocar mientras se cierra = volver a abrir
      if (anim) anim.cancel();
      if (d.open) {
        var h0 = c.offsetHeight; d.classList.add('cerrando');
        anim = c.animate({ height: [h0 + 'px', '0px'], opacity: [1, 0] }, { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
        var an1 = anim; an1.finished.then(function () { d.open = false; d.classList.remove('cerrando'); if (anim === an1) anim = null; }, function () {});
      } else {
        d.open = true;
        var h1 = c.offsetHeight;
        anim = c.animate({ height: ['0px', h1 + 'px'], opacity: [0, 1] }, { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
        var an2 = anim; an2.finished.then(function () { if (anim === an2) anim = null; }, function () {});
      }
    });
  });

  
  var rev = $('#revision'), revBtn = $('#revision-btn');
  if (revBtn) revBtn.hidden = !modoRevision; // el panel no existe para el visitante
  function panel(abrir) { if (!rev) return; rev.hidden = !abrir; revBtn.setAttribute('aria-expanded', String(abrir)); }
  on('#revision-btn', 'click', function () { panel(rev.hidden); });
  on('#revision-cerrar', 'click', function () { panel(false); revBtn.focus(); });
  if ($('#rev-pendientes')) $('#rev-pendientes').checked = body.classList.contains('ver-pendientes');
  on('#rev-pendientes', 'change', function (e) { body.classList.toggle('ver-pendientes', e.target.checked); });

  function demoMapa(est) {
    var demo = { consultar: [-96.0780, 19.0660] };
    if (est === 'confirmado') return elegirFracc('punta-tiburon');
    if (demo[est]) { estado.zona = null; marcarChip(null); mapa.seleccionar(null); mapa.ponerMarcador(demo[est]); mapa.centrarEn(demo[est], 3.2); estado.punto = demo[est]; mostrarResultado(est, { origen: 'clic' }); return; }
    if (est === 'no-encontrada') buscar.value = 'Villa del Mar';
    if (est === 'solicitud') { estado.punto = estado.punto || demo.consultar; mapa.ponerMarcador(estado.punto); llevarAFormulario(); }
    mostrarResultado(est, est === 'no-encontrada' ? { q: 'Villa del Mar' } : {});
  }
  function demoForm(est) {
    form.classList.remove('enviado'); formEstado.hidden = true; estadoEnviando(false);
    $$('.campo__error', form).forEach(function (n) { n.textContent = ''; });
    $$('[aria-invalid]', form).forEach(function (n) { n.removeAttribute('aria-invalid'); });
    if (est === 'inicial') return;
    if (est === 'errores') { $('#f-nombre').value = 'Ana'; $('#f-tel').value = '229 12'; zonaSel.value = ''; validarTodo(); return; }
    $('#f-nombre').value = 'Ana Ejemplo'; $('#f-tel').value = '229 000 0000'; zonaSel.value = 'Punta Tiburón'; $('#f-privacidad').checked = true;
    if (estado.segmento === 'negocio') { $('#f-negocio').value = 'Café Ejemplo'; $('#f-giro').value = 'Restaurante o cafetería'; }
    if (est === 'enviando') estadoEnviando(true); else mostrarFinal(est);
  }
  on('#rev-mapa', 'click', function (e) { var b = e.target.closest('button'); if (b) { demoMapa(b.getAttribute('data-estado')); if (window.innerWidth < 1024) panel(false); $('#cobertura').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' }); } });
  on('#rev-form', 'click', function (e) { var b = e.target.closest('button'); if (b) { demoForm(b.getAttribute('data-estado')); if (window.innerWidth < 1024) panel(false); } });

  
  var raiz = document.documentElement;
  function ponerHero(h) {
    if (!/^[abc]$/.test(h)) return;
    raiz.setAttribute('data-hero', h);
    $$('.hero__foto--' + h + ' img').forEach(function (i) { i.loading = 'eager'; });
    $$('#rev-hero button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-hero') === h)); });
    var u = new URL(location.href); u.searchParams.set('hero', h); history.replaceState(null, '', u);
  }
  on('#rev-hero', 'click', function (e) { var b = e.target.closest('button'); if (b) ponerHero(b.getAttribute('data-hero')); });
  ponerHero(raiz.getAttribute('data-hero') || 'b');

  
  if ('IntersectionObserver' in window && !reducido && !body.classList.contains('captura')) {
    var io4 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return; io4.unobserve(en.target);
        var n = en.target, fin = +n.getAttribute('data-contar'), t0 = performance.now();
        (function paso(t) { var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(fin * e); if (k < 1) requestAnimationFrame(paso); })(t0);
      });
    }, { threshold: .6 });
    $$('[data-contar]').forEach(function (n) { io4.observe(n); });
  }

  
  mostrarResultado('inicial');
  actualizarEnlaces();
  if (params.get('panel') === '1') panel(true);
  if (params.get('mapa')) demoMapa(params.get('mapa'));
  if (params.get('form')) demoForm(params.get('form'));
  if (params.get('menu') === '1') menuBtn.click();
  if (location.hash === '#negocio') { var n = $('#plan-negocio'); if (n) setTimeout(function () { n.scrollIntoView(); }, 50); }
  window.__proto = { mapa: mapa, estado: estado, demoMapa: demoMapa, demoForm: demoForm, ponerHero: ponerHero, consultarPunto: consultarPunto };
})();
