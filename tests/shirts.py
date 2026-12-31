"""Exercise shirt fit and matching variants on the local shop."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (390, 768, 1440):
        page = browser.new_page(viewport={"width": width, "height": 920})
        page.route("https://ipapi.co/**", lambda route: route.abort())
        page.goto(os.getenv("BETA_URL", "http://localhost:3000"))
        page.get_by_role("button", name="Shirts", exact=True).click()
        page.get_by_role("button", name="Long sleeve T-shirt").click()
        page.get_by_role("button", name="Pine", exact=True).click()
        page.get_by_text("Find my size", exact=False).click()
        page.locator(".mm-shirts").get_by_label("Width").fill("53")
        page.locator(".mm-shirts").get_by_label("Length").fill("73")
        page.get_by_role("button", name="Use closest size · L").click()
        page.get_by_role("button", name="Add to cart").click()
        page.get_by_text("Add another size or colour").click()
        cart = page.locator(".mm-cart")
        cart.get_by_role("combobox", name="Colour", exact=True).select_option("Rose")
        cart.get_by_role("combobox", name="Size", exact=True).select_option("S")
        cart.get_by_role("button", name="Add matching shirt").click()
        expect(cart.locator("article")).to_have_count(2)
        expect(cart.locator("article").first).to_contain_text("Pine · L")
        expect(cart.locator("article").last).to_contain_text("Rose · S")
        page.close()
