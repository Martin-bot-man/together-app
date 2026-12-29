import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/usr/bin/chromium")
 url=os.getenv('BETA_URL','http://127.0.0.1:3286/')
 pages=[b.new_page(viewport=dict(width=w,height=h),has_touch=True) for w,h in [(1440,940),(768,1024),(390,844)]]
 host=pages[0]
 for page in pages:
  page.goto(url)
  expect(page.get_by_text('Try solo')).to_be_visible(timeout=12000)
  page.evaluate('Promise.all(Array.from(document.images,i=>i.decode()))')
  page.screenshot(path=f"/tmp/gather-public-{page.viewport_size['width']}.png")
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
  page.get_by_label("Next destination").click()
  expect(page.get_by_text("Nyeri · Kenya")).to_be_visible()
  page.get_by_role("button", name="Coast",exact=True).click()
  expect(page.locator("#ideas article")).to_have_count(10)
  search=page.get_by_label("Search featured destinations")
  page.get_by_text("Generate my escape").click()
  expect(page.locator("dialog h2")).to_be_visible()
  page.keyboard.press("Escape")
  search.fill("Watamu")
  search.press("Enter")
  expect(page.locator("dialog h2")).to_have_text("Watamu")
  expect(page.locator('dialog a[href*="commons.wikimedia.org"]')).to_have_count(1)
  page.get_by_text("Save place",exact=True).click()
  page.keyboard.press("Escape")
  page.reload()
  expect(page.get_by_label("Unsave Watamu",exact=True)).to_be_visible()
  search.fill("I would love hiking and coffee")
  expect(page.get_by_label("Open Nyeri guide")).to_be_visible()
  search.fill("I want a romantic quiet beach")
  expect(page.get_by_label("Open Diani Beach guide")).to_be_visible()
  search.fill("live flight prices")
  expect(page.get_by_text("Show all places")).to_be_visible()
  page.get_by_text("Show all places").click()
  page.emulate_media(reduced_motion="reduce")
  card=page.get_by_label("Open Diani Beach guide")
  assert card.evaluate("e=>getComputedStyle(e.parentElement).transform")=="none"
  rect=card.bounding_box()
  x=rect["x"]+rect["width"]/2
  y=rect["y"]+rect["height"]/2
  page.mouse.move(x,y)
  page.mouse.down()
  page.mouse.move(x-70,y,steps=4)
  page.mouse.up()
  expect(page.get_by_label("Open Nyeri guide")).to_be_visible()
  page.emulate_media(reduced_motion="no-preference")
  search.fill("tapas")
  search.press("Enter")
  expect(page.locator("dialog h2")).to_have_text("Barcelona")
  page.keyboard.press("Escape")
  search.fill("no such destination")
  search.press("Enter")
  expect(page.get_by_text("No featured places found.",exact=False)).to_be_visible()
  page.get_by_text("Clear search").click()
  expect(page.locator("#ideas article")).to_have_count(10)
  page.get_by_text("Show me more",exact=False).click()
  expect(page.locator("#ideas article")).to_have_count(20)
  page.get_by_text("Match with friends").click()
  expect(page.locator("#play")).to_be_focused()
 mobile=pages[-1]
 mobile.get_by_role("button",name="Travel DNA",exact=True).click()
 for _ in range(6):
  mobile.locator("dialog button:visible").nth(1).click()
 expect(mobile.get_by_text("Your Travel DNA",exact=True)).to_be_visible()
 mobile.keyboard.press("Escape")
 mobile.get_by_label("Save Diani Beach",exact=True).click()
 mobile.reload()
 expect(mobile.get_by_label("Unsave Diani Beach")).to_be_visible()
 expect(mobile.get_by_text("My Travel DNA")).to_be_visible()
 host.get_by_text("Start group round").click()
 host.locator('#invite').wait_for(timeout=12000)
 invite=host.locator('#invite').input_value()
 for guest in pages[1:]:
  guest.goto('about:blank')
  guest.goto(invite)
  guest.locator('#card').wait_for()
  assert '#' not in guest.url
  assert guest.locator('#invite').count()==0
 for i,page in enumerate(pages):
  for n in range(5):
   page.locator('[data-do='+('star' if n==1 and i==0 else 'like' if n<2 else 'skip')+']').click()
  page.get_by_text('Lock in picks').click()
  if i<2:expect(page.get_by_text("Picks locked in")).to_be_visible()
 for page in pages[::-1]:
  if page.locator('[data-do=read]').count():page.locator('[data-do=read]').click()
  expect(page.get_by_text('Everyone agrees!')).to_be_visible(timeout=18000)
  expect(page.get_by_text('Nairobi',exact=True)).to_be_visible()
  expect(page.get_by_text('Must go votes broke a tie on likes.')).to_be_visible()
 mobile.get_by_text("Share postcard").click()
 mobile.locator("dialog img").evaluate("img=>img.decode()")
 assert mobile.locator("dialog img").evaluate("img=>[img.naturalWidth,img.naturalHeight]")==[1080,1350]
 with mobile.expect_download() as download:
  mobile.get_by_text("Download").click()
 assert download.value.failure() is None
 host.once('dialog',lambda dialog:dialog.accept())
 host.get_by_text("End round").click()
 expect(host.get_by_text("Try solo")).to_be_visible()
 pages[1].goto('about:blank')
 pages[1].goto(invite)
 expect(pages[1].get_by_text('That round is full, closed or expired.')).to_be_visible()
 print('Three public beta players, consensus reveal, deletion and invite revocation passed')
 b.close()
