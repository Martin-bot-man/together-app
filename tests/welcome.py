"""Verify the persistent introduction and brand on both storefronts."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.environ["GATHER_URL"]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (1440,768,390,320):
        page = browser.new_page(viewport={"width":width,"height":900})
        page.set_default_timeout(6000)
        page.route("https://ipapi.co/**", lambda r:r.abort())
        page.route("**/api/insights", lambda r:r.fulfill(json={"waitlist":4,"visits":6}))
        page.goto(base)
        assert page.request.get(base+"/icon.svg").ok
        def check(view):
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),view
            page.screenshot(path=f"/tmp/gather-{view}-{width}.png")
        meet=page.locator('header a[href="/welcome"]')
        expect(meet).to_be_in_viewport()
        check("shop")
        meet.click()
        expect(page.get_by_role("heading",name="What could you make with one photo?")).to_be_visible()
        page.locator("main>img").evaluate("img=>img.decode()")
        check("welcome")
        page.get_by_role("button",name="Join the Waitlist").click()
        expect(page.get_by_label("Email",exact=True)).to_be_visible()
        page.get_by_label("Close waitlist").click()
        page.get_by_text("Try my photo").click()
        page.get_by_text("Open studio",exact=True).click()
        expect(page.locator(".mm-brand")).to_be_visible()
        assert page.locator(".mm-bar").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        if width > 700:
            assert page.locator(".mm-bar").evaluate("el=>getComputedStyle(el).display")=="flex"
        check("editor")
        page.close()
        print(width,"passed")
    browser.close()
