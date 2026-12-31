"""Check crop controls against the bundled samples, without uploading photos."""
import os
import time
from playwright.sync_api import expect, sync_playwright

base = os.getenv("BETA_URL", "http://localhost:3000")
products = dict(book="Photo books", shirt="Shirts", hat="Caps & hats", mug="Mugs", calendar="Calendars", bedding="Bedding & blankets", decor="Wall art", mat="Mats", tote="Bags")
def saved_pages(page, product, zoom):
    for _ in range(60):
        project = page.evaluate("JSON.parse(localStorage.getItem('gather-maker-v1'))")
        if project:
            pages = project["designs"][product]["pages"]
            if pages[0]["slots"][0]["zoom"] == zoom:
                return pages
        time.sleep(.1)
    raise AssertionError(f"{product} did not persist zoom {zoom}")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for i, product in enumerate(products):
        width = (390, 768, 1440)[i % 3]
        page = browser.new_page(viewport={"width": width, "height": 920})
        page.route("https://ipapi.co/**", lambda route: route.abort())
        print(product, flush=True)
        page.set_default_timeout(8000)
        page.goto(base)
        page.locator("#products").get_by_role("button", name=products[product], exact=True).click()
        button = page.get_by_role("button", name="Position photo")
        button.click()
        editor = page.get_by_role("dialog", name="Position photo")
        editor.get_by_text("Fit whole photo", exact=True).click()
        expect(editor).to_contain_text("Whole photo visible")
        editor.get_by_text("Cancel", exact=True).click()
        expect(editor).not_to_be_visible()
        button.click()
        editor.get_by_role("slider").press("End")
        frame = editor.locator("canvas").bounding_box()
        x, y = frame["x"] + frame["width"]/2, frame["y"] + frame["height"]/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+20, y)
        page.mouse.up()
        if product == "book":
            editor.get_by_text("Black & white", exact=True).click()
            for option in editor.get_by_role("checkbox").all():
                option.check()
        editor.get_by_role("button", name="Apply").click()
        pages = saved_pages(page, product, 4)
        assert pages[0]["slots"][0]["x"] < 50
        if product == "book":
            assert all(s["contain"] and s["saturation"] == 0
                       for p in pages[1:] for s in p["slots"] if s["id"])
            page.get_by_role("button", name="Undo", exact=True).click()
            saved_pages(page, product, 1)
        page.close()
