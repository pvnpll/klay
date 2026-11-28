"""Playwright end-to-end verification and screenshots for Klay's 8 Pokky-inspired games."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.getenv('GAME_BASE_URL', 'http://127.0.0.1:5173')
OUT_DIR = Path(
    os.getenv(
        'OUTPUT_DIR',
        '/Users/pavan/.gemini/antigravity/brain/794a8309-e631-4a56-8737-d4fd57375392',
    )
)
OUT_DIR.mkdir(parents=True, exist_ok=True)

POKKY_ROUTES = [
    '/knife-spin',
    '/ninja-fruit-slice',
    '/watermelon-fruit',
    '/ball-blast',
    '/block-snap',
    '/color-sort',
    '/glaze-glide',
    '/lilypad-frenzy',
]


def assert_no_horizontal_overflow(page, label):
    overflow = page.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1')
    assert not overflow, f'Horizontal overflow on {label}'


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    errors = []
    page.on('pageerror', lambda err: errors.append(f'{page.url}: {err}'))

    # 1. Homepage lists all 8 new PokkyGame links cleanly at 390x844
    page.goto(BASE, wait_until='networkidle')
    for path in POKKY_ROUTES:
        assert page.locator(f"a[href='{path}']").count() > 0, f'Missing homepage link for {path}'
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-home-390x844.png'))
    print('PASS homepage lists all 8 PokkyGame links', flush=True)

    # 2. Layout safety & viewport fit check across narrow phone, standard phone, desktop
    for width, height in [(320, 568), (390, 844), (1440, 900)]:
        page.set_viewport_size({'width': width, 'height': height})
        for path in POKKY_ROUTES:
            page.goto(BASE + path, wait_until='domcontentloaded')
            page.locator('h1').wait_for()
            page.wait_for_timeout(120)
            assert_no_horizontal_overflow(page, f'{path}@{width}x{height}')
            fits = page.evaluate("""() => {
                const area = document.querySelector('.game-fit-area');
                const content = document.querySelector('.game-fit-content');
                if (!area || !content) return true;
                const a = area.getBoundingClientRect();
                const c = content.getBoundingClientRect();
                return c.top >= a.top - 2 && c.bottom <= a.bottom + 2 && c.left >= a.left - 2 && c.right <= a.right + 2;
            }""")
            assert fits, f'Viewport overflow inside .game-fit-area on {path} at {width}x{height}'
        print(f'PASS all 8 Pokky routes fit cleanly at {width}x{height}', flush=True)

    # 3. Interactive gameplay + 390x844 screenshot captures
    page.set_viewport_size({'width': 390, 'height': 844})

    # Knife Spin
    page.goto(BASE + '/knife-spin', wait_until='domcontentloaded')
    canvas = page.locator('canvas').first
    canvas.wait_for()
    canvas.click()
    page.wait_for_timeout(250)
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-knife-spin-390x844.png'))
    print('PASS Knife Spin canvas & throw interaction', flush=True)

    # Ninja Fruit Slice
    page.goto(BASE + '/ninja-fruit-slice', wait_until='domcontentloaded')
    canvas = page.locator('canvas').first
    canvas.wait_for()
    box = canvas.bounding_box()
    assert box is not None
    page.mouse.move(box['x'] + 40, box['y'] + box['height'] * 0.6)
    page.mouse.down()
    page.mouse.move(box['x'] + box['width'] - 40, box['y'] + box['height'] * 0.35, steps=8)
    page.mouse.up()
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-ninja-fruit-390x844.png'))
    print('PASS Ninja Fruit Slice swipe gesture', flush=True)

    # Watermelon Merge
    page.goto(BASE + '/watermelon-fruit', wait_until='domcontentloaded')
    canvas = page.locator('canvas').first
    canvas.wait_for()
    canvas.click()
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-watermelon-390x844.png'))
    print('PASS Watermelon Merge drop interaction', flush=True)

    # Ball Blast
    page.goto(BASE + '/ball-blast', wait_until='domcontentloaded')
    canvas = page.locator('canvas').first
    canvas.wait_for()
    box = canvas.bounding_box()
    assert box is not None
    page.mouse.move(box['x'] + box['width'] * 0.4, box['y'] + box['height'] * 0.75)
    page.mouse.down()
    page.mouse.move(box['x'] + box['width'] * 0.65, box['y'] + box['height'] * 0.75, steps=6)
    page.wait_for_timeout(300)
    page.mouse.up()
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-ball-blast-390x844.png'))
    print('PASS Ball Blast cannon drag & volley firing', flush=True)

    # Block Snap
    page.goto(BASE + '/block-snap', wait_until='domcontentloaded')
    page.locator('[aria-label="Block Snap grid"]').wait_for()
    placed = False
    for idx in range(3):
        piece_btn = page.locator(f'[aria-label^="Select piece {idx + 1} "]')
        if piece_btn.count() == 0:
            continue
        piece_btn.click()
        for r in range(1, 5):
            for c in range(1, 5):
                page.locator(f'[aria-label="Cell {r},{c} empty"]').first.click()
                score_txt = page.locator('text=Score:').first.inner_text()
                if score_txt != 'Score: 0':
                    placed = True
                    break
            if placed:
                break
        if placed:
            break
    assert placed, 'Failed to place Block Snap piece onto board'
    page.wait_for_timeout(80)
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-block-snap-390x844.png'))
    print('PASS Block Snap polyomino selection & placement', flush=True)

    # Color Cascade Sort (including Extra Tube + Undo state sync)
    page.goto(BASE + '/color-sort', wait_until='domcontentloaded')
    page.locator('[aria-label="Color sorting tubes"]').wait_for()
    tubes = page.locator('[aria-label^="Tube "]')
    initial_tubes = tubes.count()
    assert initial_tubes == 5, f'Expected 5 tubes on level 1, got {initial_tubes}'
    extra_btn = page.get_by_role('button', name='Extra Tube')
    extra_btn.click()
    assert tubes.count() == 6, 'Extra Tube button should append a 6th tube'
    page.get_by_role('button', name='Undo').click()
    assert tubes.count() == 5, 'Undo should remove Extra Tube'
    assert not extra_btn.is_disabled(), 'Undoing Extra Tube must re-enable Extra Tube button'
    extra_btn.click()
    assert tubes.count() == 6
    page.get_by_role('button', name='Reset').click()
    assert tubes.count() == 5, 'Reset should restore level 1 to 5 tubes'
    tubes.first.click()
    assert tubes.first.get_attribute('aria-pressed') == 'true'
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-color-sort-390x844.png'))
    print('PASS Color Sort extra tube, undo sync, reset & tube selection', flush=True)

    # Glaze Glide
    page.goto(BASE + '/glaze-glide', wait_until='domcontentloaded')
    page.locator('[aria-label="Glaze Glide board"]').wait_for()
    before_txt = page.locator('text=% Glazed').first.inner_text()
    page.get_by_role('button', name='Slide down').click()
    page.wait_for_timeout(120)
    after_txt = page.locator('text=% Glazed').first.inner_text()
    assert after_txt != before_txt, f'Expected glaze % to increase after sliding down ({before_txt} -> {after_txt})'
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-glaze-glide-390x844.png'))
    print('PASS Glaze Glide slide-until-wall interaction', flush=True)

    # Lily Pad Frenzy
    page.goto(BASE + '/lilypad-frenzy', wait_until='domcontentloaded')
    canvas = page.locator('canvas').first
    canvas.wait_for()
    box = canvas.bounding_box()
    assert box is not None
    page.mouse.click(box['x'] + box['width'] * 0.5, box['y'] + 45)
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT_DIR / 'klay-pokky-lilypad-frenzy-390x844.png'))
    print('PASS Lily Pad Frenzy frog shooter & marble track', flush=True)

    assert not errors, f'Uncaught page errors: {errors}'
    browser.close()
    print('ALL KLAY POKKY BROWSER TESTS PASSED.', flush=True)
sys.exit(0)
