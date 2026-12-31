// Leave sessions, personal photos and API requests entirely to the browser.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gather</title><main style="margin:12vh auto;max-width:26rem;padding:20px;font:18px system-ui;color:#292724"><h1>Gather</h1><p>Connect to the internet to open your photo studio.</p><a href="">Try again</a></main>',
    {headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}}
  )));
});
