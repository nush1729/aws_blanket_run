// No authenticated data or redirects are cached. Only recover offline navigation.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.mode !== "navigate" ||
    new URL(request.url).origin !== self.location.origin
  )
    return;
  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ember offline</title><body style="margin:12%;font:18px system-ui;color:#2a190f;background:#f5e4bf"><h1>Ember</h1><p>You are offline. Reconnect before checking a load or recording a handoff.</p><a href="">Retry</a></body></html>',
          { headers: { "Content-Type": "text/html" } },
        ),
    ),
  );
});
