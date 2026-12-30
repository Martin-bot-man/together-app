"""Test the public travel and photo journeys with local example data."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.getenv("GATHER_URL","http://127.0.0.1:3000").rstrip("/")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in [1440,768,390,320]:
        page=browser.new_page(viewport={"width":width,"height":900})
        page.set_default_timeout(7000)
        page.route("https://ipapi.co/**",lambda r:r.abort())
        page.route("**/api/insights",lambda r:r.fulfill(json={"visits":14,"waitlist":3}))
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        def check(name):
            page.wait_for_timeout(250)
            page.screenshot(path=f"/tmp/redesign-{name}-{width}.png")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.goto(base)
        expect(page.locator("h1").first).to_contain_text("Plan trips together")
        page.wait_for_function("document.querySelector('figure img')?.naturalWidth > 0")
        check("home")
        page.locator("#destination").fill("Nanyuki")
        page.get_by_label("Departure",exact=True).fill("2027-08-01")
        page.get_by_label("Return",exact=True).fill("2027-08-08")
        page.get_by_label("Travellers",exact=True).fill("4")
        page.get_by_role("button",name="Plan a trip",exact=True).click()
        expect(page.get_by_text("Draft saved on this browser")).to_be_visible()
        page.reload()
        page.get_by_text("Find guides",exact=True).click()
        expect(page.get_by_label("Explore Nanyuki",exact=True)).to_be_visible()
        page.get_by_role("link",name="Discover",exact=True).click()
        expect(page.locator("h1").first).to_have_text("Discover destinations")
        check("discover")
        page.get_by_role("link",name="Memories",exact=True).click()
        expect(page.locator("h1").first).to_have_text("Gather Memories")
        check("store")
        page.get_by_role("button",name="Calendars",exact=False).first.click()
        expect(page.locator(".mm-document")).to_have_attribute("data-product","calendar")
        page.get_by_role("button",name="Close studio").click()
        page.get_by_role("link",name="Plan a trip",exact=True).click()
        expect(page.get_by_text("Nanyuki · 4 travellers")).to_be_visible()
        if page.get_by_role("link",name="Account",exact=True).count():
            page.route("**/api/v1/trips?*",lambda r:r.fulfill(json={"results":[],"count":0,"next":None}))
            page.get_by_text("Continue in My Trips",exact=False).click()
            expect(page.get_by_label("Destination",exact=True)).to_have_value("Nanyuki")
            expect(page.get_by_label("Start date")).to_have_value("2027-08-01")
            expect(page.get_by_label("Return date")).to_have_value("2027-08-08")
            expect(page.get_by_label("Private notes")).to_have_value("4 travellers")
        assert not errors,errors
        page.close()
        print(width,"passed",flush=True)
    browser.close()
