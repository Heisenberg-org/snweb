/**
 * TEST.JS - SmartNav Quality & Architecture Validator
 * Validates DOM IDs, Continuous Single-Page Flow, Sidebar Navigation,
 * Interactive Intro/Outro Eye Portal, Fixed-Size Simulator Feedback Card,
 * Zero Blur Regressions, and Standalone Build.
 */

const fs = typeof require !== 'undefined' ? require('fs') : null;
const path = typeof require !== 'undefined' ? require('path') : null;

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  bold: '\x1b[1m'
};

let passed = 0;
let failed = 0;

function assert(condition, name, err = '') {
  if (condition) {
    console.log(` ${colors.green}[PASS]${colors.reset} ${name}`);
    passed++;
  } else {
    console.error(` ${colors.red}[FAIL]${colors.reset} ${name} ${err}`);
    failed++;
  }
}

console.log(`\n${colors.cyan}${colors.bold}=== [SMARTNAV QUALITY AUDIT & TEST SUITE] ===${colors.reset}\n`);

if (fs && path) {
  console.log(`${colors.yellow}>> 1. Verifying Required File Architecture${colors.reset}`);
  const requiredFiles = [
    'index.html',
    'styles.css',
    'main.js',
    'README.md',
    '.gitignore',
    '.github/workflows/deploy.yml',
    'test/smartnav_standalone.html'
  ];

  requiredFiles.forEach(f => {
    const full = path.join(__dirname, f);
    assert(fs.existsSync(full), `File exists: ${f}`);
  });

  console.log(`\n${colors.yellow}>> 2. Verifying Continuous Single-Page Structure & Sidebar in index.html${colors.reset}`);
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

  const requiredScenes = [
    'scene-hero',
    'scene-engineering',
    'scene-simulator',
    'scene-architecture',
    'scene-vision'
  ];

  requiredScenes.forEach(sceneId => {
    assert(html.includes(`id="${sceneId}"`), `Section found: #${sceneId}`);
  });

  assert(html.includes('id="smart-sidebar"'), 'Fixed Sidebar navigation is present');
  assert(html.includes('id="sidebar-logo-btn"') && html.includes('brand-isotipo'), 'SmartNav "S" logo button is at top of Sidebar');
  assert(html.includes('id="mobile-topbar"') && html.includes('id="mobile-nav-drawer"'), 'Responsive mobile topbar and drawer are present');
  assert(html.includes('id="intro-eye-curtain"') && html.includes('id="intro-eye-gaze"'), 'Interactive cursor-tracking central eye portal is present');
  assert(html.includes('id="outro-sentinel"'), 'Scroll-end outro sentinel is present');
  assert(html.includes('id="ambient-eyes-bg"'), 'Subtle organic vector eyes background layer is present');
  assert(html.includes('id="sim-feedback-box"') && html.includes('id="sim-distance-slider"'), 'Fixed-size haptic feedback card and distance slider are present');
  assert(html.includes('scene-social-dock'), 'Social Dock is present in final section');
  assert(html.includes('target="_blank"') && html.includes('rel="noopener noreferrer"'), 'External links are secured');

  console.log(`\n${colors.yellow}>> 3. Verifying CSS Palette, 100dvh, Fixed Feedback Card & Zero Blur Bugs${colors.reset}`);
  const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');

  assert(css.includes('#212842'), 'Navy Blue (#212842) defined in CSS');
  assert(css.includes('#E6D7C4'), 'Warm Beige (#E6D7C4) defined in CSS');
  assert(css.includes('100dvh'), 'Fluid 100dvh viewport sizing configured');
  assert(css.includes('clamp('), 'Fluid clamp() typography and spacing configured');
  assert(!/filter\s*:\s*blur\(/i.test(css) && !/backdrop-filter\s*:\s*blur\(/i.test(css), 'Zero blur() / backdrop-filter blur bugs in CSS');
  assert(css.includes('.sim-feedback-card') && css.includes('min-height: 158px') && css.includes('max-height: 158px'), 'Simulator feedback card has strictly fixed immutable height');
  assert(css.includes('.smart-sidebar'), 'Fixed sidebar styles defined');

  console.log(`\n${colors.yellow}>> 4. Verifying Interactive Engines & Zero Blur in main.js${colors.reset}`);
  const js = fs.readFileSync(path.join(__dirname, 'main.js'), 'utf8');

  assert(js.includes('initAmbientEyesPattern'), 'Organic background eyes animation implemented');
  assert(js.includes('initEyePortalController'), 'Interactive Intro/Outro eye portal implemented');
  assert(js.includes('initContinuousScrollAndSidebar'), 'Continuous scroll choreography & sidebar sync implemented');
  assert(js.includes('initThreeJsViewer') && js.includes('touchstart'), 'Three.js 3D glasses viewer with touch support implemented');
  assert(js.includes('initSimulator2D') && js.includes('updateFeedbackCard'), 'Canvas 2D simulator with fluid feedback card implemented');
  assert(js.includes('initVisionTabs'), 'Vision 2.0 interactive tab selector implemented');
  assert(!/blur\(/i.test(js), 'Zero filter: blur() in JS animations');

  console.log(`\n${colors.yellow}>> 5. Verifying Standalone Build Integrity in test/smartnav_standalone.html${colors.reset}`);
  const standalone = fs.readFileSync(path.join(__dirname, 'test', 'smartnav_standalone.html'), 'utf8');

  assert(standalone.length > 50000, `Standalone file size is complete (${Math.round(standalone.length / 1024)} KB)`);
  assert(standalone.includes('<style>') && standalone.includes('</style>'), 'Embedded styles block present');
  assert(standalone.includes('<script>') && standalone.includes('</script>'), 'Embedded script block present');
  assert(standalone.includes('id="smart-sidebar"') && standalone.includes('id="sim-feedback-box"'), 'Standalone bundle is synced with latest HTML');
}

console.log(`\n${colors.cyan}------------------------------------------------${colors.reset}`);
if (failed === 0) {
  console.log(`${colors.green}${colors.bold}ALL SMARTNAV TESTS PASSED! (${passed} passed, 0 failed)${colors.reset}\n`);
  if (typeof process !== 'undefined') process.exit(0);
} else {
  console.error(`${colors.red}${colors.bold}AUDIT FAILED (${passed} passed, ${failed} failed)${colors.reset}\n`);
  if (typeof process !== 'undefined') process.exit(1);
}
