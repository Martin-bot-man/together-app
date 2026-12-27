"""Exercise public practice mode on the normal frontend build."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.getenv("GATHER_URL", "http://localhost:3000")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    for width, height in [(1440,940),(768,900),(390,844),(320,740)]:
        page = browser.new_page(viewport=dict(width=width,height=height))
        page.goto(base + "/match")
        page.get_by_role("button", name="Try solo").click()
        page.wait_for_function("document.querySelector('main img')?.naturalWidth > 0")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.wait_for_timeout(300)
        page.screenshot(path=f"/tmp/match-solo-{width}.png")
        for label in ["Like","Skip","Skip","Like","Skip"]:
            page.get_by_role("button", name=label, exact=True).click()
        page.get_by_role("button", name="Lock in picks").click()
        expect(page.get_by_text("Your shortlist")).to_be_visible()
        expect(page.get_by_text("Diani Beach", exact=True)).to_be_visible()
        page.get_by_role("button", name="Pick 2 · Barcelona").click()
        expect(page.get_by_text("Barcelona", exact=True)).to_be_visible()
        expect(page.get_by_text("Nairobi", exact=True)).to_have_count(0)
        page.close()
    browser.close()
    print("Solo play passed at desktop, tablet, mobile and narrow mobile widths")
