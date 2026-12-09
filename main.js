/**
 * SMARTNAV // MAIN.JS
 * High-Performance Interactive Controller (60/144 FPS)
 * - Continuous Single-Page Scroll Choreography (Zero Blur Bugs)
 * - Interactive Cursor-Tracking Open Eye Intro -> Fluid Iris Zoom
 * - Scroll-End Reverse Contraction -> Closed Resting Eye -> Reopen on Click/Space
 * - Subtle Organic Vector Eyes Background Pattern
 * - Stylized Fixed Sidebar & Responsive Mobile Drawer
 * - Three.js Procedural 3D Glasses Viewer (Mouse & Touch)
 * - Canvas 2D Simulator with Fixed-Size Fluid Haptic Feedback Card
 */

document.addEventListener('DOMContentLoaded', () => {
  initAmbientEyesPattern();
  initEyePortalController();
  initContinuousScrollAndSidebar();
  initThreeJsViewer();
  initSimulator2D();
  initVisionTabs();
  initTelemetryLiveTicker();
});

/* ==========================================================================
   0. PATRÓN SUTIL DE OJOS VECTORIALES ORGÁNICOS EN FONDO LISO
   ========================================================================== */
function initAmbientEyesPattern() {
  const container = document.getElementById('ambient-eyes-bg');
  if (!container) return;

  const eyeCount = 12;
  const fragment = document.createDocumentFragment();
  const eyes = [];

  for (let i = 0; i < eyeCount; i++) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 120 72');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('class', 'bg-vector-eye');

    svg.innerHTML = `
      <path class="bg-eye-contour-open" d="M 10 36 C 34 10 86 10 110 36 C 86 62 34 62 10 36 Z"
            stroke="#D5C4AD" stroke-width="1.8" fill="rgba(230, 215, 196, 0.14)" stroke-linejoin="round"/>
      <g class="bg-eye-iris-group">
        <circle cx="60" cy="36" r="15" stroke="#D5C4AD" stroke-width="1.5" fill="rgba(230, 215, 196, 0.28)"/>
        <circle cx="60" cy="36" r="6.5" fill="#D5C4AD"/>
      </g>
      <path class="bg-eye-slit" d="M 12 36 C 36 46 84 46 108 36"
            stroke="#D5C4AD" stroke-width="2" stroke-linecap="round"/>
    `;

    fragment.appendChild(svg);
    eyes.push(svg);
  }

  container.appendChild(fragment);

  // Apertura y cierre orgánico escalonado
  eyes.forEach((eyeEl, idx) => {
    const scheduleBlink = (initialDelay) => {
      const wait = initialDelay ?? (2600 + Math.random() * 5200);
      setTimeout(() => {
        eyeEl.classList.add('is-closed');
        const closedDuration = 420 + Math.random() * 520;
        setTimeout(() => {
          eyeEl.classList.remove('is-closed');
          scheduleBlink();
        }, closedDuration);
      }, wait);
    };
    scheduleBlink(800 + idx * 450 + Math.random() * 1400);
  });
}

/* ==========================================================================
   1. INTRO & OUTRO INTERACTIVO: OJO CENTRAL (CURSOR TRACKING + IRIS ZOOM + CIERRE)
   ========================================================================== */
