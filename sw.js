// Service worker Tabliczki: pliki w cache do pracy offline (najpierw sieć)
// i obsługa kliknięcia powiadomienia (start serii 10).
const CACHE = "tabliczka-v6";
const PLIKI = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./logika.js",
  "./przypomnienie.js",
  "./historia.js",
  "./manifest.webmanifest",
  "./ikona.svg",
  "./ikona-192.png",
  "./ikona-512.png",
  "./ikona-apple-180.png",
];
const ADRES_STARTU = "./?start=10";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PLIKI)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((klucze) => Promise.all(klucze.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Najpierw sieć (poprawki z serwera od razu), bez sieci – cache.
// cache: "no-cache" – przeglądarka sprawdza plik na serwerze zamiast brać starą kopię
// z pamięci HTTP (GitHub Pages trzyma ją do 10 min).
self.addEventListener("fetch", (e) => {
  const zadanie = e.request;
  if (zadanie.method !== "GET" || new URL(zadanie.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(zadanie, { cache: "no-cache" })
      .then((odp) => {
        if (odp.ok) {
          const kopia = odp.clone();
          caches.open(CACHE).then((c) => c.put(zadanie, kopia)).catch(() => {});
        }
        return odp;
      })
      .catch(async () => {
        const zCache = await caches.match(zadanie, { ignoreSearch: true });
        if (zCache) return zCache;
        if (zadanie.mode === "navigate") {
          const strona = await caches.match("./index.html");
          if (strona) return strona;
        }
        return Response.error();
      }),
  );
});

// Kliknięcie powiadomienia: otwarte okno aplikacji -> na wierzch i ./?start=10,
// brak okna -> nowe okno ./?start=10.
async function obsluzKlikniecie(powiadomienie) {
  powiadomienie.close();
  const adres = new URL(ADRES_STARTU, self.registration.scope).href;
  const okna = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const okno = okna.find((o) => o.url.startsWith(self.registration.scope));
  if (!okno) return self.clients.openWindow(adres);
  await okno.focus().catch(() => {});
  try {
    return await okno.navigate(adres);
  } catch {
    // okno nie jest kontrolowane przez ten SW – poproś stronę o start
    okno.postMessage({ typ: "start10" });
    return okno;
  }
}

self.addEventListener("notificationclick", (e) => {
  e.waitUntil(obsluzKlikniecie(e.notification));
});
