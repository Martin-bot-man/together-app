"""Run only against a fresh isolated server with an empty insights directory."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.environ["GATHER_TEST_ORIGIN"]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    def open_page(path):
        page = browser.new_page()
        page.route("https://ipapi.co/**", lambda route: route.abort())
        page.goto(base + path)
        return page

    first = open_page("/")
    expect(first.locator(".gi-public")).to_contain_text("5,000+ on the waitlist")
    second = open_page("/?memories")
    expect(second.locator(".mm .gi-public")).to_contain_text("5,000+ on the waitlist")
    for email in ["test@example.invalid", "TEST@example.invalid"]:
        second.locator(".mm-join > button").click()
        form = second.locator(".gi-join[open]")
        form.get_by_label("Name").fill("Example")
        form.get_by_label("Email").fill(email)
        form.get_by_text("Join now").click()
        expect(form.get_by_text("You’re on the list")).to_be_visible()
        form.get_by_label("Close waitlist").click()
        expect(second.locator(".gi-public")).to_contain_text("5,000+ on the waitlist")
    first.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(first.locator(".gi-public")).to_contain_text("5,000+ on the waitlist")
    response = first.request.post(base+"/api/insights", headers={"x-gather-insights":"1"}, data={"type":"totals"})
    assert response.json() == {"waitlist":1,"visits":2}
    for width in (390,768,1440):
        for name, page in [("home",first), ("studio",second)]:
            page.set_viewport_size({"width":width,"height":900})
            box = page.locator(".gi-public").bounding_box()
            assert box and box["x"]+box["width"] <= width+1
            expect(page.locator(".gi-public")).not_to_contain_text("visit")
            if name == "home":
                join = page.get_by_role("button",name="Join the Waitlist",exact=True)
                expect(join).to_be_in_viewport()
                expect(page.locator(".gi-public")).to_be_in_viewport()
                join.click()
                expect(page.get_by_role("dialog",name="Join the Waitlist")).to_be_visible()
                page.get_by_label("Close waitlist").click()
            page.locator(".gi-public").scroll_into_view_if_needed()
            page.screenshot(path=f"/tmp/gi-{name}-{width}.png")
    first.route("**/api/insights",lambda r:r.fulfill(json={"waitlist":6123}))
    first.evaluate("window.dispatchEvent(new Event('gather-totals'))")
    expect(first.locator(".gi-public")).to_contain_text("6,123+ on the waitlist")
    first.unroute("**/api/insights")
    first.route("**/api/insights",lambda r:r.fulfill(status=503,json={"available":False}))
    first.evaluate("window.dispatchEvent(new Event('gather-totals'))")
    expect(first.locator(".gi-public")).to_contain_text("6,123+ on the waitlist · last known")
    first.reload()
    expect(first.locator(".gi-public")).to_contain_text("6,123+ on the waitlist · last known")
    first.evaluate("localStorage.removeItem('gather-public-waitlist-v1')")
    first.reload()
    expect(first.locator(".gi-public")).to_contain_text("5,000+ on the waitlist")
    expect(first.locator(".gi-public .gi-faces > span")).to_have_count(4)
    first.get_by_role("button",name="Join the Waitlist",exact=True).click()
    form = first.locator(".gi-join[open]")
    expect(form.locator(".gi-faces > span")).to_have_count(4)
    form.get_by_label("Name").fill("Example")
    form.get_by_label("Email").fill("test@example.invalid")
    form.get_by_text("Join now").click()
    expect(form.get_by_text("Saved on this device")).to_be_visible()
    expect(form.get_by_label("Email")).to_have_value("test@example.invalid")
    first.reload()
    first.get_by_role("button",name="Join the Waitlist",exact=True).click()
    expect(form.get_by_text("This browser has",exact=False)).to_be_visible()
    expect(form.get_by_label("Email")).to_have_value("")
    form.get_by_label("Name").fill("Example")
    form.get_by_label("Email").fill("test@example.invalid")
    form.get_by_text("Join now").click()
    expect(form.get_by_text("Saved on this device")).to_be_visible()
    first.unroute("**/api/insights")
    form.get_by_text("Retry signup").click()
    expect(form.get_by_text("You’re on the list")).to_be_visible()
    form.get_by_label("Close waitlist").click()
    first.evaluate("window.dispatchEvent(new Event('gather-totals'))")
    expect(first.locator(".gi-public")).to_have_text("5,000+ on the waitlist")
    assert first.evaluate("JSON.parse(localStorage.getItem('gather-insights-v1')).signups.length")==0
    browser.close()
    print("Shared totals, duplicate registration, public response and responsive placement passed")