function initEyePortalController() {
  const curtain = document.getElementById('intro-eye-curtain');
  const eyeStage = document.getElementById('intro-eye-stage');
  const eyeGaze = document.getElementById('intro-eye-gaze');
  const upperLid = document.getElementById('intro-upper-lid');
  const lowerLid = document.getElementById('intro-lower-lid');
  const irisZoomCircle = document.getElementById('intro-iris-zoom-circle');
  const introContainer = document.getElementById('intro-container');
  const skipBtn = document.getElementById('intro-skip-btn');
  const badgeText = document.getElementById('intro-badge-text');
  const headline = document.getElementById('intro-headline');
  const sub = document.getElementById('intro-sub');
  const btnLabel = document.getElementById('intro-btn-label');
  const pageDeck = document.getElementById('viewport-deck');

  if (!curtain || !eyeStage || !eyeGaze) return;

  const OPEN_UPPER = 'M 20 170 Q 270 15 520 170 L 520 0 L 20 0 Z';
  const OPEN_LOWER = 'M 20 170 Q 270 325 520 170 L 520 340 L 20 340 Z';
  const CLOSED_UPPER = 'M 20 170 Q 270 170 520 170 L 520 0 L 20 0 Z';
  const CLOSED_LOWER = 'M 20 170 Q 270 170 520 170 L 520 340 L 20 340 Z';

  // States: 'intro-open' | 'entering' | 'active-page' | 'closing' | 'outro-closed'
  let portalState = 'intro-open';
  let lastUnlockTime = 0;
  let outroArmed = false;

  // High-FPS cursor tracking state (delta-time exponential damping)
  let targetNormX = 0;
  let targetNormY = 0;
  let currentX = 0;
  let currentY = 0;
  let currentStageRotX = 0;
  let currentStageRotY = 0;
  let lastFrameTime = performance.now();

  // Subtle organic micro-blink while eye is open & waiting
  let blinkTimer = null;
  function scheduleIdleBlink() {
    if (blinkTimer) clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (portalState !== 'intro-open' || !upperLid || !lowerLid) return;
      if (typeof gsap !== 'undefined') {
        const blinkTl = gsap.timeline({ onComplete: scheduleIdleBlink });
        blinkTl
          .to(upperLid, { attr: { d: CLOSED_UPPER }, duration: 0.14, ease: 'power2.in' }, 0)
          .to(lowerLid, { attr: { d: CLOSED_LOWER }, duration: 0.14, ease: 'power2.in' }, 0)
          .to(upperLid, { attr: { d: OPEN_UPPER }, duration: 0.24, ease: 'power2.out' }, 0.16)
          .to(lowerLid, { attr: { d: OPEN_LOWER }, duration: 0.24, ease: 'power2.out' }, 0.16);
      } else {
        scheduleIdleBlink();
      }
    }, 3400 + Math.random() * 2800);
  }
  scheduleIdleBlink();

  // Mouse & Touch tracking on intro curtain
  function updateTargetFromPointer(clientX, clientY) {
    if (portalState !== 'intro-open') return;
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    targetNormX = Math.max(-1, Math.min(1, ((clientX / vw) - 0.5) * 2));
    targetNormY = Math.max(-1, Math.min(1, ((clientY / vh) - 0.5) * 2));
  }

  window.addEventListener('mousemove', (e) => {
    updateTargetFromPointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (portalState === 'intro-open' && e.touches.length > 0) {
      updateTargetFromPointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  function animateGaze(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (portalState === 'intro-open') {
      const damping = 1 - Math.exp(-10 * dt);
      const goalX = targetNormX * 19;
      const goalY = targetNormY * 11;
      currentX += (goalX - currentX) * damping;
      currentY += (goalY - currentY) * damping;

      const goalStageX = targetNormX * 6;
      const goalStageY = targetNormY * 4;
      currentStageRotX += (goalStageX - currentStageRotX) * damping;
      currentStageRotY += (goalStageY - currentStageRotY) * damping;

      eyeGaze.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      eyeStage.style.transform = `translate3d(${currentStageRotX.toFixed(2)}px, ${currentStageRotY.toFixed(2)}px, 0)`;
    }
    requestAnimationFrame(animateGaze);
  }
  requestAnimationFrame(animateGaze);

  // Set intro texts cleanly depending on mode
  function setCurtainCopy(mode) {
    if (mode === 'intro') {
      if (badgeText) badgeText.textContent = 'SMARTNAV · SENSORY ANTICIPATION';
      if (headline) headline.textContent = 'La visión comienza con la anticipación.';
      if (sub) sub.textContent = 'Mueve el cursor · Haz clic en el ojo o presiona Espacio para entrar';
      if (btnLabel) btnLabel.textContent = 'ENTRAR A SMARTNAV';
    } else {
      if (badgeText) badgeText.textContent = 'SMARTNAV · CICLO COMPLETADO';
      if (headline) headline.textContent = 'Visión en reposo.';
      if (sub) sub.textContent = 'Haz clic en el ojo o presiona Espacio para reabrir la experiencia';
      if (btnLabel) btnLabel.textContent = 'REABRIR SMARTNAV';
    }
  }

  // Fluid Zoom-Through-Iris Entrance (from intro-open OR outro-closed)
  function enterThroughIris() {
    if (portalState !== 'intro-open' && portalState !== 'outro-closed') return;
    const wasClosed = portalState === 'outro-closed';
    portalState = 'entering';
    if (blinkTimer) clearTimeout(blinkTimer);

    // Ensure scroll is at top before revealing Hero
    window.scrollTo({ top: 0, behavior: 'instant' });
    outroArmed = false;

    const completeEntry = () => {
      portalState = 'active-page';
      lastUnlockTime = performance.now();
      document.body.classList.remove('intro-locked');
      curtain.classList.add('is-hidden');
      if (pageDeck) {
        pageDeck.style.transform = '';
        pageDeck.style.opacity = '';
      }
      triggerHeroReveal();
    };

    if (typeof gsap === 'undefined') {
      completeEntry();
      return;
    }

    gsap.killTweensOf([curtain, eyeStage, eyeGaze, upperLid, lowerLid, irisZoomCircle, introContainer, pageDeck]);

    // Calculate exact scale needed to cover entire viewport diagonally
    const maxDim = Math.hypot(window.innerWidth, window.innerHeight);
    const targetScale = Math.ceil((maxDim / 24) * 1.3);

    const tl = gsap.timeline({ onComplete: completeEntry });
    const zoomStart = wasClosed ? 0.45 : 0.05;

    if (wasClosed) {
      setCurtainCopy('intro');
      tl.to(upperLid, { attr: { d: OPEN_UPPER }, duration: 0.45, ease: 'power3.out' }, 0)
        .to(lowerLid, { attr: { d: OPEN_LOWER }, duration: 0.45, ease: 'power3.out' }, 0);
    }

    // Recenter gaze & stage before diving through pupil
    tl.to(eyeGaze, { x: 0, y: 0, duration: 0.28, ease: 'power2.out' }, zoomStart)
      .to(eyeStage, {
        x: 0,
        y: 0,
        scale: 3.8,
        opacity: 0.15,
        transformOrigin: '50% 50%',
        duration: 0.85,
        ease: 'power3.in'
      }, zoomStart + 0.04)
      .fromTo(irisZoomCircle,
        { scale: 0, opacity: 1 },
        { scale: targetScale, opacity: 1, duration: 0.92, ease: 'power4.inOut' },
        zoomStart + 0.04
      )
      .to(introContainer, {
        opacity: 0,
        duration: 0.45,
        ease: 'power2.out'
      }, zoomStart + 0.18)
      .to(curtain, {
        opacity: 0,
        duration: 0.35,
        ease: 'power2.out'
      }, zoomStart + 0.72);
  }

  // Reverse Contraction at Bottom of Page -> Eye Closes and Rests
  function triggerOutroClose() {
    if (portalState !== 'active-page') return;
    portalState = 'closing';
    document.body.classList.add('intro-locked');

    setCurtainCopy('outro');
    curtain.classList.remove('is-hidden');

    const finishClose = () => {
      portalState = 'outro-closed';
    };

    if (typeof gsap === 'undefined') {
      curtain.style.opacity = '1';
      if (upperLid) upperLid.setAttribute('d', CLOSED_UPPER);
      if (lowerLid) lowerLid.setAttribute('d', CLOSED_LOWER);
      finishClose();
      return;
    }

    gsap.killTweensOf([curtain, eyeStage, eyeGaze, upperLid, lowerLid, irisZoomCircle, introContainer, pageDeck]);

    const maxDim = Math.hypot(window.innerWidth, window.innerHeight);
    const startScale = Math.ceil((maxDim / 24) * 1.3);

    // Prepare open eye zoomed-in ready to contract back into view
    gsap.set(curtain, { opacity: 1 });
    gsap.set(introContainer, { opacity: 1 });
    gsap.set(eyeGaze, { x: 0, y: 0 });
    gsap.set(upperLid, { attr: { d: OPEN_UPPER } });
    gsap.set(lowerLid, { attr: { d: OPEN_LOWER } });
    gsap.set(eyeStage, { scale: 3.6, opacity: 0.15, x: 0, y: 0 });
    gsap.set(irisZoomCircle, { scale: startScale, opacity: 1 });

    const tl = gsap.timeline({ onComplete: finishClose });

    tl.to(pageDeck, {
      scale: 0.92,
      opacity: 0.2,
      duration: 0.55,
      ease: 'power3.in'
    }, 0)
      .to(irisZoomCircle, {
        scale: 0,
        duration: 0.85,
        ease: 'power3.inOut'
      }, 0.05)
      .to(eyeStage, {
        scale: 1,
        opacity: 1,
        duration: 0.85,
        ease: 'power3.out'
      }, 0.1)
      // Cierre completo del ojo central para quedar en reposo
      .to(upperLid, {
        attr: { d: CLOSED_UPPER },
        duration: 0.65,
        ease: 'power3.inOut'
      }, 0.72)
      .to(lowerLid, {
        attr: { d: CLOSED_LOWER },
        duration: 0.65,
        ease: 'power3.inOut'
      }, 0.72);
  }

  // Click / Tap / Keyboard interactions on curtain
  if (skipBtn) {
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      enterThroughIris();
    });
  }

  curtain.addEventListener('click', () => {
    enterThroughIris();
  });

  eyeStage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      enterThroughIris();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (portalState === 'intro-open' || portalState === 'outro-closed') {
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        enterThroughIris();
      }
    }
  });

  // Scroll-end detector for Outro Contraction
  let scrollCheckPending = false;
  window.addEventListener('scroll', () => {
    if (portalState !== 'active-page') return;
    if (performance.now() - lastUnlockTime < 900) return;

    if (!scrollCheckPending) {
      scrollCheckPending = true;
      requestAnimationFrame(() => {
        scrollCheckPending = false;
        if (portalState !== 'active-page') return;

        const scrollY = window.scrollY || window.pageYOffset;
        const viewportH = window.innerHeight;
        const docH = document.documentElement.scrollHeight;
        const maxScroll = Math.max(1, docH - viewportH);
        const progress = scrollY / maxScroll;

        if (progress > 0.72) {
          outroArmed = true;
        }

        // Trigger when user reaches the very bottom of the entire document
        if (outroArmed && (scrollY + viewportH >= docH - 6)) {
          triggerOutroClose();
        }
      });
    }
  }, { passive: true });
}

