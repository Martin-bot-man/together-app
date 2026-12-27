import os
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, **({"executable_path": os.environ["CHROMIUM_PATH"]} if "CHROMIUM_PATH" in os.environ else {}))
    page = browser.new_page(viewport={"width":390,"height":844})
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    url = os.environ.get("GATHER_URL","http://localhost:3000")
    page.goto(url+"/demo")
    expect(page.locator('.shell[data-ready="true"]')).to_be_visible(timeout=15000)
    page.get_by_label("Find a trip").fill("Cabins")
    expect(page.locator(".trip-card")).to_have_count(1)
    page.goto(url+"/trips/forest/decisions")
    expect(page.locator('.shell[data-ready="true"]')).to_be_visible(timeout=15000)
    page.get_by_role("button",name="Add",exact=True).first.click()
    page.get_by_label("Maximum budget (USD)").fill("100")
    page.get_by_role("button",name="Nature",exact=True).click()
    page.get_by_role("button",name="Save preferences").click()
    for title,amount in [("Cabin hike","70"),("Luxury hotel","250")]:
        page.get_by_role("button",name="Option",exact=True).click()
        page.get_by_label("Option name").fill(title)
        page.get_by_label("Estimated cost per person (USD)").fill(amount)
        page.get_by_role("button",name="Nature",exact=True).click()
        page.get_by_role("button",name="Save option").click()
    expect(page.get_by_text("Cabin hike is the leading option.")).to_be_visible()
    page.get_by_role("button",name="Create decision poll").click()
    page.get_by_role("link",name="Polls",exact=True).click()
    expect(page.get_by_text("Which plan should we choose?")).to_be_visible()
    page.reload()
    expect(page.locator('.shell[data-ready="true"]')).to_be_visible(timeout=15000)
    expect(page.get_by_text("Which plan should we choose?")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"Horizontal overflow"
    assert not errors, errors
    print("Decision centre: search, preference, rankings, poll creation, persistence and mobile checks passed")
    browser.close()
