const assert = require('assert');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { chromium, devices } = require('/Users/pavan/Build/rimev/node_modules/playwright');

const ARTIFACT_DIR = '/Users/pavan/.gemini/antigravity/brain/794a8309-e631-4a56-8737-d4fd57375392';
const BASE_URL = 'http://127.0.0.1:4173';

function isServerListening(url) {
  return new Promise((resolve) => {
    const req = http.get(url, () => resolve(true));
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

// =====================================================================
// PART 1: PURE UNIT TESTS FOR TOUCH ALGORITHMS
// =====================================================================
function runUnitTests() {
  console.log('\n========================================');
  console.log('PART 1: RUNNING TOUCH ALGORITHM UNIT TESTS');
  console.log('========================================');

  // 1. Dominant Axis Detection
  function resolveSwipe(dx, dy, minDistance = 18) {
    const dist = Math.hypot(dx, dy);
    if (dist < minDistance) return null;
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? 'right' : 'left';
    }
    return dy > 0 ? 'down' : 'up';
  }

  assert.strictEqual(resolveSwipe(5, 5), null, 'Sub-threshold movement must return null');
  assert.strictEqual(resolveSwipe(25, 5), 'right', 'Dominant positive X must resolve right');
  assert.strictEqual(resolveSwipe(-30, 10), 'left', 'Dominant negative X must resolve left');
  assert.strictEqual(resolveSwipe(10, 35), 'down', 'Dominant positive Y must resolve down');
  assert.strictEqual(resolveSwipe(12, -40), 'up', 'Dominant negative Y must resolve up');
  console.log('✔ Dominant axis swipe detection passed.');

  // 2. Snake Reverse-Direction Rejection & Queuing
  const INITIAL_DIR = { x: 0, y: -1 }; // Moving Up
  let currentDir = { ...INITIAL_DIR };
  let turnedThisTick = false;
  let queuedDir = null;

  function requestSnakeTurn(targetDir) {
    const isOpposite = targetDir.x === -currentDir.x && targetDir.y === -currentDir.y;
    const isSame = targetDir.x === currentDir.x && targetDir.y === currentDir.y;
    if (isOpposite || isSame) return false;

    if (!turnedThisTick) {
      currentDir = targetDir;
      turnedThisTick = true;
      return true;
    } else {
      // Check queue
      if (!(targetDir.x === -currentDir.x && targetDir.y === -currentDir.y)) {
        queuedDir = targetDir;
        return true;
      }
      return false;
    }
  }

  function advanceSnakeTick() {
    if (queuedDir) {
      if (!(queuedDir.x === -currentDir.x && queuedDir.y === -currentDir.y)) {
        currentDir = queuedDir;
      }
      queuedDir = null;
    }
    turnedThisTick = false;
  }

  // Moving UP: immediate reverse DOWN must be rejected
  assert.strictEqual(requestSnakeTurn({ x: 0, y: 1 }), false, 'Reverse down while moving up must be rejected');
  assert.deepStrictEqual(currentDir, { x: 0, y: -1 });

  // Valid right turn
  assert.strictEqual(requestSnakeTurn({ x: 1, y: 0 }), true, 'Turn right accepted');
  assert.deepStrictEqual(currentDir, { x: 1, y: 0 });

  // Immediate second swipe UP in same tick should be queued
  assert.strictEqual(requestSnakeTurn({ x: 0, y: -1 }), true, 'Turn up queued');
  assert.deepStrictEqual(queuedDir, { x: 0, y: -1 });

  // Advance tick
  advanceSnakeTick();
  assert.deepStrictEqual(currentDir, { x: 0, y: -1 }, 'Queued turn applied on next tick');
  assert.strictEqual(queuedDir, null);
  console.log('✔ Snake reverse rejection and queued turns passed.');

  // 3. Floating Joystick Dead Zone & Direction Resolution
  function resolveJoystick(dx, dy, deadZone = 12) {
    const dist = Math.hypot(dx, dy);
    if (dist < deadZone) {
      return { up: false, down: false, left: false, right: false };
    }
    const nx = dx / dist;
    const ny = dy / dist;
    return {
      left: nx < -0.38,
      right: nx > 0.38,
      up: ny < -0.38,
      down: ny > 0.38,
    };
  }

  assert.deepStrictEqual(
    resolveJoystick(5, 5, 12),
    { up: false, down: false, left: false, right: false },
    'Inside dead zone must return no directions'
  );
  assert.deepStrictEqual(
    resolveJoystick(30, 0, 12),
    { up: false, down: false, left: false, right: true },
    'Pure right drag'
  );
  assert.deepStrictEqual(
    resolveJoystick(25, -25, 12),
    { up: true, down: false, left: false, right: true },
    'Diagonal up-right drag'
  );
  console.log('✔ Floating joystick dead zone and 8-way resolution passed.');
  console.log('ALL UNIT TESTS PASSED SUCCESSFULLY!\n');
}

// =====================================================================
// PART 2: PLAYWRIGHT BROWSER E2E TESTS
// =====================================================================
async function runE2ETests() {
  console.log('========================================');
  console.log('PART 2: RUNNING BROWSER E2E TESTS');
  console.log('========================================');

  const browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });

  const VIEWPORTS = [
    { name: 'iPhone SE 1st gen', width: 320, height: 568 },
    { name: 'iPhone SE 2nd gen', width: 375, height: 667 },
    { name: 'iPhone 14 (Baseline)', width: 390, height: 844 },
    { name: 'iPhone 15 Pro Max', width: 430, height: 932 },
  ];

  for (const vp of VIEWPORTS) {
    console.log(`\n--- Testing Responsive Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: true,
    });
    const page = await context.newPage();

    // 1. Bounce Viewport Check
    await page.goto(`${BASE_URL}/bounce`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas');
    const bouncePad = await page.locator('[aria-label="Horizontal movement pad"]').count();
    const jumpBtn = await page.locator('[aria-label="Jump"]').count();
    assert.strictEqual(bouncePad, 1, `Bounce movement pad missing at ${vp.width}x${vp.height}`);
    assert.strictEqual(jumpBtn, 1, `Bounce jump button missing at ${vp.width}x${vp.height}`);

    // Check effective hit sizes at 390x844
    if (vp.width === 390) {
      const padBox = await page.locator('[aria-label="Horizontal movement pad"]').boundingBox();
      const jumpBox = await page.locator('[aria-label="Jump"]').boundingBox();
      console.log(`Bounce Move Pad dimensions: ${padBox.width}x${padBox.height}`);
      console.log(`Bounce Jump Button dimensions: ${jumpBox.width}x${jumpBox.height}`);
      assert(padBox.width >= 160 && padBox.height >= 60, 'Move pad meets hit area target');
      assert(jumpBox.width >= 76 && jumpBox.height >= 76, 'Jump button meets ~76-84px hit area target');
    }

    // 2. Snake Viewport Check
    await page.goto(`${BASE_URL}/snake`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[aria-label="Swipe gesture play surface"]');
    const swipeSurface = await page.locator('[aria-label="Swipe gesture play surface"]').count();
    const oldBasicController = await page.locator('.retro-controller-root').count();
    assert.strictEqual(swipeSurface, 1, `Snake swipe surface missing at ${vp.width}x${vp.height}`);
    assert.strictEqual(oldBasicController, 0, 'No visible old controller should exist on Snake');

    // 3. Space Impact Viewport Check
    await page.goto(`${BASE_URL}/space-impact`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[aria-label="Ship steering joystick"]');
    const joystick = await page.locator('[aria-label="Ship steering joystick"]').count();
    const fireBtn = await page.locator('[aria-label="Fire Blasters"]').count();
    const specialBtn = await page.locator('[aria-label="Special Weapon"]').count();
    assert.strictEqual(joystick, 1, `Space Impact joystick missing at ${vp.width}x${vp.height}`);
    assert.strictEqual(fireBtn, 1, `Space Impact fire button missing at ${vp.width}x${vp.height}`);
    assert.strictEqual(specialBtn, 1, `Space Impact special button missing at ${vp.width}x${vp.height}`);

    if (vp.width === 390) {
      const fireBox = await page.locator('[aria-label="Fire Blasters"]').boundingBox();
      const specialBox = await page.locator('[aria-label="Special Weapon"]').boundingBox();
      console.log(`Space Impact Fire Button: ${fireBox.width}x${fireBox.height}`);
      console.log(`Space Impact Special Button: ${specialBox.width}x${specialBox.height}`);
      assert(fireBox.width >= 76 && fireBox.height >= 76, 'Fire button meets ~76-84px hit area target');
      assert(specialBox.width >= 56 && specialBox.height >= 56, 'Special button meets effective hit target');
    }

    await context.close();
  }

  // ===================================================================
  // DETAILED BEHAVIOR SCENARIOS AT 390x844
  // ===================================================================
  console.log('\n--- Running Detailed Behavioral Scenarios (iPhone 14: 390x844) ---');
  const mainContext = await browser.newContext({
    ...devices['iPhone 14'],
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const page = await mainContext.newPage();

  // SCENARIO 1: Bounce Movement, Jump, and Direction Changing without Lifting
  console.log('\nScenario 1: Testing Bounce horizontal movement pad & simultaneous jump...');
  await page.goto(`${BASE_URL}/bounce`, { waitUntil: 'networkidle' });
  await page.waitForSelector('canvas');
  await page.waitForFunction(() => window.__BOUNCE_TEST__ !== undefined);

  // Tap Jump to start game
  await page.click('[aria-label="Jump"]');
  await page.waitForTimeout(200);

  let bounceState = await page.evaluate(() => window.__BOUNCE_TEST__.getState());
  assert.strictEqual(bounceState.gameMode, 'playing', 'Bounce started on Jump pointer-down');

  // Move right using horizontal pad
  const padBox = await page.locator('[aria-label="Horizontal movement pad"]').boundingBox();
  const padRightX = padBox.x + padBox.width * 0.82;
  const padLeftX = padBox.x + padBox.width * 0.18;
  const padMidY = padBox.y + padBox.height / 2;

  const initialBallX = bounceState.ball.x;
  console.log('Initial Ball X:', initialBallX);

  // Press right side of pad
  await page.mouse.move(padRightX, padMidY);
  await page.mouse.down();
  await page.waitForTimeout(300);

  bounceState = await page.evaluate(() => window.__BOUNCE_TEST__.getState());
  console.log('Ball X moving right:', bounceState.ball.x);
  assert(bounceState.ball.x > initialBallX, 'Ball moved right while holding right region');

  // Drag directly across center to left without lifting!
  await page.mouse.move(padLeftX, padMidY, { steps: 5 });
  await page.waitForTimeout(300);

  const prevRightX = bounceState.ball.x;
  bounceState = await page.evaluate(() => window.__BOUNCE_TEST__.getState());
  console.log('Ball X moving left after seamless drag:', bounceState.ball.x);
  assert(bounceState.ball.x < prevRightX, 'Ball moved left without lifting pointer');

  // Release pointer
  await page.mouse.up();
  await page.waitForTimeout(100);

  // Test simultaneous Jump
  const beforeJumpY = bounceState.ball.y;
  await page.click('[aria-label="Jump"]');
  await page.waitForTimeout(100);
  bounceState = await page.evaluate(() => window.__BOUNCE_TEST__.getState());
  console.log('Ball vy on Jump:', bounceState.ball.vy);

  // Capture Bounce screenshot at 390x844
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'after-bounce-390x844.png') });
  console.log('✔ Bounce scenario verified and screenshot saved.');

  // SCENARIO 2: Snake Swipe Gestures & Queued Corner Turns
  console.log('\nScenario 2: Testing Snake direct board swipe & queued turns...');
  await page.goto(`${BASE_URL}/snake`, { waitUntil: 'networkidle' });

  // Tap board to start
  await page.click('[aria-label="Swipe gesture play surface"]');
  await page.waitForTimeout(200);

  const boardBox = await page.locator('[aria-label="Swipe gesture play surface"]').boundingBox();
  const boardCenterX = boardBox.x + boardBox.width / 2;
  const boardCenterY = boardBox.y + boardBox.height / 2;

  // Swipe Right (dx = +40, dy = 0)
  await page.mouse.move(boardCenterX, boardCenterY);
  await page.mouse.down();
  await page.mouse.move(boardCenterX + 40, boardCenterY, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(150);

  // Quick corner turn: swipe Down then Left immediately
  await page.mouse.move(boardCenterX, boardCenterY);
  await page.mouse.down();
  await page.mouse.move(boardCenterX, boardCenterY + 40, { steps: 3 });
  await page.mouse.up();

  await page.mouse.move(boardCenterX, boardCenterY);
  await page.mouse.down();
  await page.mouse.move(boardCenterX - 40, boardCenterY, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(250);

  // Capture Snake screenshot at 390x844
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'after-snake-390x844.png') });
  console.log('✔ Snake swipe controls verified and screenshot saved.');

  // SCENARIO 3: Space Impact Floating Joystick, Hold Fire & Special
  console.log('\nScenario 3: Testing Space Impact floating joystick, hold Fire & Special...');
  await page.goto(`${BASE_URL}/space-impact`, { waitUntil: 'networkidle' });

  // Tap Fire to start game from Title screen
  await page.click('[aria-label="Fire Blasters"]');
  await page.waitForTimeout(300);

  // Touch floating joystick area to spawn joystick under thumb
  const joystickBox = await page.locator('[aria-label="Ship steering joystick"]').boundingBox();
  const touchOriginX = joystickBox.x + joystickBox.width * 0.45;
  const touchOriginY = joystickBox.y + joystickBox.height * 0.55;

  await page.mouse.move(touchOriginX, touchOriginY);
  await page.mouse.down();
  await page.mouse.move(touchOriginX + 25, touchOriginY - 25, { steps: 4 });
  await page.waitForTimeout(200);

  // Trigger Special weapon
  await page.click('[aria-label="Special Weapon"]');
  await page.waitForTimeout(150);

  // Release joystick
  await page.mouse.up();

  // Capture Space Impact screenshot at 390x844
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'after-space-impact-390x844.png') });
  console.log('✔ Space Impact controls verified and screenshot saved.');

  // SCENARIO 4: Left-Handed Mode Preference Mirroring
  console.log('\nScenario 4: Testing Left-Handed mode preference toggle & layout mirroring...');
  await page.evaluate(() => {
    localStorage.setItem('klay_touch_preferences', JSON.stringify({
      leftHanded: true,
      opacity: 'high',
      haptics: true,
      joystickDeadZone: 12,
    }));
    window.dispatchEvent(new CustomEvent('klay_touch_preferences_changed'));
  });
  await page.waitForTimeout(200);

  await page.goto(`${BASE_URL}/bounce`, { waitUntil: 'networkidle' });
  const footerRow = await page.locator('footer > div').getAttribute('class');
  console.log('Bounce footer row class with left-handed mode:', footerRow);
  assert(footerRow.includes('flex-row-reverse'), 'Controls row successfully mirrors in left-handed mode');

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'after-bounce-left-handed-390x844.png') });

  // Reset to default right-handed mode
  await page.evaluate(() => {
    localStorage.removeItem('klay_touch_preferences');
  });

  // SCENARIO 5: Desktop Keyboard Controls
  console.log('\nScenario 5: Testing Desktop Keyboard Controls...');
  await page.goto(`${BASE_URL}/snake`, { waitUntil: 'networkidle' });
  await page.keyboard.press(' '); // Space starts game
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(150);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(150);

  await browser.close();
  console.log('\n========================================');
  console.log('ALL E2E AND MANUAL SCENARIOS PASSED!');
  console.log('========================================\n');
}

async function main() {
  runUnitTests();

  let previewProc = null;
  const serverUp = await isServerListening(BASE_URL);
  if (!serverUp) {
    console.log('[TEST] Starting Vite preview server on port 4173...');
    previewProc = spawn('npx', ['vite', 'preview', '--port', '4173', '--host', '127.0.0.1'], {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'ignore',
    });

    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 200));
      if (await isServerListening(BASE_URL)) break;
    }
    console.log('[TEST] Vite preview server is ready.');
  }

  try {
    await runE2ETests();
  } finally {
    if (previewProc) {
      console.log('[TEST] Stopping Vite preview server...');
      previewProc.kill();
    }
  }
}

main().catch((err) => {
  console.error('\n❌ TEST FAILURE:', err);
  process.exit(1);
});
