"""Use a preview and Next server sharing an isolated GATHER_INSIGHTS_DIR."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
from uuid import uuid4

directory=Path(os.environ["GATHER_INSIGHTS_DIR"])
assert directory.resolve().is_relative_to(Path("/tmp"))
base=os.environ.get("GATHER_URL","http://127.0.0.1:3493")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1440,"height":920})
    page.set_default_timeout(9000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    if os.getenv("TEST_API_ORIGIN"):
        page.route("**/api/insights",lambda route:route.fulfill(response=route.fetch(url=os.environ["TEST_API_ORIGIN"]+"/api/insights")))
    page.route("https://ipapi.co/**",lambda route:route.fulfill(json={"city":"Sample City","country_name":"Sample Country","region":"East"}))
    page.goto(base+"/?memories")
    studio=page.locator(".mm-work")
    def click(name):
        studio.get_by_role("button",name=name,exact=True).click()
    def snapshot():
        page.wait_for_timeout(330)
        return page.evaluate("JSON.parse(localStorage.getItem('gather-maker-v1'))")
    def pages():
        return snapshot()["designs"]["book"]["pages"]
    click("Next page")
    expect(studio.locator(".mm-leaf")).to_have_count(1)
    expect(studio.locator(".mm-leaf")).to_have_count(0)
    before=pages()
    slots=[s["slotId"] for p in before for s in p["slots"]]
    assert len(set(slots))==len(slots) and len({p["pageId"] for p in before})==len(before)
    click("Page 1 frame 1")
    click("Sample photo 3")
    assert pages()[1]["slots"][0]["id"]==before[2]["slots"][0]["id"]
    studio.get_by_label("Scale",exact=True).fill("2.25")
    studio.get_by_label("Pan X",exact=True).fill("20")
    assert pages()[2:]==before[2:]
    click("Remove")
    after=pages()
    assert not after[1]["slots"][0]["id"] and after[2:]==before[2:]
    assert after[1]["slots"][0]["slotId"]==before[1]["slots"][0]["slotId"]
    box=studio.locator(".mm-document").bounding_box()
    page.mouse.click(box["x"]+box["width"]-8,box["y"]+90)
    expect(studio.get_by_text("Pages 3 – 4",exact=True)).to_be_visible()
    page.keyboard.press("ArrowLeft")
    expect(studio.get_by_text("Pages 1 – 2",exact=True)).to_be_visible()
    print("Page independence, IDs, edge, keyboard and flip passed",flush=True)
    click("Add to cart")
    page.get_by_label("Increase quantity").click()
    expect(page.get_by_text("$77.47")).to_be_visible()
    page.reload()
    click("Cart, 2 items")
    page.get_by_text("Edit project",exact=True).click()
    studio.get_by_label("Project title").fill("Changed project")
    click("Update cart")
    expect(page.locator(".mm-cart article")).to_have_count(1)
    expect(page.locator(".mm-cart")).to_contain_text("Changed project")
    page.get_by_text("Continue designing").click()
    click("Join the Waitlist")
    form=page.locator(".gi-join[open]")
    address="sample-"+uuid4().hex[:10]+"@example.invalid"
    form.get_by_label("Name").fill("Sample Test")
    form.get_by_label("Email").fill(address)
    form.get_by_label("Interest").select_option("Calendars")
    form.get_by_text("Join now").click()
    expect(form.get_by_text("You’re on the list")).to_be_visible()
    page.wait_for_timeout(700)
    print("Cart snapshot, totals, reload, edit and signup passed",flush=True)
    page.goto(base+"/admin")
    page.get_by_label("Owner key").fill("invalid")
    page.get_by_text("View shared report").click()
    expect(page.locator("main").get_by_role("alert")).to_be_visible()
    page.get_by_label("Owner key").fill((directory/"owner-key").read_text().strip())
    page.get_by_text("View shared report").click()
    expect(page.get_by_text(address)).to_be_visible()
    expect(page.get_by_text("Sample City",exact=True)).to_be_visible()
    for w in (390,768,1440):
        page.set_viewport_size({"width":w,"height":950})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert int(page.locator(".gi-cards b").nth(1).inner_text())>0
    with page.expect_download() as event:
        page.get_by_text("Export to CSV").click()
    assert address in Path(event.value.path()).read_text()
    page.get_by_text("Lock",exact=True).click()
    expect(page.get_by_text(address)).to_have_count(0)
    assert not errors,errors
    print("Owner authorization, location, CSV and lock passed",flush=True)
    browser.close()
