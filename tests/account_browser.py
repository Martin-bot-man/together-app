"""Use backend Python with Playwright available. See docs/ARCHITECTURE.md."""
import os
import re
import secrets
import sys
import uuid
from pathlib import Path
from threading import Event, Thread
from wsgiref.simple_server import WSGIRequestHandler, make_server

from playwright.sync_api import expect, sync_playwright

base = "http://127.0.0.1:3491"
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "gather-backend"))
os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings.testing"
from django.conf import settings

settings.DATABASES["default"]["NAME"] = "gather_test_db"
settings.ALLOWED_HOSTS = ["127.0.0.1"]
settings.CSRF_TRUSTED_ORIGINS = [base]
settings.GATHER_FRONTEND_URL = base
settings.SESSION_ENGINE = "django.contrib.sessions.backends.cache"

from django.core.wsgi import get_wsgi_application
from django.core import mail
from django.db import connection
from django.contrib.auth import get_user_model


class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass


def synthetic_password():
    # Avoid accidental similarity to the hexadecimal synthetic email address.
    return "".join(secrets.choice("ghijklmnopqrstuvwxyz") for _ in range(28)) + "!A2"


def exercise():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_context().new_page()
        page.on("response", lambda r: print(r.request.method, r.status, flush=True)
                if "/api/v1/auth/" in r.url else None)

        def click(name):
            page.get_by_role("button", name=name, exact=True).click(timeout=5000)

        def fill(name, value):
            page.get_by_label(name, exact=True).fill(value, timeout=5000)

        def open_link():
            fragment = re.search(r"/(?:verify-email|reset-password)#[^\s]+", mail.outbox[-1].body)
            assert fragment
            page.goto(base + fragment.group())
            page.wait_for_function("!location.hash", timeout=5000)

        page.route("**/api/v1/auth/me", lambda route: route.fulfill(status=500), times=1)
        page.goto(base + "/account")
        expect(page.get_by_text("We couldn’t connect to your account.")).to_be_visible()
        expect(page.get_by_role("link", name="Try my photo")).to_have_attribute("href", "/")
        expect(page.get_by_role("link", name="Join the waitlist for early print offers")).to_have_attribute("href", "/#waitlist")
        click("Reconnect")
        expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
        if not connected.wait(5):
            raise RuntimeError("Next must proxy to the isolated test server")
        for w in (390, 768, 1440):
            page.set_viewport_size(dict(width=w, height=900))
            expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=f"/tmp/gather-signin-{w}.png")
        page.goto(base + "/register")
        fill("First name", "   ")
        fill("Last name", "Traveler")
        fill("Email", email)
        fill("Password", password)
        click("Create account")
        expect(page.locator("main [role=alert]")).to_contain_text("first name")
        fill("First name", "Test")
        fill("Last name", "Traveler")
        fill("Email", email)
        fill("Password", password)
        with page.expect_response("**/api/v1/auth/register") as registration:
            click("Create account")
        if registration.value.status == 400:
            data = registration.value.json()
            print("Registration validation fields", sorted(set(data) & {"first_name","last_name","password","email","detail"}))
        expect(page.get_by_text("Account created.", exact=False)).to_be_visible()
        expect(page.get_by_label("Email", exact=True)).to_have_value(email)
        click("Create account")
        fill("First name", "Test")
        fill("Last name", "Traveler")
        fill("Password", password)
        click("Create account")
        expect(page.locator("main [role=alert]")).to_contain_text("sign in or reset")
        click("Sign in instead")
        fill("Password", synthetic_password())
        click("Show password")
        expect(page.locator("#account-password")).to_have_attribute("type", "text")
        click("Sign in")
        expect(page.locator("main [role=alert]")).to_contain_text("Sign-in failed")
        expect(page.locator("#account-password")).to_have_attribute("type", "password")
        expect(page.get_by_label("Email", exact=True)).to_have_value(email)
        fill("Email", email.upper())
        fill("Password", password)
        click("Sign in")
        expect(page.get_by_label("AI trip planner")).to_be_visible()
        click("Edit profile")
        expect(page.get_by_label("Bio")).to_be_visible()
        click("Sign out")
        expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
        open_link()
        fill("Email", email)
        fill("Password", password)
        click("Sign in")
        click("Resend verification")
        expect(page.get_by_text("Allow a minute", exact=False)).to_be_visible()
        assert len(mail.outbox) == 1
        click("Verify email")
        expect(page.get_by_text("Email verified.", exact=True)).to_be_visible()
        click("Edit profile")
        picker = page.locator('input[type=file]')
        picker.set_input_files(dict(name="bad.png", mimeType="image/png", buffer=b"invalid"))
        expect(page.get_by_text("Couldn’t read that photo.", exact=False)).to_be_visible()
        picker.set_input_files(str(Path(__file__).resolve().parents[1] / "public/trips/coast.webp"))
        expect(page.get_by_text("Unsaved changes")).to_be_visible()
        fill("Bio", "Weekend walks")
        click("Save profile")
        expect(page.get_by_text("Profile saved.")).to_be_visible()
        expect(page.get_by_role("heading", name="Nyeri", exact=True)).to_be_visible()
        for w in (1440, 768, 390, 320):
            page.set_viewport_size(dict(width=w,height=940))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=f"/tmp/discover-{w}.png", full_page=True)
        page.get_by_label("City name").fill("Nair")
        click("Nairobi, KE")
        expect(page.get_by_text("Forest trails and city lights")).to_be_visible()
        expect(page.get_by_label("Flying from", exact=True)).to_have_count(1)
        fill("Flying from", "London")
        click("Check fares · LON → NBO")
        expect(page.get_by_text("In-app prices aren’t connected", exact=False)).to_be_visible()
        if os.getenv("GATHER_AI_TEST"):
            fill("Ask Gather", "Suggest a nature walk in Nairobi.")
            click("Send message")
            answers = page.get_by_role("log").locator("p")
            expect(answers).to_have_count(2, timeout=32000)
            assert len(answers.nth(1).inner_text()) > 15
            fill("Ask Gather", "How can our group do that in one morning?")
            click("Send message")
            expect(answers).to_have_count(4, timeout=32000)
            assert len(answers.nth(3).inner_text()) > 15
            print("Two-turn local AI chat passed", flush=True)
        else:
            page.route("**/api/v1/trips/assistant", lambda route: route.fulfill(status=503))
            click("Plan two days")
            expect(page.get_by_role("alert").first).to_contain_text("offline")
            page.unroute("**/api/v1/trips/assistant")
        page.reload()
        expect(page.get_by_role("heading", name="Nyeri", exact=True)).to_be_visible()
        click("Edit profile")
        expect(page.get_by_label("Bio")).to_have_value("Weekend walks")
        expect(page.get_by_alt_text("Profile photo")).to_be_visible()
        for w in (390, 768, 1440):
            page.set_viewport_size(dict(width=w, height=900))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=f"/tmp/profile-check-{w}.png", full_page=True,
                            mask=[page.locator("fieldset > p")])
        click("Remove photo")
        click("Save profile")
        expect(page.get_by_text("Profile saved.")).to_be_visible()
        page.reload()
        click("Edit profile")
        expect(page.get_by_role("button", name="Add profile photo")).to_be_visible()
        assert any(c["name"] == "sessionid" and c["httpOnly"] for c in page.context.cookies())
        click("Sign out")
        click("Forgot password?")
        fill("Email", email)
        click("Request a reset link")
        expect(page.get_by_text("If your account is eligible", exact=False)).to_be_visible()
        open_link()
        replacement = synthetic_password()
        fill("New password", replacement)
        fill("Confirm password", replacement)
        click("Reset password")
        expect(page.get_by_text("Password changed.", exact=False)).to_be_visible()
        fill("Email", email)
        fill("Password", replacement)
        click("Sign in")
        expect(page.get_by_role("heading", name="Nyeri", exact=True)).to_be_visible()
        click("Edit profile")
        expect(page.get_by_label("Bio")).to_have_value("Weekend walks")
        assert len(mail.outbox) == 3
        storage = page.evaluate("JSON.stringify(localStorage)")
        assert all(item not in storage for item in (email, password, replacement, "Weekend walks"))
        from swipe_flow import check_swipes
        check_swipes(browser, page.context, base)
        check_anywhere(browser, page.context)
        page.context.clear_cookies()
        click("Save profile")
        expect(page.locator("main [role=alert]")).to_contain_text("session")
        expect(page.get_by_label("Bio")).to_have_count(0)
        page.goto(base + "/reset-password")
        expect(page.locator("main [role=alert]")).to_contain_text("Incomplete link")
        browser.close()


