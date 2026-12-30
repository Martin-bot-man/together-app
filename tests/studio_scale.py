"""Exercise image compression, storage limits, lazy rendering and offline signup."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.getenv("GATHER_URL","http://127.0.0.1:3000")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=b.new_page(viewport={"width":768,"height":960})
    page.set_default_timeout(15000)
    page.route("https://ipapi.co/**",lambda route:route.abort())
    page.route("**/api/insights",lambda route:route.abort())
    page.goto(base+"/?memories")
    studio=page.locator(".mm-work")
    expect(studio).to_be_visible()
    page.locator("input[type=file]").evaluate("""async el=>{
      const c=document.createElement('canvas');c.width=3200;c.height=2400;
      const ctx=c.getContext('2d');
      const files=new DataTransfer();
      for(let n=0;n<21;n++){
        ctx.fillStyle='hsl('+n*17+' 50% 50%)';
        ctx.fillRect(0,0,c.width,c.height);
        const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.9));
        files.items.add(new File([blob],'sample'+n+'.jpg',{type:'image/jpeg'}));
      }
      el.files=files.files;el.dispatchEvent(new Event('change',{bubbles:true}));
    }""")
    expect(studio.locator(".mm-thumbs button")).to_have_count(29,timeout=90000)
    studio.get_by_text("Arrange my photos",exact=True).click()
    page.wait_for_timeout(600)
    result=page.evaluate("""async ()=>{
      const data=JSON.parse(localStorage.getItem('gather-maker-v1'));
      const db=await new Promise(resolve=>{const r=indexedDB.open("gather-maker-photos");r.onsuccess=()=>resolve(r.result)});
      const widths=[];
      for (const name of ['images','thumbs']){
        const raw=await new Promise(resolve=>{const r=db.transaction(name).objectStore(name).get(data.uploads[0]);r.onsuccess=()=>resolve(r.result)});
        const image=new Image();image.src=raw;await image.decode();widths.push(image.naturalWidth)
      }
      db.close();
      const pages=data.designs.book.pages;
      return [widths,new Set(pages.flatMap(p=>p.slots.map(s=>s.id)).filter(id=>data.uploads.includes(id))).size,document.querySelectorAll('.mm-document canvas').length];
    }""")
    assert result==[[1600,280],21,1],result
    page.reload()
    expect(studio.locator(".mm-thumbs button")).to_have_count(29)
    studio.get_by_role("button",name="Join the Waitlist").click()
    form=page.locator(".gi-join[open]")
    form.get_by_label("Name").fill("Offline Test")
    form.get_by_label("Email").fill("offline@example.invalid")
    form.get_by_text("Join now").click()
    expect(form.get_by_text("Saved on this device")).to_be_visible()
    assert page.evaluate("JSON.parse(localStorage.getItem('gather-insights-v1')).signups[0].country")=="Unknown"
    print("21 large images, 1600px previews, 280px thumbnails, smart layout, reload and offline signup passed")
    b.close()