function triggerHeroReveal() {
  const hero = document.getElementById('scene-hero');
  if (!hero) return;
  hero.classList.add('scene-in-view');

  if (typeof gsap !== 'undefined') {
    const items = hero.querySelectorAll('.reveal-item');
    gsap.fromTo(items,
      { opacity: 0, y: 28 },
      { opacity: 1, y: 0, stagger: 0.07, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
    );
  }
}

/* ==========================================================================
   2. TELEMETRÍA EN VIVO (HERO)
   ========================================================================== */
let telemetryInterval = null;
function initTelemetryLiveTicker() {
  if (telemetryInterval) clearInterval(telemetryInterval);
  const latVal = document.getElementById('telemetry-lat-val');
  const sparkBars = document.querySelectorAll('#telemetry-sparkline .spark-bar');
  const echoPill = document.getElementById('radar-live-echo-pill');

  if (!latVal) return;

  const latencies = ['3.4 ms', '3.2 ms', '3.6 ms', '3.3 ms', '3.7 ms', '3.1 ms', '3.5 ms'];
  const echoMessages = [
    'ECO ACTIVO · 2 OBJETOS',
    'BARRIDO 120° · SINCRONIZADO',
    'PULSO L/R · CALIBRADO'
  ];
  let idx = 0;

  telemetryInterval = setInterval(() => {
    idx = (idx + 1) % latencies.length;
    latVal.textContent = latencies[idx];

    if (echoPill && idx % 2 === 0) {
      echoPill.textContent = echoMessages[(idx / 2) % echoMessages.length];
    }

    if (sparkBars.length > 0) {
      sparkBars.forEach(bar => {
        const h = Math.floor(Math.random() * 44 + 42);
        bar.style.height = `${h}%`;
        bar.classList.remove('active');
      });
      const activeBar = sparkBars[Math.floor(Math.random() * sparkBars.length)];
      if (activeBar) activeBar.classList.add('active');
    }
  }, 1500);
}

/* ==========================================================================
   3. SCROLL CONTINUO, SIDEBAR FIJA, MENÚ MÓVIL Y COREOGRAFÍA DE SECCIONES
   ========================================================================== */
function initContinuousScrollAndSidebar() {
  const scenes = Array.from(document.querySelectorAll('.slide-scene'));
  const sidebarItems = Array.from(document.querySelectorAll('.sidebar-nav-item'));
  const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));
  const sidebarLogoBtn = document.getElementById('sidebar-logo-btn');
  const mobileLogoBtn = document.getElementById('mobile-logo-btn');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileActiveLabel = document.getElementById('mobile-active-label');
  const progressFill = document.getElementById('sidebar-progress-fill');
  const progressPct = document.getElementById('sidebar-progress-pct');

  function closeMobileDrawer() {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (mobileMenuToggle) mobileMenuToggle.setAttribute('aria-expanded', 'false');
  }

  function smoothScrollToTarget(selector) {
    closeMobileDrawer();
    if (!selector || selector === '#scene-hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.querySelector(selector);
    if (!el) return;

    const mobileOffset = window.innerWidth <= 960 ? 64 : 0;
    const top = el.getBoundingClientRect().top + window.scrollY - mobileOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  // Logo SmartNav "S" -> Smooth scroll al inicio (#scene-hero)
  if (sidebarLogoBtn) {
    sidebarLogoBtn.addEventListener('click', () => smoothScrollToTarget('#scene-hero'));
  }
  if (mobileLogoBtn) {
    mobileLogoBtn.addEventListener('click', () => smoothScrollToTarget('#scene-hero'));
  }

  // Sidebar items
  sidebarItems.forEach(btn => {
    btn.addEventListener('click', () => {
      smoothScrollToTarget(btn.getAttribute('data-target'));
    });
  });

  // Mobile drawer items
  mobileLinks.forEach(btn => {
    btn.addEventListener('click', () => {
      smoothScrollToTarget(btn.getAttribute('data-target'));
    });
  });

  // Hero & internal CTA links
  document.querySelectorAll('[data-scroll-target]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      smoothScrollToTarget(link.getAttribute('data-scroll-target'));
    });
  });

  // Mobile Hamburger Toggle
  if (mobileMenuToggle && mobileDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Set Active Navigation State
  function setActiveScene(index) {
    sidebarItems.forEach((item, i) => item.classList.toggle('active', i === index));
    mobileLinks.forEach((item, i) => item.classList.toggle('active', i === index));
    const activeScene = scenes[index];
    if (mobileActiveLabel && activeScene) {
      mobileActiveLabel.textContent = activeScene.getAttribute('data-scene-label') || `0${index + 1}`;
    }
  }

  // Choreographed Section Reveals on Scroll (GPU transform + opacity only, ZERO blur)
  const revealedScenes = new Set(['scene-hero']);
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const sec = entry.target;
          sec.classList.add('scene-in-view');
          if (!revealedScenes.has(sec.id)) {
            revealedScenes.add(sec.id);
            if (typeof gsap !== 'undefined') {
              const items = sec.querySelectorAll('.reveal-item');
              if (items.length > 0) {
                gsap.fromTo(items,
                  { opacity: 0, y: 30, scale: 0.985 },
                  {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    stagger: 0.07,
                    duration: 0.78,
                    ease: 'power3.out',
                    clearProps: 'transform'
                  }
                );
              }
            }
          }
        }
      });
    }, { threshold: 0.16 });

    scenes.forEach(sec => revealObserver.observe(sec));
  }

  // Scroll Progress + Active Section Sync via rAF
  let scrollRafPending = false;
  function updateScrollState() {
    scrollRafPending = false;
    const scrollY = window.scrollY || window.pageYOffset;
    const vh = window.innerHeight || 1;
    const docH = document.documentElement.scrollHeight;
    const maxScroll = Math.max(1, docH - vh);
    const ratio = Math.max(0, Math.min(1, scrollY / maxScroll));

    if (progressFill) {
      progressFill.style.transform = `scaleX(${Math.max(0.04, ratio).toFixed(4)})`;
    }
    if (progressPct) {
      progressPct.textContent = `${Math.round(ratio * 100)}%`;
    }

    // Active section based on viewport center
    const focusLine = scrollY + vh * 0.42;
    let activeIdx = 0;
    scenes.forEach((sec, idx) => {
      if (focusLine >= sec.offsetTop) {
        activeIdx = idx;
      }
    });
    setActiveScene(activeIdx);
  }

  window.addEventListener('scroll', () => {
    if (!scrollRafPending) {
      scrollRafPending = true;
      requestAnimationFrame(updateScrollState);
    }
  }, { passive: true });
  updateScrollState();
}

