"""Public pitch flow. Only synthetic browser coordinates are used."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv("GATHER_URL", "http://localhost:3000")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, height in [(1440,960), (768,1024), (390,844), (320,740)]:
        page = browser.new_page(viewport=dict(width=width, height=height),
                                geolocation=dict(latitude=-1.286, longitude=36.817))
        page.goto(base)
        expect(page.get_by_role("heading", level=1)).to_contain_text("Plan trips together")
        page.wait_for_function("document.querySelector('figure img')?.naturalWidth > 0")
        page.screenshot(path=f"/tmp/pitch-{width}.png")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_label("City name").fill("Nair")
        page.get_by_role("button", name="Nairobi, KE").first.click()
        expect(page.locator("main [role=status]").first).to_contain_text("city centre")
        page.context.grant_permissions(["geolocation"] if width != 320 else [])
        page.get_by_role("button", name="Use my location").click()
        if width == 320:
            expect(page.locator("main [role=status]").first).to_contain_text("Location unavailable")
        else:
            expect(page.get_by_role("button", name="Nairobi, KE").first).to_be_visible()
        page.get_by_role("link", name="Start planning").click()
        expect(page.get_by_label("First name")).to_be_visible(timeout=15000)
        page.screenshot(path=f"/tmp/register-{width}.png")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
    print("Pitch, city search, location permission and registration entry passed")
