"""Check Gather stories and fitted artwork on every hat view."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (1440,768,390):
        page=browser.new_page(viewport={"width":width,"height":900})
        page.set_default_timeout(7000)
        page.route("https://ipapi.co/**",lambda r:r.abort())
        page.route("**/api/insights",lambda r:r.fulfill(json={"ok":True}))
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto(os.environ["GATHER_URL"])
        def click(label):
            page.get_by_role("button",name=label,exact=True).click()
        click("The memories")
        page.locator("figure img").evaluate("el=>el.decode()")
        page.screenshot(path=f"/tmp/family-{width}.png")
        click("The trip")
        page.get_by_role("link",name="Memories",exact=True).click()
        page.locator('[data-shape="hat"]').click()
        for name,views in [("dad",2),("cap",3),("trucker",2),("bucket",2),("beanie",1),("visor",1)]:
            page.locator(".mm-types button").nth(["dad","cap","trucker","bucket","beanie","visor"].index(name)).click()
            for n in range(views):
                if n:
                    click("Next page")
                hat=page.locator(".mm-document .mm-hat")
                hat.locator("img").evaluate("el=>el.decode()")
                assert hat.get_attribute("data-shot").startswith(name+"-")
                assert hat.locator(".mm-patch").bounding_box()["width"]>40
                if width==1440:
                    hat.screenshot(path=f"/tmp/fit-{name}-{n}.png")
                if name=="cap" and n==0:
                    page.screenshot(path=f"/tmp/cap-{width}.png")
                    click("Preview")
                    with page.expect_download() as event:
                        click("Download mockup")
                    event.value.save_as(f"/tmp/hat-export-{width}.jpg")
                    click("Close panel")
                if name=="dad" and n==1:
                    click("Preview")
                    expect(page.locator(".mm-preview .mm-patch")).to_have_count(0)
                    click("Close panel")
        click("Add to cart")
        expect(page.locator(".mm-cart .mm-hat")).to_have_attribute("data-shot","visor-front")
        assert not errors,errors
        page.close()
        print(width,"passed",flush=True)
    browser.close()
