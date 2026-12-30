"""Exercise the physical catalog without touching live analytics or checkout."""
import os
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1440,"height":920})
    page.set_default_timeout(5000)
    page.route("https://ipapi.co/**",lambda route:route.abort())
    page.route("**/api/insights",lambda route:route.fulfill(json={"ok":True}))
    errors = []
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(os.getenv("GATHER_URL","http://127.0.0.1:3000")+"/?memories")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    def choose(name):
        page.locator(".mm-types").get_by_text(name).click()
    def price(amount):
        expect(page.locator(".mm-bar .mm-action")).to_contain_text(amount)
    def snapshot():
        page.wait_for_timeout(350)
        return page.evaluate("JSON.parse(localStorage.getItem('gather-maker-v1'))")
    categories=page.locator(".mm-products button")
    expect(categories).to_have_count(6)
    for i,count in enumerate([4,4,6,4,7,4]):
        categories.nth(i).click()
        pills=page.locator(".mm-types button")
        expect(pills).to_have_count(count)
        heights=set()
        for j in range(count):
            pills.nth(j).click()
            expect(page.locator(".mm-gallery button")).to_have_count(8)
            price(pills.nth(j).locator("small").inner_text().split()[-1])
            heights.add(page.locator(".mm-sheet canvas").evaluate("c=>c.height"))
            page.locator(".mm-gallery button").first.click()
        assert len(heights)==count, heights
    click("Hats")
    choose("Structured Baseball Cap")
    for width in [1440,768,390]:
        page.set_viewport_size({"width":width,"height":920})
        page.wait_for_timeout(250)
        assert page.locator(".mm-work").evaluate("s=>s.scrollWidth<=s.clientWidth+1")
        page.screenshot(path=f"/tmp/catalog-{width}.png")
    page.set_viewport_size({"width":1440,"height":920})
    for n in (2,3):
        click("Next page")
        click("Photos")
        click("Sample photo "+str(n))
    click("Text")
    page.get_by_role("textbox",name="Caption",exact=True).fill("Shared caption")
    choose("Knit Beanie")
    expect(page.locator(".mm-tip")).to_have_text("2 extra photos kept in your tray.")
    click("Text")
    page.get_by_label("Saved text").select_option(label="Shared caption")
    choose("Structured Baseball Cap")
    click("View 3")
    click("Text")
    expect(page.get_by_role("textbox",name="Caption",exact=True)).to_have_value("Shared caption")
    click("Calendars")
    choose("Standing Desk Easel")
    click("Add month")
    price("$21.24")
    page.get_by_label("Finish").select_option("upgrade")
    price("$24.74")
    click("Add to cart")
    click("Increase quantity")
    click("Continue designing")
    choose("Year-at-a-Glance Poster")
    price("$12.99")
    click("Add to cart")
    expect(page.locator(".mm-cart")).to_contain_text("$62.47")
    page.locator(".mm-cart article").first.get_by_text("Edit project").click()
    choose("Magnetic Fridge Calendar")
    price("$15.99")
    click("Update cart")
    expect(page.locator(".mm-cart")).to_contain_text("$44.97")
    page.reload()
    click("Photo Books")
    choose("Pocket Brag Book")
    for _ in range(4):
        click("Add spread")
    price("$14.29")
    data=snapshot()
    assert [(c["design"]["typeId"],c["quantity"]) for c in data["cart"]]==[("fridge",2),("poster",1)]
    assert not errors,errors
    print("29 physical types, galleries, zone switching, text, prices and cart snapshots passed")
    browser.close()
