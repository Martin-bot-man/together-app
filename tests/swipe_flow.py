"""Run inside the isolated account harness. Never output an invite."""
from playwright.sync_api import expect


def check_swipes(browser, context, base):
    host = context.new_page()
    host.goto(base + "/match")
    host.get_by_role("button", name="Start group round").click()
    share = host.get_by_label("Round invitation")
    url = share.input_value()
    assert url.startswith(base + "/match#invite=")
    pages = [browser.new_page(viewport={"width": w, "height": 900}, has_touch=True)
             for w in (390, 768)]
    for guest in pages:
        guest.goto(url)
        expect(guest.get_by_role("button", name="Like", exact=True)).to_be_visible()
        assert guest.url == base + "/match"
        assert url not in guest.evaluate("JSON.stringify(localStorage)")
        expect(guest.get_by_label("Round invitation")).to_have_count(0)
    host.set_viewport_size(dict(width=1440,height=940))
    for page in [host, *pages]:
        width = page.viewport_size["width"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.wait_for_function("document.querySelector('main img')?.naturalWidth > 0")
        page.wait_for_timeout(300)
        page.screenshot(path=f"/tmp/trip-match-{width}.png", mask=[share] if page == host else [])

    def click(page, label):
        page.get_by_role("button", name=label, exact=True).click(timeout=5000)

    def swipe(guest, delta):
        session = guest.context.new_cdp_session(guest)
        rect = guest.get_by_role("heading", name="Diani Beach").bounding_box()
        x, y = rect["x"] + rect["width"]/2, rect["y"]-75
        for event, shift in [("touchStart",0),("touchMove",delta/2),("touchMove",delta),("touchEnd",delta)]:
            session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints":
                         [] if event == "touchEnd" else [{"x": x+shift, "y": y}]})
        session.detach()
        expect(guest.get_by_role("heading", name="Nairobi")).to_be_visible()

    swipe(pages[0], -105)
    click(pages[0], "Undo")
    swipe(pages[0], 105)
    for page, choices in [(host, "11000"), (pages[0], "0010"), (pages[1], "10001")]:
        for pick in choices:
            click(page, "Like" if pick=="1" else "Skip")
        click(page, "Lock in picks")
        if page != pages[1]:
            expect(page.get_by_text("Picks locked in")).to_be_visible()
            expect(page.get_by_text("Everyone agrees!")).to_have_count(0)
    for page in [pages[1],host,pages[0]]:
        expect(page.get_by_text("Everyone agrees!")).to_be_visible(timeout=16000)
        expect(page.get_by_text("Diani Beach", exact=True)).to_be_visible()
        expect(page.get_by_text("3 of 3 liked this")).to_be_visible()
    host.once("dialog", lambda dialog: dialog.accept())
    click(host, "End round")
    expect(host.get_by_text("Start group round")).to_be_visible()
    pages[0].goto("about:blank")
    pages[0].goto(url)
    expect(pages[0].locator("main [role=alert]")).to_contain_text("closed")
    for page in [host,*pages]:
        page.close()
    print("Trip Match touch gestures, undo, independent picks, automatic reveal and revocation passed")
