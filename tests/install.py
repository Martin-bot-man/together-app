"""Exercise the web app assets, dismissal and native prompt handoff."""
import os
from playwright.sync_api import sync_playwright,expect
base=os.environ["GATHER_URL"]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    for width in [1440,768,390]:
        options={"user_agent":"Mozilla/5.0 (iPhone) Safari/605.1.15"} if width==390 else {}
        p=browser.new_page(viewport={"width":width,"height":860},**options)
        p.set_default_timeout(6500)
        p.route("https://ipapi.co/**",lambda r:r.abort())
        p.route("**/api/insights",lambda r:r.fulfill(json={"waitlist":3,"sold":[]}))
        p.goto(base)
        card=p.get_by_role("complementary",name="Install Gather")
        expect(card).to_be_in_viewport()
        p.screenshot(path=f"/tmp/pwa-{width}.png")
        expect(p.locator('link[rel=manifest]')).to_have_attribute("href","/manifest.webmanifest")
        manifest=p.request.get(base+"/manifest.webmanifest").json()
        apple=p.locator('link[rel=apple-touch-icon]').first.get_attribute("href")
        assert apple
        assert any(icon.get("purpose")=="maskable" for icon in manifest["icons"])
        for icon in [*manifest["icons"],{"src":apple,"sizes":"180x180"}]:
            data=p.request.get(base+icon["src"]).body()
            assert data.startswith(b"\x89PNG")
            assert [int.from_bytes(data[i:i+4],"big") for i in (16,20)]==list(map(int,icon["sizes"].split("x")))
        p.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r)")
        card.get_by_text("Not now").click()
        p.reload()
        install=p.get_by_role("button",name="Install Gather",exact=True)
        expect(install).to_be_visible()
        expect(card).to_have_count(0)
        install.click()
        if width==390:
            install.click()
            expect(card).to_contain_text("Safari")
            card.get_by_text("Close").click()
        else:
            p.evaluate("""() => {
                window.calls=0;
                const e=new Event('beforeinstallprompt',{cancelable:true});
                e.prompt=async()=>{window.calls++};
                e.userChoice=Promise.resolve({outcome:'accepted'});
                window.dispatchEvent(e);
            }""")
            assert p.evaluate("window.calls")==0
            install.click()
            expect(card).to_have_count(0)
            assert p.evaluate("window.calls")==1
        p.close()
        print(width,"passed")
    browser.close()
