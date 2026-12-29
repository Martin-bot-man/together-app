"""Check page navigation with local project artwork."""
import os
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    for width in (390, 768, 1440, 320):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True)
        page.set_default_timeout(8000)
        page.goto(os.getenv("BETA_URL", "http://127.0.0.1:3286/"))
        page.get_by_text("Create a keepsake").click()
        page.get_by_role("button",name="Classic studio").click()
        editor = page.get_by_role("dialog", name="Gather Memories")
        editor.locator("input[type=file]").set_input_files(["public/trips/sailing.webp", "public/trips/forest.webp"])
        editor.get_by_label("Select photo 2", exact=True).click()
        editor.get_by_label("Page caption").fill("Into the forest")
        for product, count in (("Photobook", 2), ("Calendar", 12)):
            if product == "Calendar":
                editor.get_by_role("button", name="Calendar", exact=True).click()
                editor.get_by_label("Calendar year").select_option("2028")
            editor.get_by_role("button", name="Open "+product.lower()).click()
            reader = page.get_by_role("dialog", name=product+" reader")
            expect(reader).to_be_visible()
            prev = reader.get_by_label("Previous page")
            next_page = reader.get_by_label("Next page")
            expect(prev).to_be_disabled()
            page.wait_for_timeout(300)
            assert reader.evaluate("el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1")
            page.screenshot(path=f"/tmp/gather-{product}-{width}.png")
            next_page.click()
            expect(reader.locator("canvas")).to_have_attribute("aria-label",
                "Page 2 · Into the forest" if count == 2 else "February 2028 · Our best moments")
            page.keyboard.press("ArrowLeft")
            expect(prev).to_be_disabled()
            canvas = reader.locator("canvas")
            canvas.dispatch_event("touchstart", {"touches":[{"identifier":1,"clientX":210,"clientY":200}]})
            canvas.dispatch_event("touchend", {"changedTouches":[{"identifier":1,"clientX":60,"clientY":202}]})
            expect(reader.get_by_text(f"2 of {count}", exact=True)).to_be_visible()
            for _ in range(2,count):
                next_page.click()
            expect(next_page).to_be_disabled()
            expect(reader.get_by_text(f"{count} of {count}", exact=True)).to_be_visible()
            prev.click()
            page.keyboard.press("Home")
            expect(prev).to_be_disabled()
            page.keyboard.press("Escape")
            expect(reader).to_have_count(0)
            expect(editor).to_be_visible()
        print(width, "passed", flush=True)
        page.close()
    browser.close()