/* ==========================================================================
   4. THREE.JS 3D GLASSES VIEWER (Mouse + Touch + Hotspot/Card Sync)
   ========================================================================== */
function initThreeJsViewer() {
  const container = document.getElementById('canvas-3d-glasses');
  if (!container) return;

  if (typeof THREE === 'undefined') {
    renderCanvas3DFallback(container);
    return;
  }

  const width = container.clientWidth || 600;
  const height = container.clientHeight || 480;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xE6D7C4);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.set(0, 0.35, 4.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Studio Lighting
  scene.add(new THREE.AmbientLight(0xFFFFFF, 1.4));

  const dirLight1 = new THREE.DirectionalLight(0xF4ECE1, 1.6);
  dirLight1.position.set(4, 5, 4);
  dirLight1.castShadow = true;
  scene.add(dirLight1);

  const dirLight2 = new THREE.DirectionalLight(0xD5C4AD, 0.85);
  dirLight2.position.set(-4, -2, -2);
  scene.add(dirLight2);

  const dirLight3 = new THREE.DirectionalLight(0x212842, 0.45);
  dirLight3.position.set(2, -3, 3);
  scene.add(dirLight3);

  const glassesGroup = new THREE.Group();
  scene.add(glassesGroup);

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x212842,
    roughness: 0.22,
    metalness: 0.85
  });

  const beigeAccentMat = new THREE.MeshStandardMaterial({
    color: 0xD5C4AD,
    roughness: 0.25,
    metalness: 0.92
  });

  const lensMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x161C2E,
    transparent: true,
    opacity: 0.46,
    roughness: 0.08,
    metalness: 0.2,
    transmission: 0.68,
    ior: 1.52
  });

  const sensorMaterial = new THREE.MeshStandardMaterial({
    color: 0x212842,
    emissive: 0xE6D7C4,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.9
  });

  // Lenses & Rims
  const lensRadiusX = 0.54;
  const lensRadiusY = 0.45;
  const lensGeo = new THREE.CylinderGeometry(lensRadiusX, lensRadiusX, 0.04, 32);
  lensGeo.scale(1, 0.1, lensRadiusY / lensRadiusX);

  const leftLens = new THREE.Mesh(lensGeo, lensMaterial);
  leftLens.rotation.x = Math.PI / 2;
  leftLens.position.set(-0.7, 0, 0);
  glassesGroup.add(leftLens);

  const leftRimGeo = new THREE.TorusGeometry(lensRadiusX, 0.04, 16, 42);
  leftRimGeo.scale(1, lensRadiusY / lensRadiusX, 1);
  const leftRim = new THREE.Mesh(leftRimGeo, frameMaterial);
  leftRim.position.set(-0.7, 0, 0);
  glassesGroup.add(leftRim);

  const rightLens = new THREE.Mesh(lensGeo, lensMaterial);
  rightLens.rotation.x = Math.PI / 2;
  rightLens.position.set(0.7, 0, 0);
  glassesGroup.add(rightLens);

  const rightRim = new THREE.Mesh(leftRimGeo, frameMaterial);
  rightRim.position.set(0.7, 0, 0);
  glassesGroup.add(rightRim);

  // Titanium Arch Bridge
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.25, 0.08, 0),
    new THREE.Vector3(0, 0.17, 0.02),
    new THREE.Vector3(0.25, 0.08, 0)
  ]);
  const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 20, 0.034, 12, false);
  glassesGroup.add(new THREE.Mesh(bridgeGeo, beigeAccentMat));

  // Ultrasonic Sensors in Bridge
  const sensorGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.065, 18);
  sensorGeo.rotateX(Math.PI / 2);

  const sensorL = new THREE.Mesh(sensorGeo, sensorMaterial);
  sensorL.position.set(-0.16, 0.12, 0.04);
  glassesGroup.add(sensorL);

  const sensorR = new THREE.Mesh(sensorGeo, sensorMaterial);
  sensorR.position.set(0.16, 0.12, 0.04);
  glassesGroup.add(sensorR);

  // Temples & Haptic Actuators
  const templeCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.25, 0.08, 0),
    new THREE.Vector3(-1.28, 0.06, -0.6),
    new THREE.Vector3(-1.26, -0.04, -1.5)
  ]);
  glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurveL, 24, 0.036, 12, false), frameMaterial));

  const hapticGeo = new THREE.BoxGeometry(0.065, 0.085, 0.24);
  const leftHaptic = new THREE.Mesh(hapticGeo, beigeAccentMat);
  leftHaptic.position.set(-1.27, 0.02, -0.9);
  glassesGroup.add(leftHaptic);

  const templeCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.25, 0.08, 0),
    new THREE.Vector3(1.28, 0.06, -0.6),
    new THREE.Vector3(1.26, -0.04, -1.5)
  ]);
  glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurveR, 24, 0.036, 12, false), frameMaterial));

  const rightHaptic = new THREE.Mesh(hapticGeo, beigeAccentMat);
  rightHaptic.position.set(1.27, 0.02, -0.9);
  glassesGroup.add(rightHaptic);

  // Radiant Echo Radar Waves
  const echoWaves = [];
  for (let i = 0; i < 4; i++) {
    const waveGeo = new THREE.RingGeometry(0.12 + i * 0.26, 0.15 + i * 0.26, 36);
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xFAF7F2,
      transparent: true,
      opacity: 0.78 - i * 0.16,
      side: THREE.DoubleSide
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(0, 0.12, 0.22 + i * 0.36);
    glassesGroup.add(waveMesh);
    echoWaves.push(waveMesh);
  }

  // Pointer (Mouse + Touch) Drag Controls
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;
  let targetRotX = 0.08;
  let targetRotY = -0.3;
  let autoRotate = true;
  let echoActive = true;

  container.addEventListener('mousedown', (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    autoRotate = false;
  });

  window.addEventListener('mouseup', () => { isDragging = false; });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    targetRotY += (e.clientX - prevX) * 0.008;
    targetRotX += (e.clientY - prevY) * 0.008;
    targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX));
    prevX = e.clientX;
    prevY = e.clientY;
  }, { passive: true });

  container.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    isDragging = true;
    prevX = e.touches[0].clientX;
    prevY = e.touches[0].clientY;
    autoRotate = false;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const cx = e.touches[0].clientX;
    const cy = e.touches[0].clientY;
    targetRotY += (cx - prevX) * 0.01;
    targetRotX += (cy - prevY) * 0.01;
    targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX));
    prevX = cx;
    prevY = cy;
  }, { passive: true });

  window.addEventListener('touchend', () => { isDragging = false; }, { passive: true });

  function focusComponent(comp) {
    autoRotate = false;
    if (comp === 'sensors') {
      targetRotX = 0.04;
      targetRotY = 0;
    } else if (comp === 'temple-left') {
      targetRotX = 0.14;
      targetRotY = -Math.PI / 2 + 0.3;
    } else if (comp === 'temple-right') {
      targetRotX = 0.14;
      targetRotY = Math.PI / 2 - 0.3;
    } else if (comp === 'frame') {
      targetRotX = 0.26;
      targetRotY = 0.45;
    }
  }

  const btnReset = document.getElementById('btn-3d-reset');
  const btnEcho = document.getElementById('btn-3d-echo');
  const btnTemples = document.getElementById('btn-3d-temples');

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      autoRotate = true;
      targetRotX = 0.08;
      targetRotY = -0.3;
    });
  }

  if (btnEcho) {
    btnEcho.addEventListener('click', () => {
      echoActive = !echoActive;
      btnEcho.textContent = echoActive ? 'Ecolocalización ON' : 'Ecolocalización OFF';
      echoWaves.forEach(w => { w.visible = echoActive; });
    });
  }

  if (btnTemples) {
    btnTemples.addEventListener('click', () => {
      autoRotate = false;
      targetRotX = 0.2;
      targetRotY = Math.PI / 2 - 0.25;
    });
  }

  // Hotspots & Spec Cards Sync
  const hotspots = document.querySelectorAll('.model-hotspot');
  const specCards = document.querySelectorAll('.spec-card');

  hotspots.forEach(hotspot => {
    const trigger = hotspot.querySelector('.hotspot-trigger');
    const comp = hotspot.getAttribute('data-component');
    if (!trigger) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasActive = hotspot.classList.contains('active');
      hotspots.forEach(h => h.classList.remove('active'));
      if (!wasActive) hotspot.classList.add('active');
      focusComponent(comp);
    });
  });

  specCards.forEach(card => {
    card.addEventListener('click', () => {
      specCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const comp = card.getAttribute('data-focus-component');
      if (comp) {
        hotspots.forEach(h => {
          h.classList.toggle('active', h.getAttribute('data-component') === comp);
        });
        focusComponent(comp);
      }
    });
  });

  container.addEventListener('click', () => {
    hotspots.forEach(h => h.classList.remove('active'));
  });

  // High-FPS Delta-Time Render Loop
  let last3DTime = performance.now();
  let elapsed = 0;

  function animate3D(now) {
    requestAnimationFrame(animate3D);
    const dt = Math.min(0.05, (now - last3DTime) / 1000);
    last3DTime = now;
    elapsed += dt;

    if (autoRotate) targetRotY += 0.38 * dt;
    const damp = 1 - Math.exp(-7 * dt);
    glassesGroup.rotation.y += (targetRotY - glassesGroup.rotation.y) * damp;
    glassesGroup.rotation.x += (targetRotX - glassesGroup.rotation.x) * damp;
    glassesGroup.position.y = Math.sin(elapsed * 1.6) * 0.04;

    if (echoActive) {
      echoWaves.forEach((wave, idx) => {
        const phase = (elapsed * 2.1 + idx * 0.62) % 2.5;
        wave.scale.set(1 + phase * 0.85, 1 + phase * 0.85, 1);
        wave.position.z = 0.22 + phase * 0.75;
        wave.material.opacity = Math.max(0, 0.72 - (phase / 2.5) * 0.72);
      });
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate3D);

  function handle3DResize() {
    if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  }
  window.addEventListener('resize', handle3DResize);
}

