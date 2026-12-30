"""Test the studio using only bundled travel photos."""
import os
from playwright.sync_api import expect, sync_playwright

base=os.getenv("BETA_URL","http://127.0.0.1:3000")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in [1440,768,390,320]:
        page=browser.new_page(viewport={"width":width,"height":920},has_touch=width<700)
        page.set_default_timeout(9000)
        page.route("https://ipapi.co/**",lambda route:route.abort())
        page.route("**/api/insights",lambda route:route.fulfill(json={"ok":True}))
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(base)
        studio=page.get_by_role("dialog",name="Gather MemoryMaker")
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        def check(view):
            page.wait_for_timeout(200)
            assert studio.evaluate("s=>s.scrollWidth<=s.clientWidth+1"),view
            assert page.locator(".mm-body").evaluate("s=>s.scrollWidth<=s.clientWidth+1"),view
            assert page.locator(".mm-sheet").first.bounding_box()["width"]>60
            page.screenshot(path=f"/tmp/mm-{view}-{width}.png")
        def data():
            page.wait_for_timeout(300)
            return page.evaluate("JSON.parse(localStorage.getItem('gather-maker-v1'))")
        click("Create a keepsake")
        expect(studio.locator(".mm-thumbs button")).to_have_count(8)
        check("home")
        studio.get_by_label("Project title").fill("Zanzibar")
        click("Next page")
        expect(studio.locator(".mm-sheet")).to_have_count(2)
        check("spread")
        click("Page 2 frame 1")
        click("Layouts")
        click("Grid collage")
        expect(studio.locator(".mm-frame")).to_have_count(6)
        click("Undo")
        expect(studio.locator(".mm-frame")).to_have_count(3)
        click("Redo")
        click("Page 2 frame 2")
        click("Sample photo 2")
        assert data()["designs"]["book"]["pages"][2]["slots"][1]["id"]=="4"
        if width==1440:
            studio.get_by_label("Sample photo 5").drag_to(studio.get_by_label("Page 2 frame 3"))
            assert data()["designs"]["book"]["pages"][2]["slots"][2]["id"]=="5"
        studio.get_by_label("Scale",exact=True).fill("1.8")
        click("Backgrounds")
        click("Background #f9dab3/#ffebe8")
        click("Double")
        click("Embellishments")
        click("♥")
        click("Text")
        click("Edit on canvas")
        page.get_by_label("Edit caption on page").fill("The spice market")
        page.keyboard.press("Escape")
        click("Align left")
        click("Photos")
        studio.locator("input[type=file]").set_input_files(["public/trips/sailing.webp","public/trips/forest.webp"])
        expect(studio.get_by_label("Uploaded photo 1")).to_be_visible()
        click("Arrange my photos")
        assert all(any(s["id"]==photo for p in data()["designs"]["book"]["pages"] for s in p["slots"]) for photo in data()["uploads"])
        page.reload()
        click("Create a keepsake")
        expect(studio.get_by_label("Project title")).to_have_value("Zanzibar")
        assert data()["designs"]["book"]["pages"][2]["text"]=="The spice market"
        expect(studio.locator(".mm-thumbs button")).to_have_count(10)
        click("Preview")
        preview=page.get_by_role("dialog",name="Hardcover Lay-Flat preview")
        expect(preview.locator(".mm-frame")).to_have_count(0)
        page.keyboard.press("ArrowLeft")
        expect(preview.get_by_text("Front cover")).to_be_visible()
        box=preview.locator(".mm-sheet canvas").bounding_box()
        page.mouse.move(box["x"]+box["width"]*.8,box["y"]+110)
        page.mouse.down()
        page.mouse.move(1,box["y"]+110,steps=10)
        page.mouse.up()
        expect(preview.locator(".mm-sheet")).to_have_count(2)
        if width==1440:
            with page.expect_download() as event:
                click("Download PDF")
            event.value.save_as("/tmp/mm-book.pdf")
        click("Close panel")
        for name in ["Custom Mug","Tote Bag","Wall Calendar"]:
            if name=="Custom Mug": click("Mugs, Totes & Decor")
            if name=="Wall Calendar": click("Calendars")
            if name=="Tote Bag": studio.locator(".mm-types").get_by_text("Gusseted Tote").click()
            check(name.split()[0])
            if name=="Custom Mug":
                studio.get_by_label("Rotate mug").fill("50")
            if name=="Wall Calendar":
                studio.get_by_label("Calendar year").select_option("2028")
            click("Next page")
            expect(studio.locator(".mm-nav").get_by_text("February 2028" if name=="Wall Calendar" else "Back",exact=True)).to_be_visible()
        if width==1440:
            click("Preview")
            with page.expect_download() as event:
                click("Download PDF")
            event.value.save_as("/tmp/mm-calendar.pdf")
            click("Close panel")
        click("Add to cart")
        click("Increase quantity")
        expect(page.get_by_text("$49.98",exact=True).first).to_be_visible()
        click("Decrease quantity")
        click("Remove item")
        expect(page.get_by_text("Your cart is empty.")).to_be_visible()
        click("Continue designing")
        click("Add to cart")
        click("Proceed to Checkout")
        form=page.locator(".mm-checkout")
        for key,value in {"name":"Demo User","email":"demo@example.invalid","phone":"1234567890","address":"42 Example Road"}.items():
            form.locator(f"[name={key}]").fill(value)
        click("Confirm demo order")
        expect(page.get_by_text("Demo order confirmed",exact=False)).to_be_visible()
        assert not errors,errors
        page.close()
        print(width,"passed",flush=True)
    browser.close()
