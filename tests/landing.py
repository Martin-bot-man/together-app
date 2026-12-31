"""Photo storefront, placement, crop and saved cap mockups."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (1440,768,390,320):
        page=browser.new_page(viewport={"width":width,"height":920},has_touch=width<700)
        page.set_default_timeout(8000)
        page.route("https://ipapi.co/**",lambda r:r.abort())
        page.route("**/api/insights",lambda r:r.fulfill(json={"visits":5,"waitlist":3}))
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        def read():
            page.wait_for_timeout(350)
            return page.evaluate("JSON.parse(localStorage.getItem('gather-maker-v1'))")
        page.goto(os.environ["GATHER_URL"])
        expect(page.locator("h1")).to_contain_text("Your photos")
        assert "trip" not in page.locator("body").inner_text().lower()
        page.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.screenshot(path=f"/tmp/photos-{width}.png",full_page=True)
        if width<=960: click("Open menu")
        page.locator("#shop-nav").get_by_role("button",name="Caps & hats").click()
        page.get_by_label("Upload photos").set_input_files("public/trips/family.webp")
        click("Uploaded photo 1")
        page.locator(".mm-document img").evaluate("el=>el.decode()")
        page.locator(".mm-body").evaluate("el=>el.scrollTop=0")
        def drag(selector,dx,dy):
            rect=page.locator(selector).first.bounding_box()
            x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
            if width<700:
                session=page.context.new_cdp_session(page)
                for kind,points in [("touchStart",[{"x":x,"y":y}]),("touchMove",[{"x":x+dx,"y":y+dy}]),("touchEnd",[])]:
                    session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
                session.detach()
            else:
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x+dx,y+dy,steps=4)
                page.mouse.up()
        drag(".mm-document .mm-frame",18,4)
        drag(".mm-handle",-9,0)
        saved=read()["designs"]["hat"]["pages"]
        assert saved[0]["patchX"]>0 and saved[0]["patchSize"]<100,saved[0]
        assert "patchX" not in saved[1]
        page.get_by_label("Style",exact=True).select_option("oval")
        page.get_by_label("Design tilt").fill("9")
        click("Adjust")
        page.get_by_label("Saturation",exact=True).fill("0")
        click("Mirror")
        click("Rotate 90°")
        page.screenshot(path=f"/tmp/photo-cap-{width}.png")
        front=read()["designs"]["hat"]["pages"][0]
        assert front["slots"][0]["rotation"]==90 and front["slots"][0]["mirror"]
        click("Add to cart")
        click("Continue designing")
        click("Centre")
        copy=read()["cart"][0]["design"]["pages"][0]
        assert copy.pop("pageId")!=front.pop("pageId")
        assert copy["slots"][0].pop("slotId")!=front["slots"][0].pop("slotId")
        assert copy==front
        page.reload()
        click("Open studio")
        expect(page.locator(".mm-document")).to_have_attribute("data-product","hat")
        expect(page.get_by_label("Style",exact=True)).to_have_value("oval")
        assert not errors,errors
        print(width,"passed",flush=True)
        page.close()
    browser.close()
