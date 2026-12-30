"""Run on an isolated local preview. Never print invitation links."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.environ["GATHER_URL"]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (1440,768,390):
        p=browser.new_page(viewport={"width":width,"height":960},has_touch=width<700)
        p.set_default_timeout(6500)
        p.route("https://ipapi.co/**",lambda r:r.abort())
        p.route("**/api/insights",lambda r:r.fulfill(json={"ok":True}))
        p.goto(base)
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        def button(name):
            return p.get_by_role("button",name=name,exact=True)
        p.get_by_label("Start photo").set_input_files("public/trips/family.webp")
        expect(p.locator("#products canvas")).to_have_count(7)
        p.get_by_label("Shop by occasion").select_option("Family")
        p.get_by_label("Caption language").select_option("1")
        p.wait_for_timeout(450)
        p.screenshot(path=f"/tmp/ideas{width}.png",full_page=True)
        button("Photo books").last.click()
        frame=button("Cover frame 1")
        expect(frame).to_be_visible()
        handle=p.locator(".mm-resize").first
        handle.scroll_into_view_if_needed()
        p.wait_for_timeout(350)
        rect=handle.bounding_box()
        x,y=rect["x"]+12,rect["y"]+12
        before=frame.bounding_box()["width"]
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x-before*.15,y-20,steps=5)
        p.mouse.up()
        p.wait_for_timeout(200)
        assert frame.bounding_box()["width"]<before*.85
        p.get_by_label("Photo size",exact=True).fill("55")
        button("Fit whole photo").click()
        p.get_by_text("Creative tools",exact=True).click()
        p.get_by_label("Memory link").fill("https://example.org/voice")
        button("Add QR to page").click()
        p.wait_for_timeout(400)
        data=p.evaluate("JSON.parse(localStorage['gather-maker-v1'])")
        cover=data["designs"]["book"]["pages"][0]
        assert cover["text"]=="Familia yetu" and cover["memoryLink"].endswith("/voice")
        assert cover["slots"][0]["frameSize"]==55 and cover["slots"][0]["contain"]
        assert len(data["uploads"])==1
        p.screenshot(path=f"/tmp/resized{width}.png")
        if width==1440:
            p.get_by_text("Gather together",exact=True).click()
            button("Create invite link").click()
            link=p.get_by_label("Contribution link").input_value()
            guest=browser.new_page()
            guest.goto(link)
            guest.get_by_label("Send a photo").set_input_files("public/trips/family.webp")
            expect(guest.get_by_role("status")).to_contain_text("Sent to")
            assert guest.request.post(base+"/api/collection",headers={"X-Gather-Collection":"1"},data={"action":"list","key":link.split("=")[-1]}).status==403
            button("Import new photos").click()
            expect(button("Uploaded photo 2")).to_be_visible()
            button("Close inbox").click()
            expect(button("Create invite link")).to_be_visible()
            guest.close()
            button("Then & Now").click()
            expect(p.locator(".mm-frame")).to_have_count(2)
            button("Pairs").click()
            expect(p.locator(".mm-frame")).to_have_count(1)
            button("Close studio").click()
            p.get_by_label("Currency").select_option("KES")
            button("Caps & hats").last.click()
            expect(button("Add to cart")).to_contain_text("KSh")
            p.get_by_text("Creative tools",exact=True).click()
            button("Remove backdrop").click()
            expect(button("Uploaded photo 3")).to_be_visible()
            button("Text").click()
            p.get_by_label("Text curve").fill("30")
            button("Add to cart").click()
            button("Matching pair").click()
            p.get_by_label("Nairobi pickup").check()
            expect(p.locator(".mm-cart")).to_contain_text("KSh 5,457")
        assert not errors,errors
        print(width,"passed")
        p.close()
