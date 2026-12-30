"""Run on the local beta with synthetic projects made from Gather's own art."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv("BETA_URL", "http://127.0.0.1:3286/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (390, 768, 1440, 320):
        page = browser.new_page(viewport={"width":width,"height":900})
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda e: errors.append(e))
        page.goto(base)
        start = page.get_by_text("Create a keepsake")
        start.wait_for()
        page.evaluate("Promise.all(Array.from(document.images,i=>{i.loading='eager';return i.decode()}))")
        start.locator("../..").screenshot(path=f"/tmp/memory-home-{width}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        start.click()
        page.get_by_role("button",name="Classic studio").click()
        editor = page.get_by_role("dialog", name="Gather Memories")
        def click(name):
            editor.get_by_role("button", name=name, exact=True).click()
        expect(editor.get_by_role("button",name="PDF")).to_be_disabled()
        requests = []
        page.on("request",lambda r: requests.append(r.method) if r.url.startswith("http") and "/api/insights" not in r.url and "ipapi.co" not in r.url else None)
        picker=editor.locator("input[type=file]")
        picker.set_input_files(dict(name="bad.jpg",mimeType="image/jpeg",buffer=b"bad"))
        expect(editor.get_by_role("status")).to_contain_text("skipped")
        picker.set_input_files(["public/trips/sailing.webp","public/trips/forest.webp"])
        click("Select photo 2")
        editor.get_by_label("Page caption").fill("Day two")
        click("Earlier")
        click("Later")
        expect(editor.get_by_label("Page caption")).to_have_value("Day two")
        click("Select photo 1")
        editor.get_by_label("Project title").fill("Diani in December")
        editor.get_by_label("Frame colour").select_option(label="Terracotta")
        for product in ["Photobook","Mug","Towel","Mat"]:
            click(product)
            assert editor.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            editor.evaluate("el=>el.scrollTop=0")
            page.wait_for_timeout(270)
            if width==390 or product=="Mug":
                page.screenshot(path=f"/tmp/memory-{product}-{width}.png")
            if width!=390:
                continue
            with page.expect_download() as event:
                click("PDF" if product=="Photobook" else "JPEG")
            file=event.value
            data=Path(file.path()).read_bytes()
            assert data.startswith(b"%PDF" if product=="Photobook" else bytes.fromhex("ffd8"))
            if product=="Photobook":
                assert data.count(b"/Type /Page ")==2
                file.save_as("/tmp/gather-sample.pdf")
        editor.get_by_text("Adjust crop").click()
        editor.get_by_label("Zoom").fill("1.5")
        editor.get_by_label("Rotate preview").fill("34")
        page.once("dialog",lambda d:d.accept())
        click("Save draft")
        expect(editor.get_by_role("status")).to_contain_text("Draft saved")
        click("Add to demo bag")
        click("Simulate checkout")
        expect(editor.get_by_text("Simulation complete")).to_be_visible()
        click("Keep creating")
        click("Remove")
        click("Remove")
        expect(editor.get_by_text("Add to demo bag")).to_be_disabled()
        page.once("dialog",lambda d:d.accept())
        click("Close studio")
        expect(editor).to_have_count(0)
        assert not requests,requests
        page.reload()
        start.click()
        page.get_by_role("button",name="Classic studio").click()
        click("Restore draft")
        expect(editor.get_by_role("status")).to_contain_text("Draft restored")
        expect(editor.get_by_label("Project title")).to_have_value("Diani in December")
        expect(editor.get_by_label("Zoom")).to_have_value("1.5")
        page.once("dialog",lambda d:d.accept())
        click("Delete draft")
        expect(editor.get_by_role("status")).to_contain_text("cleared")
        assert not errors,errors
        page.close()
        print(width,"Memories passed",flush=True)
    browser.close()
