"""Exercise resizing, saved interiors, pricing and exported pages."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.environ["GATHER_URL"]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in (1440,768,390,320):
        p=browser.new_page(viewport={"width":width,"height":920})
        p.set_default_timeout(8000)
        p.route("https://ipapi.co/**",lambda r:r.abort())
        p.route("**/api/insights",lambda r:r.fulfill(json={"sold":[],"waitlist":2}))
        p.goto(base+"/?product=book")
        def button(name):
            return p.get_by_role("button",name=name,exact=True)
        length=p.get_by_label("Book length")
        jump=p.get_by_label("Go to page")
        for n,price in [(25,"41.24"),(50,"72.49"),(100,"134.99")]:
            length.select_option(str(n))
            expect(button("Add to cart")).to_contain_text(price)
            jump.select_option(str(n))
            expect(button("Next page")).to_be_disabled()
            expect(p.locator(".mm-sheet")).to_have_count(1 if n==25 else 2)
        button("Text").click()
        p.get_by_label("Caption",exact=True).fill("One hundred")
        length.select_option("25")
        p.wait_for_timeout(400)
        p.reload()
        expect(length).to_have_value("25")
        length.select_option("100")
        jump.select_option("100")
        button("Text").click()
        expect(p.get_by_label("Caption",exact=True)).to_have_value("One hundred")
        assert p.locator(".mm-work").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        p.wait_for_timeout(550)
        p.screenshot(path=f"/tmp/booksize-{width}.png")
        if width==1440:
            button("Preview").click()
            with p.expect_download(timeout=45000) as download:
                button("Download PDF").click()
            assert download.value.path().read_bytes().count(b"/Type /Page ")==101
            button("Close panel").click()
        button("Add to cart").click()
        expect(p.locator(".mm-cart")).to_contain_text("Cover + 100 pages")
        p.close()
        print(width,"passed")
    browser.close()
