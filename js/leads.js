
(function () {
  'use strict';
  var cfg = (window.CONTACTO && window.CONTACTO.leads) || { modo: 'demo', endpoint: null };

  function idSolicitud() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'sol-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  
  function construirPayload(d) {
    return {
      version: 1,
      id_solicitud: d.id_solicitud,
      creada_en: new Date().toISOString(),
      segmento: d.segmento,                       // 'hogar' | 'negocio'
      plan: d.plan,                               // 'riviera-200' | 'riviera-comercial'
      contacto: {
        nombre: d.nombre,
        telefono: d.telefono,                     // 10 dígitos, sin espacios
        correo: d.correo || null,
        medio_preferido: d.medio,                 // 'whatsapp' | 'telegram' | 'llamada'
        telegram_usuario: d.telegram_usuario || null
      },
      ubicacion: {
        fraccionamiento: d.zona,                  // nombre de la lista, o 'Otro fraccionamiento o zona'
        zona_texto: d.zona_otra || null,
        punto_mapa: d.punto || null               // [lon, lat] si la persona marcó el mapa
      },
      negocio: d.segmento === 'negocio' ? { nombre: d.negocio, giro: d.giro } : null,
      consentimiento: { aviso_privacidad: true, aceptado_en: new Date().toISOString(), version_aviso: null },
      origen: { utm: d.utm || {}, pagina: 'landing-riviera' }
    };
  }

  
  function enviar(payload, opciones) {
    opciones = opciones || {};
    if (cfg.modo === 'demo' || !cfg.endpoint) {
      return new Promise(function (ok) { setTimeout(function () { ok({ ok: true, demo: true, id_solicitud: payload.id_solicitud }); }, opciones.espera || 1400); });
    }
    return fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': payload.id_solicitud },
      body: JSON.stringify(payload)
    }).then(function (r) { if (!r.ok) throw new Error('http-' + r.status); return r.json(); });
  }

  window.Leads = { modo: cfg.modo, idSolicitud: idSolicitud, construirPayload: construirPayload, enviar: enviar };
})();
