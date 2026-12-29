"""Capture seeded views for visual review. Run against a local Gather server."""
import os
from pathlib import Path
from tempfile import mkdtemp

from playwright.sync_api import expect, sync_playwright

output = Path(mkdtemp(prefix="gather-review-"))
print(output, flush=True)
base = os.getenv("GATHER_URL", "http://localhost:3000")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, height in [(1440, 960), (768, 1024), (820, 1080), (390, 844), (320, 740)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        for name, path in [
            ("home", "/demo"), ("trip", "/trips/forest"),
            ("city", "/trips/barcelona"), ("beach", "/trips/coast"),
        ]:
            page.goto(base + path)
            expect(page.locator('.shell[data-ready="true"]')).to_be_visible()
            covers = page.locator("img.trip-cover")
            expect(covers).to_have_count(3 if name == "home" else 1)
            covers.evaluate_all("""images => Promise.all(images.map(img => {
                img.loading = 'eager';
                return img.decode();
            }))""")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, path)
            if name != "home":
                if width <= 745:
                    expect(page.locator(".trip-nav a:visible")).to_have_count(3)
                    page.locator(".trip-nav button").click()
                links = page.locator(".trip-nav a")
                expect(links).to_have_count(8)
                assert links.evaluate_all("""links => links.every(link => {
                    const box = link.getBoundingClientRect();
                    return box.left >= 0 && box.right <= innerWidth && box.height >= 44;
                })"""), (width, path)
            page.screenshot(path=output / f"{name}{width}.png", animations="disabled")
        page.get_by_role("link", name="Budget", exact=True).click()
        expect(page.locator('.trip-nav:visible [aria-current="page"]')).to_have_text("Budget")
        page.close()
    browser.close()
