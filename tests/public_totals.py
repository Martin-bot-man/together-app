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
    expect(first.locator(".gi-public")).to_contain_text("1 visit")
    second = open_page("/?memories")
    expect(second.locator(".mm .gi-public")).to_contain_text("2 visits")
    for email in ["test@example.invalid", "TEST@example.invalid"]:
        second.locator(".mm-join > button").click()
        form = second.locator(".gi-join[open]")
        form.get_by_label("Name").fill("Example")
        form.get_by_label("Email").fill(email)
        form.get_by_text("Join now").click()
        expect(form.get_by_text("You’re on the list")).to_be_visible()
        form.get_by_label("Close waitlist").click()
        expect(second.locator(".gi-public")).to_contain_text("1 on the waitlist")
    first.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(first.locator(".gi-public")).to_contain_text("1 on the waitlist")
    response = first.request.post(base+"/api/insights", headers={"x-gather-insights":"1"}, data={"type":"totals"})
    assert response.json() == {"waitlist":1,"visits":2}
    for width in (390,768,1440):
        for name, page in [("home",first), ("studio",second)]:
            page.set_viewport_size({"width":width,"height":900})
            box = page.locator(".gi-public").bounding_box()
            assert box and 0 <= box["y"] < 200 and box["x"]+box["width"] <= width+1
            page.screenshot(path=f"/tmp/gi-{name}-{width}.png")
    browser.close()
    print("Shared totals, duplicate registration, public response and responsive placement passed")