def check_anywhere(browser, context):
    page = context.new_page()
    page.set_default_timeout(8000)
    page.goto(base+"/demo")
    page.locator(".anywhere-entry").click()

    def capture(step):
        for width in (390, 768, 1440):
            page.set_viewport_size(dict(width=width, height=940))
            page.wait_for_timeout(200)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if step in ("form","results"):
                continue
            page.screenshot(path=f"/tmp/anywhere-{step}-{width}.png", full_page=True)

    def click(label):
        page.get_by_role("button", name=label, exact=True).click()

    expect(page.get_by_text("Plan together", exact=True)).to_be_visible()
    capture("intro")
    click("Just me")
    click("Compare destinations")
    expect(page.get_by_text("Your shortlist")).to_be_visible()
    click("Edit search")
    click("Add traveler")
    expect(page.get_by_text("Shared window", exact=False)).to_be_visible()
    capture("form")
    page.get_by_label("Budget", exact=True).first.fill("1")
    click("Compare destinations")
    expect(page.get_by_text("No destinations fit")).to_be_visible()
    click("Edit search")
    page.get_by_label("Budget", exact=True).first.fill("1200")
    click("Compare destinations")
    expect(page.get_by_text("1. Barcelona")).to_be_visible()
    expect(page.get_by_text("USD 387.20 more", exact=False)).to_be_visible()
    capture("results")
    click("Create a private poll")
    click("New guest link")
    url = page.get_by_label("Private voting link").input_value()
    guest = browser.new_page(viewport=dict(width=390, height=844))
    guest.goto(url)
    guest.get_by_label("Diani").check(timeout=8000)
    assert guest.url == base + "/ballot"
    assert "1200" not in guest.locator("main").inner_text()
    guest.get_by_role("button", name="Submit vote").click()
    expect(guest.get_by_text("Vote recorded for Diani.")).to_be_visible()
    click("Refresh votes")
    expect(page.get_by_text("1 vote", exact=True)).to_be_visible()
    page.once("dialog", lambda dialog: dialog.accept())
    click("Create trip to Diani")
    expect(page.get_by_role("heading", name="Diani", exact=True)).to_be_visible()
    click("Edit trip")
    page.get_by_label("Private notes").fill("Check ferry times")
    click("Save trip")
    expect(page.get_by_text("Check ferry times", exact=True)).to_be_visible()
    page.reload()
    expect(page.get_by_text("Check ferry times", exact=True)).to_be_visible()
    click("New trip")
    page.get_by_label("Destination", exact=True).fill("Naivasha")
    page.get_by_label("Start date").fill("2030-03-10")
    page.get_by_label("Return date").fill("2030-03-12")
    click("Save trip")
    expect(page.get_by_text("Solo · 2030-03-10", exact=False)).to_be_visible()
    page.get_by_label("Transport",exact=True).first.click()
    expect(page.get_by_text("1 of 4 ready",exact=False)).to_be_visible()
    expect(page.get_by_label("Transport",exact=True).first).to_be_enabled()
    page.reload()
    expect(page.get_by_label("Transport",exact=True).first).to_be_checked()
    home = page.context.new_page()
    home.goto(base)
    expect(home.get_by_text("Next up · Accommodation")).to_be_visible()
    home.close()
    capture("trips")
    page.get_by_text("Share a group listing", exact=True).click()
    click("Publish group listing")
    expect(page.get_by_text("Shared with Gather members.")).to_be_visible()
    page.goto(base + "/account#city=Diani%20Beach%2C%20KE")
    expect(page.get_by_text("Earned · Group decision")).to_be_visible()
    expect(page.get_by_text("Earned · Rally the crew")).to_be_visible()
    expect(page.get_by_text("Food · ", exact=False).first).to_be_visible()
    page.get_by_role("link", name="Plan a trip here").click()
    expect(page.get_by_label("Destination", exact=True)).to_have_value("Diani Beach, KE")
    page.get_by_label("Start date").fill("2020-03-10")
    page.get_by_label("Return date").fill("2020-03-12")
    click("Save trip")
    page.get_by_text("Review this trip", exact=True).click()
    page.get_by_text("I visited this destination.").click()
    click("Publish review")
    expect(page.get_by_text("Shared with Gather members.")).to_be_visible()
    page.goto(base + "/account#city=Diani%20Beach%2C%20KE")
    expect(page.get_by_text("Earned · Local tip")).to_be_visible()
    expect(page.get_by_text("Rating 5/5 · Highlight · Food")).to_be_visible()
    assert "Check ferry times" not in page.evaluate("JSON.stringify(localStorage)")
    guest.goto(base + "/my-trips")
    expect(guest.get_by_text("Sign in to see your private trips.")).to_be_visible()
    assert "Check ferry times" not in guest.locator("main").inner_text()
    page.goto(base + "/anywhere")
    click("Plan together")
    click("Compare destinations")
    click("Create a private poll")
    page.once("dialog", lambda dialog: dialog.accept())
    click("Close poll")
    expect(page.get_by_text("Poll closed", exact=True)).to_be_visible()
    guest.goto("about:blank")
    guest.goto(url)
    expect(guest.locator("main [role=alert]")).to_contain_text("unavailable")
    guest.close()
    page.close()
    print("Solo, group, rejection, private ballot, voting and closure passed")


if __name__ == "__main__":
    django_app = get_wsgi_application()
    os.environ["TRAVELPAYOUTS_API_TOKEN"] = ""
    connected = Event()

    def app(environ, start_response):
        if environ["PATH_INFO"] == "/api/v1/auth/me/":
            connected.set()
        return django_app(environ, start_response)

    with connection.cursor() as cursor:
        cursor.execute("SELECT current_database()")
        if cursor.fetchone()[0] != "gather_test_db":
            raise RuntimeError("Requires isolated PostgreSQL")
    email = "browser-" + uuid.uuid4().hex + "@example.invalid"
    password = synthetic_password()
    with make_server("127.0.0.1", 18492, app, handler_class=Quiet) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            exercise()
            print("Browser session, verification, profile, logout and reset passed")
        except Exception as error:
            # Never echo Playwright link details or credentials.
            import traceback
            print(type(error).__name__, [frame.lineno for frame in traceback.extract_tb(error.__traceback__) if frame.filename == __file__])
            sys.exit(1)
        finally:
            server.shutdown()
            get_user_model().objects.filter(email=email).delete()
