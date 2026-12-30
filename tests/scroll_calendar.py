"""Exercise scroll position, city layout and photo calendars using sample artwork."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base=os.environ.get("BETA_URL","http://127.0.0.1:3286/")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium")
    for w in (1680, 768, 390, 320):
        page=b.new_page(viewport={"width":w,"height":980 if w>800 else 850})
        page.set_default_timeout(12000)
        page.goto(base)
        page.locator("#play").wait_for()
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        expect(page.locator("img").first).to_be_attached()
        page.evaluate("Promise.all(Array.from(document.images,async i=>{i.loading='eager';try{await i.decode()}catch{await i.decode()}}))")
        for fraction in (0,.5,1):
            page.evaluate("f=>window.scrollTo(0,f*document.body.scrollHeight)",fraction)
            page.wait_for_timeout(120)
            assert abs(page.locator("header").first.bounding_box()["y"])<1
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("document.querySelector('header').contains(document.elementFromPoint(innerWidth/2,30))")
        page.evaluate("document.querySelector('#play').scrollIntoView()")
        page.screenshot(path=f"/tmp/lower-{w}.png")
        if page.locator("#cities").count():
            assert page.locator("#cities").bounding_box()["y"]<page.locator("footer").bounding_box()["y"]
            if w>800:assert page.get_by_text("Play Trip Match").first.bounding_box()["width"]<280
        page.get_by_role("button",name="Create a keepsake",exact=True).click()
        page.get_by_role("button",name="Classic studio").click()
        editor=page.get_by_role("dialog",name="Gather Memories")
        editor.get_by_role("button",name="Calendar",exact=True).click()
        editor.locator("input[type=file]").set_input_files(["public/trips/sailing.webp","public/trips/forest.webp"])
        editor.get_by_label("Calendar year").select_option("2028")
        editor.get_by_label("Preview month").select_option(label="February")
        first=editor.get_by_label("Select photo 1",exact=True)
        first.click()
        editor.get_by_label("Preview month").select_option(label="October")
        editor.get_by_label("Preview month").select_option(label="February")
        expect(first).to_have_attribute("aria-pressed","true")
        expect(editor.get_by_label("February 2028 Calendar preview")).to_be_visible()
        editor.evaluate("el=>el.scrollTop=0")
        assert editor.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.screenshot(path=f"/tmp/calendar-{w}.png")
        if w==1680 and not os.getenv("SKIP_EXPORT"):
            with page.expect_download(timeout=30000) as event:
                editor.get_by_text("PDF",exact=True).click()
            file=Path("/tmp/calendar2028.pdf")
            event.value.save_as(file)
            assert file.read_bytes().count(b"/Type /Page ")==12
        page.close()
        print(w,"passed",flush=True)
    b.close()