function renderCanvas3DFallback(container) {
  const canvas = document.createElement('canvas');
  canvas.width = container.clientWidth || 600;
  canvas.height = container.clientHeight || 460;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let angle = 0;

  function drawFallback() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + Math.sin(angle) * 8;
    ctx.strokeStyle = '#212842';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 150, cy - 38, 110, 76, 18);
    ctx.roundRect(cx + 40, cy - 38, 110, 76, 18);
    ctx.stroke();
    ctx.strokeStyle = '#C85A32';
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy - 10);
    ctx.quadraticCurveTo(cx, cy - 28, cx + 40, cy - 10);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(33, 40, 66, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, 130 + Math.sin(angle * 2) * 18, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
    angle += 0.025;
    requestAnimationFrame(drawFallback);
  }
  drawFallback();
}

/* ==========================================================================
   5. SIMULADOR 2D INTERACTIVO + CUADRO DE RETROALIMENTACIÓN DE TAMAÑO FIJO
   ========================================================================== */
function initSimulator2D() {
  const canvas = document.getElementById('canvas-sim-2d');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const modeCaneBtn = document.getElementById('mode-cane-btn');
  const modeSmartNavBtn = document.getElementById('mode-smartnav-btn');
  const distanceSlider = document.getElementById('sim-distance-slider');
  const metricDistance = document.getElementById('sim-dist-val');
  const metricReaction = document.getElementById('sim-reaction-val');

  // Fixed-size Feedback Box elements
  const feedbackBox = document.getElementById('sim-feedback-box');
  const fbBadge = document.getElementById('sim-fb-badge');
  const fbTextZone = feedbackBox ? feedbackBox.querySelector('.sim-fb-text-zone') : null;
  const fbTitle = document.getElementById('sim-haptic-val');
  const fbDesc = document.getElementById('sim-fb-desc');
  const templeLeftChip = document.getElementById('sim-temple-left');
  const templeRightChip = document.getElementById('sim-temple-right');
  const intensityBars = Array.from(document.querySelectorAll('#sim-intensity-bars .haptic-bar'));

  let mode = 'smartnav';
  let canvasW = canvas.clientWidth || 560;
  let canvasH = canvas.clientHeight || 420;
  const walker = { x: 78, y: canvasH / 2, radius: 18 };
  const obstacle = { x: 320, y: canvasH / 2 + 28, radius: 24, isDragging: false };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasW = canvas.clientWidth || 560;
    canvasH = canvas.clientHeight || 420;
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    walker.x = Math.min(82, canvasW * 0.16);
    walker.y = canvasH / 2;
    obstacle.x = Math.max(walker.x + 48, Math.min(canvasW - 36, obstacle.x));
    obstacle.y = Math.max(36, Math.min(canvasH - 36, obstacle.y));
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : (e.changedTouches ? e.changedTouches[0] : null);
    const cx = touch ? touch.clientX : e.clientX;
    const cy = touch ? touch.clientY : e.clientY;
    return { x: cx - rect.left, y: cy - rect.top };
  }

  function startDrag(c) {
    if (Math.hypot(c.x - obstacle.x, c.y - obstacle.y) <= obstacle.radius + 26) {
      obstacle.isDragging = true;
      return true;
    }
    return false;
  }

  function moveObstacleTo(c) {
    obstacle.x = Math.max(walker.x + 45, Math.min(canvasW - 34, c.x));
    obstacle.y = Math.max(34, Math.min(canvasH - 34, c.y));
    if (distanceSlider) {
      const meters = Math.hypot(obstacle.x - walker.x, obstacle.y - walker.y) / 100;
      distanceSlider.value = Math.max(0.5, Math.min(4.2, meters)).toFixed(1);
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    startDrag(getCoords(e));
  });
  window.addEventListener('mousemove', (e) => {
    if (!obstacle.isDragging) return;
    moveObstacleTo(getCoords(e));
  }, { passive: true });
  window.addEventListener('mouseup', () => { obstacle.isDragging = false; });

  canvas.addEventListener('touchstart', (e) => {
    if (startDrag(getCoords(e))) {
      e.preventDefault();
    }
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (!obstacle.isDragging) return;
    e.preventDefault();
    moveObstacleTo(getCoords(e));
  }, { passive: false });

  window.addEventListener('touchend', () => { obstacle.isDragging = false; }, { passive: true });

  // Slider bidirectional control
  if (distanceSlider) {
    distanceSlider.addEventListener('input', () => {
      const targetMeters = parseFloat(distanceSlider.value);
      const targetPx = targetMeters * 100;
      const dx = obstacle.x - walker.x;
      const dy = obstacle.y - walker.y;
      const currentAngle = Math.atan2(dy, Math.max(10, dx));
      const nextX = walker.x + Math.cos(currentAngle) * targetPx;
      const nextY = walker.y + Math.sin(currentAngle) * targetPx;
      obstacle.x = Math.max(walker.x + 45, Math.min(canvasW - 34, nextX));
      obstacle.y = Math.max(34, Math.min(canvasH - 34, nextY));
    });
  }

  if (modeCaneBtn && modeSmartNavBtn) {
    modeCaneBtn.addEventListener('click', () => {
      mode = 'cane';
      modeCaneBtn.classList.add('active');
      modeSmartNavBtn.classList.remove('active');
      if (metricReaction) metricReaction.textContent = 'Reactivo (Tardío)';
    });

    modeSmartNavBtn.addEventListener('click', () => {
      mode = 'smartnav';
      modeSmartNavBtn.classList.add('active');
      modeCaneBtn.classList.remove('active');
      if (metricReaction) metricReaction.textContent = '<5ms Anticipado';
    });
  }

  // Track last rendered feedback state so animations trigger cleanly without thrashing DOM
  let lastStateKey = '';
  let swapTimeout = null;

  function updateFeedbackCard({ stateClass, badge, title, desc, leftActive, rightActive, intensityLevel }) {
    if (!feedbackBox) return;

    const stateKey = `${stateClass}|${title}|${leftActive}|${rightActive}|${intensityLevel}`;
    if (stateKey === lastStateKey) return;

    const textChanged = !lastStateKey.includes(`|${title}|`);
    lastStateKey = stateKey;

    feedbackBox.classList.remove('state-idle', 'state-caution', 'state-alert', 'state-collision', 'state-cane-clear');
    feedbackBox.classList.add(stateClass);

    if (fbBadge) fbBadge.textContent = badge;
    if (templeLeftChip) templeLeftChip.classList.toggle('active', leftActive);
    if (templeRightChip) templeRightChip.classList.toggle('active', rightActive);

    intensityBars.forEach((bar, i) => {
      bar.classList.toggle('lit', i < intensityLevel);
    });

    if (textChanged && fbTextZone && fbTitle && fbDesc) {
      fbTextZone.classList.add('is-swapping');
      if (swapTimeout) clearTimeout(swapTimeout);
      swapTimeout = setTimeout(() => {
        fbTitle.textContent = title;
        fbDesc.textContent = desc;
        fbTextZone.classList.remove('is-swapping');
      }, 90);
    } else if (fbTitle && fbDesc) {
      fbTitle.textContent = title;
      fbDesc.textContent = desc;
    }
  }

  let lastSimTime = performance.now();
  let simTime = 0;

  function renderSim(now) {
    const dt = Math.min(0.05, (now - lastSimTime) / 1000);
    lastSimTime = now;
    simTime += dt * 1.8;

    ctx.clearRect(0, 0, canvasW, canvasH);

    const dx = obstacle.x - walker.x;
    const dy = obstacle.y - walker.y;
    const pixelDistance = Math.hypot(dx, dy);
    const metersNum = pixelDistance / 100;
    const metersStr = metersNum.toFixed(1);

    if (metricDistance) metricDistance.textContent = `${metersStr} m`;

    // Grilla arquitectónica en Beige Cálido
    ctx.strokeStyle = '#D5C4AD';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (let x = 40; x < canvasW; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasH);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    if (mode === 'cane') {
      const caneRange = 88;
      const isDetected = pixelDistance <= caneRange + obstacle.radius;
      const sweepAngle = Math.sin(simTime * 3.8) * 0.45;
      ctx.strokeStyle = '#212842';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(walker.x + 10, walker.y);
      ctx.lineTo(walker.x + Math.cos(sweepAngle) * caneRange, walker.y + Math.sin(sweepAngle) * caneRange);
      ctx.stroke();

      if (isDetected) {
        ctx.fillStyle = 'rgba(180, 35, 24, 0.22)';
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y, obstacle.radius + 16, 0, Math.PI * 2);
        ctx.fill();

        updateFeedbackCard({
          stateClass: 'state-collision',
          badge: 'IMPACTO DETECTADO',
          title: 'Colisión Física (0m)',
          desc: 'Sin margen de anticipación previa',
          leftActive: true,
          rightActive: true,
          intensityLevel: 5
        });
      } else {
        updateFeedbackCard({
          stateClass: 'state-cane-clear',
          badge: 'ZONA CIEGA AÉREA',
          title: 'Sin Detección Previa',
          desc: 'El bastón no alcanza obstáculos a distancia',
          leftActive: false,
          rightActive: false,
          intensityLevel: 0
        });
      }
    } else {
      const maxRange = Math.min(350, canvasW - walker.x - 16);
      const coneAngle = (120 * Math.PI) / 180;
      const angleToObs = Math.atan2(dy, dx);
      const inCone = Math.abs(angleToObs) <= coneAngle / 2 && pixelDistance <= maxRange;

      // Cono Ultrasónico
      const coneGrad = ctx.createRadialGradient(walker.x, walker.y, 20, walker.x, walker.y, maxRange);
      coneGrad.addColorStop(0, 'rgba(200, 90, 50, 0.22)');
      coneGrad.addColorStop(0.55, 'rgba(230, 215, 196, 0.45)');
      coneGrad.addColorStop(1, 'rgba(230, 215, 196, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(walker.x, walker.y);
      ctx.arc(walker.x, walker.y, maxRange, -coneAngle / 2, coneAngle / 2);
      ctx.closePath();
      ctx.fill();

      // Ondas acústicas concéntricas a 60/144fps
      for (let r = 40; r < maxRange; r += 50) {
        const waveOffset = r + ((simTime * 58) % 50);
        if (waveOffset < maxRange) {
          ctx.strokeStyle = (r % 100 === 0) ? 'rgba(33, 40, 66, 0.6)' : 'rgba(122, 129, 148, 0.48)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(walker.x, walker.y, waveOffset, -coneAngle / 2, coneAngle / 2);
          ctx.stroke();
        }
      }

      if (inCone) {
        ctx.strokeStyle = metersNum < 1.5 ? '#C85A32' : '#212842';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(walker.x, walker.y);
        ctx.lineTo(obstacle.x, obstacle.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const isLeft = dy < -14;
        const isRight = dy > 14;
        const direction = isRight ? 'Derecha' : isLeft ? 'Izquierda' : 'Bilateral';
        const isCritical = metersNum < 1.5;
        const intensityLevel = metersNum < 1.0 ? 5 : metersNum < 1.6 ? 4 : metersNum < 2.5 ? 3 : 2;

        updateFeedbackCard({
          stateClass: isCritical ? 'state-alert' : 'state-caution',
          badge: isCritical ? 'PROXIMIDAD CRÍTICA' : 'ANTICIPACIÓN ACTIVA',
          title: `Patilla ${direction} (${isCritical ? 'Alta' : 'Moderada'})`,
          desc: isCritical ? `Pulso intenso a ${metersStr} m · Desvío inmediato` : `Pulso táctil rítmico a ${metersStr} m · 170 Hz`,
          leftActive: isLeft || (!isLeft && !isRight),
          rightActive: isRight || (!isLeft && !isRight),
          intensityLevel
        });

        ctx.fillStyle = isCritical ? 'rgba(200, 90, 50, 0.25)' : 'rgba(213, 196, 173, 0.55)';
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y, obstacle.radius + 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        updateFeedbackCard({
          stateClass: 'state-idle',
          badge: 'PERÍMETRO DESPEJADO',
          title: 'En Espera (Vía Libre)',
          desc: 'Sin obstáculos dentro del cono frontal 120°',
          leftActive: false,
          rightActive: false,
          intensityLevel: 1
        });
      }
    }

    // Dibujar Obstáculo
    ctx.fillStyle = 'rgba(213, 196, 173, 0.5)';
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E6D7C4';
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#212842';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#212842';
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = '#212842';
    ctx.fillText('OBSTÁCULO', obstacle.x - 34, obstacle.y + obstacle.radius + 18);

    // Dibujar Usuario
    ctx.fillStyle = '#212842';
    ctx.beginPath();
    ctx.arc(walker.x, walker.y, walker.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E6D7C4';
    ctx.fillRect(walker.x + walker.radius - 2, walker.y - 8, 6, 16);

    ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = '#212842';
    ctx.fillText('USUARIO', walker.x - 24, walker.y + walker.radius + 18);

    requestAnimationFrame(renderSim);
  }
  requestAnimationFrame(renderSim);
}

/* ==========================================================================
   6. VISION 2.0 TAB SELECTOR
   ========================================================================== */
function initVisionTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  if (tabBtns.length === 0 || tabPanes.length === 0) return;

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      tabPanes.forEach(pane => {
        pane.classList.toggle('active', pane.id === targetTab);
      });
    });
  });
}
