import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_utils import ensure_server, get_output_dir

BASE_URL, preview_proc = ensure_server(default_port=4173)
output_dir = get_output_dir()

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 420, "height": 860}, has_touch=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        print(f"Visiting {BASE_URL}/space-impact...")
        page.goto(f"{BASE_URL}/space-impact")
        page.wait_for_timeout(500)

        assert len(errors) == 0, f"Page errors found: {errors}"

        # Check Nokia 3510i screen canvas and touch combat controls exist
        canvas = page.locator("canvas[title='Nokia 3510i Screen']")
        assert canvas.count() > 0, "Nokia 3510i screen canvas not found"
        fire_btn = page.locator("button[aria-label='Fire Blasters']").first
        special_btn = page.locator("button[aria-label='Special Weapon']").first
        assert fire_btn.count() > 0, "Fire Blasters button not found"
        assert special_btn.count() > 0, "Special Weapon button not found"
        print("Nokia 3510i bezel canvas and touch combat controls verified.")

        # Take initial screenshot of title screen inside Nokia bezel
        page.screenshot(path=os.path.join(output_dir, "space-impact-title.png"))
        print("Captured space-impact-title.png")

        # Launch mission via Fire button
        print("Tapping Fire Blasters to launch mission...")
        fire_btn.tap()
        page.wait_for_timeout(400)

        # Capture in-game playing screenshot
        page.screenshot(path=os.path.join(output_dir, "space-impact-playing.png"))
        print("Captured space-impact-playing.png")

        # Test combat & movement controls
        print("Testing Fire & Special touch buttons and keyboard steering...")
        fire_btn.tap()
        page.wait_for_timeout(100)
        page.keyboard.press("2")
        page.wait_for_timeout(150)
        page.keyboard.press("6")
        page.wait_for_timeout(150)
        page.keyboard.press("8")
        page.wait_for_timeout(150)
        special_btn.tap()
        page.wait_for_timeout(200)
        page.keyboard.press("0")
        page.wait_for_timeout(200)

        # Test floating joystick steering
        print("Testing floating joystick steering...")
        joystick = page.locator("[aria-label='Ship steering joystick']").first
        box = joystick.bounding_box()
        assert box is not None
        page.mouse.move(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * 0.8, box["y"] + box["height"] * 0.3)
        page.wait_for_timeout(250)
        page.mouse.up()

        # Capture screenshot while in combat
        page.screenshot(path=os.path.join(output_dir, "space-impact-combat.png"))
        print("Captured space-impact-combat.png")

        # Test cheat code 787898 via keyboard
        print("Testing Nokia cheat code 787898...")
        for key in ["7", "8", "7", "8", "9", "8"]:
            page.keyboard.press(key)
            page.wait_for_timeout(60)

        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(output_dir, "space-impact-godmode.png"))
        print("Captured space-impact-godmode.png")

        # Test Theme Toggle with '#'
        print("Testing LCD Theme toggle with '#'...")
        page.keyboard.press("#")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(output_dir, "space-impact-color-theme.png"))
        print("Captured space-impact-color-theme.png")

        print("All Space Impact tests completed successfully!")
        browser.close()
finally:
    if preview_proc:
        preview_proc.terminate()
