/* SmartNav 3D – visor interactivo con desglose de componentes.
   Necesita: three.min.js (r128) y smartnav-data.js cargados antes que este archivo.
   Uso:  <div data-smartnav></div>            -> desglose con el scroll
         <div data-smartnav="slider"></div>   -> desglose con un deslizador (sin scroll) */
(function () {
  'use strict';

  /* ====================== TEXTOS (editables) ====================== */
  var ETAPAS = [
    { t: 'SmartNav', p: 'Gafas que detectan obstáculos con ultrasonido y avisan con una vibración. {accion} para desarmarlas y tocá cualquier pieza para ver qué hace.' },
    { t: 'Se abren las patillas', p: 'Cada patilla es una caja impresa en 3D con una tapa atornillada. Toda la electrónica va escondida adentro.' },
    { t: 'La electrónica', p: 'En una patilla están el ESP32, el motor vibrador y el botón táctil. En la otra, la batería con su cargador y el elevador de tensión.' },
    { t: 'El frente y el sensor', p: 'El sensor ultrasónico va embutido en el puente. Una tira de cobre grabada con láser lo conecta con las dos patillas, sin cables sueltos.' }
  ];
  var GRUPOS = { carcasa: 'Carcasa', sensor: 'Sensor y conexión', control: 'Patilla de control', energia: 'Patilla de energía' };
  /* id: nombre, tipo, descripción, datos [etiqueta, valor] */
  var INFO = {
    frente:      { g: 'carcasa', n: 'Marco frontal', k: 'Pieza impresa en 3D', d: 'Sostiene todo el conjunto. Aloja el sensor ultrasónico a la altura del puente y lleva por detrás la tira de cobre que une las dos patillas.', f: [['Material', 'PLA'], ['Unión', 'Bisagras con tornillo M2']] },
    patilla_esp: { g: 'carcasa', n: 'Patilla de control', k: 'Pieza impresa en 3D', d: 'Guarda la placa con el ESP32, el motor vibrador y el botón táctil. El conector USB-C para programar queda del lado de la bisagra.', f: [['Material', 'PLA']] },
    tapa_esp:    { g: 'carcasa', n: 'Tapa de control', k: 'Pieza impresa en 3D', d: 'Cierra la patilla de control. Tiene la ventana por donde se toca el botón táctil y la inscripción SmartNav en bajo relieve.', f: [['Espesor', '1,6 mm']] },
    patilla_bat: { g: 'carcasa', n: 'Patilla de energía', k: 'Pieza impresa en 3D', d: 'Guarda la batería, el cargador y el elevador de tensión. Tiene una ventana para enchufar el cargador USB-C.', f: [['Material', 'PLA']] },
    tapa_bat:    { g: 'carcasa', n: 'Tapa de energía', k: 'Pieza impresa en 3D', d: 'Cierra la patilla de la batería. Lleva la inscripción SmartNav en bajo relieve.', f: [['Espesor', '1,6 mm']] },
    sensor:      { g: 'sensor', n: 'Sensor ultrasónico HC-SR04', k: 'Sensor de distancia', d: 'Emite un pulso de ultrasonido y mide cuánto tarda en volver el eco. Con ese tiempo se calcula a qué distancia está el obstáculo.', f: [['Frecuencia', '40 kHz'], ['Alcance', '2 cm a 4 m'], ['Alimentación', '5 V'], ['Conexión', 'TRIG → GPIO1 · ECHO → GPIO3']] },
    tira:        { g: 'sensor', n: 'Tira de cobre', k: 'Circuito impreso grabado con láser', d: 'Reemplaza a los cables: lleva la alimentación y las señales del sensor desde el puente hasta las dos patillas.', f: [['Pistas', '5 V · GND · TRIG · ECHO'], ['Tipo', 'Placa de una cara']] },
    placa:       { g: 'control', n: 'Placa SmartNav V4', k: 'Circuito impreso grabado con láser', d: 'Diseñada a medida para entrar en la patilla. Sobre ella van soldados el ESP32 y los componentes que manejan el motor y adaptan la señal del sensor.', f: [['Tamaño', '46,8 × 20,6 mm'], ['Tipo', 'Placa de una cara']] },
    esp32:       { g: 'control', n: 'ESP32-C3 Super Mini', k: 'Microcontrolador', d: 'Es el cerebro de las gafas: dispara el sensor, calcula la distancia y decide cuándo hacer vibrar el motor. Se programa por su conector USB-C.', f: [['Procesador', 'RISC-V de 32 bits, 160 MHz'], ['Conectividad', 'Wi-Fi y Bluetooth LE'], ['Tensión', '3,3 V (entrada de 5 V)']] },
    bd139:       { g: 'control', n: 'Transistor BD139', k: 'Transistor NPN', d: 'Funciona como una llave electrónica. El pin del ESP32 no puede entregar la corriente que pide el motor, así que el transistor la conmuta por él.', f: [['Lo controla', 'GPIO0, a través de R1']] },
    d1:          { g: 'control', n: 'Diodo 1N4007', k: 'Diodo de protección', d: 'Va en paralelo con el motor. Absorbe el pico de tensión que aparece cuando el motor se apaga y así protege al transistor.', f: [] },
    r1:          { g: 'control', n: 'Resistencia R1', k: '1 kΩ', d: 'Limita la corriente que va del ESP32 a la base del transistor.', f: [['Entre', 'GPIO0 y la base del BD139']] },
    r2:          { g: 'control', n: 'Resistencia R2', k: '1 kΩ', d: 'Junto con R3 forma un divisor de tensión: baja la señal ECHO del sensor de 5 V a unos 3,3 V, que es lo que tolera el ESP32.', f: [['Entre', 'ECHO del sensor y GPIO3']] },
    r3:          { g: 'control', n: 'Resistencia R3', k: '2 kΩ', d: 'Es la otra mitad del divisor de tensión de la señal ECHO.', f: [['Entre', 'GPIO3 y GND']] },
    r4:          { g: 'control', n: 'Resistencia R4', k: '22 Ω', d: 'Va en serie con el motor. Como el circuito trabaja a 5 V y el motor es de 3 V, esta resistencia baja la tensión que le llega.', f: [['Entre', '5 V y el motor']] },
    motor:       { g: 'control', n: 'Motor vibrador', k: 'Motor tipo moneda', d: 'Queda apoyado cerca de la sien. Es el aviso: vibra cuando el sensor detecta un obstáculo.', f: [['Tamaño', 'Ø 10 × 2,5 mm'], ['Tensión', '3 V']] },
    ttp223:      { g: 'control', n: 'Botón táctil TTP223', k: 'Sensor táctil capacitivo', d: 'Un botón sin partes móviles: detecta el dedo a través de la ventana de la tapa.', f: [['Conexión', 'GPIO4']] },
    bateria:     { g: 'energia', n: 'Batería de litio', k: 'Batería recargable', d: 'Alimenta todo el sistema. Va en la patilla opuesta a la electrónica para repartir el peso.', f: [['Tensión', '3,7 V']] },
    tp4056:      { g: 'energia', n: 'Cargador TP4056', k: 'Módulo de carga', d: 'Carga la batería de litio desde un cargador USB-C común.', f: [['Entrada', 'USB-C, 5 V']] },
    mt3608:      { g: 'energia', n: 'Elevador MT3608', k: 'Convertidor elevador de tensión', d: 'Sube los 3,7 V de la batería a los 5 V que necesitan el ESP32 y el sensor.', f: [['Salida', '5 V']] }
  };
  var ORDEN = ['frente', 'patilla_esp', 'tapa_esp', 'patilla_bat', 'tapa_bat', 'sensor', 'tira', 'placa', 'esp32', 'bd139', 'd1', 'r1', 'r2', 'r3', 'r4', 'motor', 'ttp223', 'bateria', 'tp4056', 'mt3608'];

  /* ====================== DESGLOSE ======================
     Cada movimiento: [dx, afuera, dz, inicio, fin]  (mm; "afuera" = hacia el costado de su patilla; inicio/fin = tramo del recorrido 0..1) */
  var A = [0.08, 0.36], B = [0.34, 0.66], C = [0.62, 0.95];
  var ATRAS = [-16, 10, 0, C[0], C[1]];              /* las patillas se separan del frente */
  function lado(afuera, w) { return [[0, afuera, 0, w[0], w[1]], ATRAS]; }
  var MOV = {
    frente: [[58, 0, 0, C[0], C[1]]], sensor: [[24, 0, 0, C[0], C[1]]], tira: [[-4, 0, 0, C[0], C[1]]],
    patilla_esp: [ATRAS], patilla_bat: [ATRAS],
    tapa_esp: lado(112, A), ttp223: lado(96, A), tapa_bat: lado(70, A),
    motor: lado(16, B), placa: lado(34, B), r1: lado(53, B), r2: lado(53, B), r3: lado(53, B), r4: lado(53, B), d1: lado(53, B), bd139: lado(53, B), esp32: lado(74, B),
    bateria: lado(18, B), mt3608: lado(34, B), tp4056: lado(50, B)
  };
  var CARCASA = { frente: 1, patilla_esp: 1, patilla_bat: 1, tapa_esp: 1, tapa_bat: 1 };

  function b64(s, w) {
    var b = atob(s), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return w === 'f' ? new Float32Array(u.buffer) : (w === 4 ? new Uint32Array(u.buffer) : new Uint16Array(u.buffer));
  }
  function suave(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function montar(raiz, opc) {
    opc = opc || {};
    var THREE = window.THREE, DATA = window.SMARTNAV_DATA;
    if (!THREE || !DATA) { raiz.textContent = 'SmartNav 3D: falta cargar three.min.js o smartnav-data.js'; return; }
    var conScroll = (opc.modo || raiz.getAttribute('data-smartnav') || 'scroll') !== 'slider';
    raiz.classList.add('snv', conScroll ? 'snv--scroll' : 'snv--slider');

    /* ---------- estructura ---------- */
    var escena = el('div', 'snv-escena'); raiz.appendChild(escena);
    var lienzo = el('canvas', 'snv-lienzo'); lienzo.setAttribute('aria-label', 'Modelo 3D de las gafas SmartNav'); escena.appendChild(lienzo);
    var marcas = el('div'); escena.appendChild(marcas);
    var cajaEtapa = el('div', 'snv-caja snv-etapa'); escena.appendChild(cajaEtapa);
    var panel = el('div', 'snv-caja snv-panel'); escena.appendChild(panel);
    escena.appendChild(el('div', 'snv-ayuda', 'Arrastrá para girar · Tocá una pieza para ver qué es'));
    var rango = null;
    if (!conScroll) {
      var caja = el('label', 'snv-caja snv-desliza', '<span>Armadas</span><input type="range" min="0" max="1000" value="0" aria-label="Desglose"><span>Desglosadas</span>');
      escena.appendChild(caja); rango = caja.querySelector('input');
    }

    /* ---------- escena 3D ---------- */
    var R;
    try { R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true }); }
    catch (e) { cajaEtapa.innerHTML = '<h3>SmartNav</h3><p>Tu navegador no puede mostrar el modelo 3D.</p>'; return; }
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setClearColor(0x000000, 0);
    var S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 5000); cam.up.set(0, 0, 1);
    S.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.8));
    var luz = new THREE.DirectionalLight(0xffffff, 0.7); S.add(luz);
    var c0 = DATA.center, P = {}, mallas = [];
    DATA.parts.forEach(function (d) {
      var g = new THREE.Group(), caja = new THREE.Box3();
      d.m.forEach(function (m) {
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(b64(m.v, 'f'), 3));
        geo.setIndex(new THREE.BufferAttribute(b64(m.i, m.w), 1));
        geo.translate(-c0[0], -c0[1], -c0[2]); geo.computeBoundingBox(); caja.union(geo.boundingBox);
        var mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(m.c[0], m.c[1], m.c[2]), roughness: 0.65, metalness: 0.05, flatShading: true, side: THREE.DoubleSide });
        var malla = new THREE.Mesh(geo, mat); malla.userData.id = d.id; g.add(malla); mallas.push(malla);
      });
      S.add(g);
      P[d.id] = { g: g, centro: caja.getCenter(new THREE.Vector3()), s: d.side === 'L' ? -1 : 1, mov: MOV[d.id] || [] };
    });

    /* ---------- estado ---------- */
    var p = 0, pObj = 0, sel = null, giroU = 0, altU = 0, ancho = 1, alto = 1, pend = false, etapaAct = -1;
    var zoom = parseFloat(raiz.getAttribute('data-snv-zoom')) || 1;
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function colocar() {
      for (var id in P) {
        var o = P[id], x = 0, y = 0, z = 0;
        for (var i = 0; i < o.mov.length; i++) { var m = o.mov[i], k = suave((p - m[3]) / (m[4] - m[3])); x += m[0] * k; y += m[1] * k * o.s; z += m[2] * k; }
        o.g.position.set(x, y, z);
      }
    }
    function camara() {
      var k = suave(p), angosto = ancho < 760;
      var th = 0.60 - 0.12 * k + giroU, ph = Math.max(0.15, Math.min(1.5, 1.20 - 0.38 * k + altU));
      var uw = (angosto ? ancho : Math.max(ancho - 380, ancho * 0.5)) / alto, uh = angosto ? 0.42 : 1;      /* zona libre de paneles */
      var rad = zoom * 1.05 * Math.max((72 + 62 * k) / (0.287 * uh), (152 + 100 * k) / (0.287 * uw));
      var tx = -62 + 14 * k, ty = -22 * k, tz = 2;
      cam.position.set(tx + rad * Math.sin(ph) * Math.cos(th), ty + rad * Math.sin(ph) * Math.sin(th), tz + rad * Math.cos(ph));
      cam.lookAt(tx, ty, tz);
      /* corre el modelo para dejar lugar al panel */
      if (angosto) cam.setViewOffset(ancho, alto, 0, alto * 0.11, ancho, alto); else cam.setViewOffset(ancho, alto, ancho * 0.09, -alto * 0.05, ancho, alto);
      luz.position.copy(cam.position).add(new THREE.Vector3(60, 40, 140));
    }
    var v3 = new THREE.Vector3();
    function ponerMarcas() {
      var op = suave((p - 0.72) / 0.2);
      ORDEN.forEach(function (id) {
        var o = P[id]; if (!o || !o.marca) return;
        v3.copy(o.centro).add(o.g.position).project(cam);
        o.marca.style.transform = 'translate(' + ((v3.x + 1) / 2 * ancho).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * alto).toFixed(1) + 'px)';
        o.marca.style.opacity = id === sel ? 1 : op; o.marca.style.pointerEvents = (op > 0.5 || id === sel) ? 'auto' : 'none';
      });
    }
    function textoEtapa() {
      var n = p < 0.06 ? 0 : p < 0.36 ? 1 : p < 0.66 ? 2 : 3;
      if (n === etapaAct) return; etapaAct = n;
      var pasos = ''; for (var i = 0; i < ETAPAS.length; i++) pasos += '<i' + (i <= n ? ' class="on"' : '') + '></i>';
      cajaEtapa.innerHTML = '<small>' + (n ? 'Paso ' + n + ' de ' + (ETAPAS.length - 1) : 'Proyecto') + '</small><h3>' + ETAPAS[n].t + '</h3><p>' + ETAPAS[n].p.replace('{accion}', conScroll ? 'Seguí bajando' : 'Mové el deslizador') + '</p><div class="snv-pasos">' + pasos + '</div>';
    }
    function materiales() {
      var rayosX = sel && !CARCASA[sel] && p < 0.5;
      mallas.forEach(function (m) {
        var id = m.userData.id, mat = m.material, tr = rayosX && CARCASA[id];
        mat.emissive.setRGB(id === sel ? 0.55 : 0, id === sel ? 0.30 : 0, 0);
        if (mat.transparent !== !!tr) { mat.transparent = !!tr; mat.depthWrite = !tr; mat.needsUpdate = true; }
        mat.opacity = tr ? 0.22 : 1;
      });
    }
    function dibujar() {
      pend = false;
      var d = pObj - p;
      if (Math.abs(d) > 0.0005 && !quieto) { p += d * 0.14; pedir(); } else p = pObj;
      colocar(); camara(); materiales(); textoEtapa(); R.render(S, cam); ponerMarcas();
    }
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(dibujar); } }
    function medir() {
      ancho = escena.clientWidth || 1; alto = escena.clientHeight || 1;
      R.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.updateProjectionMatrix(); pedir();
    }

    /* ---------- panel ---------- */
    function lista() {
      var h = '<header>Componentes</header><div class="snv-cuerpo">', g0 = '';
      ORDEN.forEach(function (id, i) {
        var o = INFO[id]; if (o.g !== g0) { g0 = o.g; h += '<div class="snv-grupo">' + GRUPOS[g0] + '</div>'; }
        h += '<button type="button" class="snv-item" data-id="' + id + '"><span class="snv-num">' + (i + 1) + '</span>' + o.n + '</button>';
      });
      panel.innerHTML = h + '</div>';
    }
    function ficha(id) {
      var o = INFO[id], h = '<header><span class="snv-num">' + (ORDEN.indexOf(id) + 1) + '</span>' + GRUPOS[o.g] + '<button type="button" class="snv-btn" data-id="">← Todos</button></header><div class="snv-cuerpo"><div class="snv-ficha"><div class="snv-tipo">' + o.k + '</div><h4>' + o.n + '</h4><p>' + o.d + '</p>';
      if (o.f.length) { h += '<dl>'; o.f.forEach(function (f) { h += '<dt>' + f[0] + '</dt><dd>' + f[1] + '</dd>'; }); h += '</dl>'; }
      panel.innerHTML = h + '</div></div>';
    }
    function elegir(id) {
      sel = id || null;
      ORDEN.forEach(function (k) { if (P[k] && P[k].marca) P[k].marca.classList.toggle('sel', k === sel); });
      if (sel) ficha(sel); else lista();
      pedir();
    }
    panel.addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) elegir(b.getAttribute('data-id')); });
    ORDEN.forEach(function (id, i) {
      if (!P[id]) return;
      var b = el('button', 'snv-marca', String(i + 1)); b.type = 'button'; b.title = INFO[id].n; b.setAttribute('aria-label', INFO[id].n);
      b.addEventListener('click', function () { elegir(id); }); marcas.appendChild(b); P[id].marca = b;
    });

    /* ---------- interacción ---------- */
    var arr = null, rayo = new THREE.Raycaster(), pt = new THREE.Vector2();
    lienzo.addEventListener('pointerdown', function (e) { arr = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId }; try { lienzo.setPointerCapture(e.pointerId); } catch (_) {} });
    lienzo.addEventListener('pointermove', function (e) {
      if (!arr || e.pointerId !== arr.id) return;
      giroU -= (e.clientX - arr.x) * 0.008; altU = Math.max(-0.9, Math.min(0.5, altU - (e.clientY - arr.y) * 0.006));
      arr.x = e.clientX; arr.y = e.clientY; pedir();
    });
    lienzo.addEventListener('pointercancel', function () { arr = null; });
    lienzo.addEventListener('pointerup', function (e) {
      if (!arr) return; var toque = Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 6; arr = null;
      if (!toque) return;
      var r = lienzo.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      rayo.setFromCamera(pt, cam);
      var h = rayo.intersectObjects(mallas, false).filter(function (x) { return x.object.material.opacity > 0.5; });
      elegir(h.length ? h[0].object.userData.id : '');
    });
    function progreso() {
      if (conScroll) { var r = raiz.getBoundingClientRect(), largo = r.height - window.innerHeight; pObj = largo > 0 ? Math.max(0, Math.min(1, -r.top / largo)) : 0; }
      else pObj = rango.value / 1000;
      pedir();
    }
    if (conScroll) window.addEventListener('scroll', progreso, { passive: true }); else rango.addEventListener('input', progreso);
    window.addEventListener('resize', function () { medir(); progreso(); });
    if (window.ResizeObserver) new ResizeObserver(medir).observe(escena);

    lista(); medir(); progreso(); p = pObj; pedir();
    return { elegir: elegir, desglose: function (v) { pObj = Math.max(0, Math.min(1, v)); if (rango) rango.value = pObj * 1000; pedir(); } };
  }

  window.SmartNav3D = { montar: montar };
  function auto() { Array.prototype.forEach.call(document.querySelectorAll('[data-smartnav]'), function (e) { if (!e.__snv) e.__snv = montar(e) || true; }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
