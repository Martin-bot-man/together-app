"""Run against the local production server with Playwright and Chromium."""
import os
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 820, "height": 1024})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""
        localStorage.setItem('gather-demo-v1', '{');
        Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError') };
    """)
    page.goto(os.getenv("GATHER_URL", "http://localhost:3000")+"/demo")
    expect(page.locator('.shell[data-ready="true"]')).to_be_visible()
    expect(page.get_by_text("Browser storage unavailable.", exact=False)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_label("Find a trip").fill("no-such-trip")
    expect(page.get_by_text("Nothing here yet")).to_be_visible()
    trigger = page.get_by_role("button", name="New trip", exact=True)
    trigger.focus()
    page.keyboard.press("Enter")
    modal = page.get_by_role("dialog", name="Create a trip")
    expect(modal).to_be_visible()
    page.keyboard.press("Tab")
    assert modal.evaluate("dialog => dialog.contains(document.activeElement)")
    page.keyboard.press("Escape")
    expect(modal).to_have_count(0)
    assert not errors, errors
    browser.close()
    print("Tablet, storage error, empty search and keyboard dialog passed")
