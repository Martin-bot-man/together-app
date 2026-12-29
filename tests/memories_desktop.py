"""Real mouse input, including drags that finish outside the page."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for product in ("photobook","calendar"):
        page = browser.new_page(viewport={"width":1440,"height":960})
        page.set_default_timeout(7000)
        page.goto(os.getenv("BETA_URL","http://127.0.0.1:3000"))
        page.get_by_text("Create a keepsake").click()
        page.get_by_role("button",name="Classic studio").click()
        studio = page.get_by_role("dialog",name="Gather Memories")
        if product=="calendar":
            studio.get_by_role("button",name="Calendar",exact=True).click()
        studio.get_by_text("Try sample "+product).click()
        reader = page.get_by_role("dialog",name=product.capitalize()+" reader")
        for area in (reader,studio):
            previous = area.get_by_label("Previous page" if area==reader else "Previous preview page")
            expect(previous).to_be_disabled()
            canvas=area.locator("canvas")
            page.wait_for_timeout(450)
            box=canvas.bounding_box()
            y=box["y"]+box["height"]/2
            x=box["x"]+box["width"]*.8
            page.mouse.click(x,y)
            expect(previous).to_be_enabled()
            previous.click()
            page.wait_for_timeout(450)
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(2,y,steps=12)
            page.mouse.up()
            print(product,"reader" if area==reader else "studio","drag:",previous.is_enabled(),flush=True)
            expect(previous).to_be_enabled(timeout=1000)
            if area==reader:
                reader.get_by_label("Close reader").click()
        page.close()
    browser.close()
