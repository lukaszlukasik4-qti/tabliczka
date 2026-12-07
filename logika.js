// Logika ćwiczeń z tabliczki mnożenia. Czyste funkcje: bez DOM i bez localStorage.

const DOZWOLONE_LICZBY = [10, 15, 20];
const DOZWOLONE_ZAKRESY = [5, 10];

// Indeks od 0 do n-1 z funkcji losuj zwracającej [0,1).
function losujIndeks(losuj, n) {
  const i = Math.floor(losuj() * n);
  return Math.min(Math.max(i, 0), n - 1);
}

// a) Seria działań {a, b, wynik}, a i b od 2 do zakresu; ta sama para nie wystąpi dwa razy z rzędu.
export function generujSerie(liczba, zakres, losuj = Math.random) {
  if (!DOZWOLONE_LICZBY.includes(liczba)) {
    throw new Error("Liczba przykładów musi wynosić 10, 15 albo 20.");
  }
  if (!DOZWOLONE_ZAKRESY.includes(zakres)) {
    throw new Error("Zakres musi wynosić 5 albo 10.");
  }
  if (typeof losuj !== "function") {
    throw new Error("Losowanie musi być funkcją.");
  }
  // Czynniki od 2 do zakresu (bez mnożenia przez 1).
  const ile = zakres - 1; // liczba możliwych czynników
  const wszystkich = ile * ile; // liczba możliwych par
  const seria = [];
  let poprzedni = -1;
  for (let i = 0; i < liczba; i++) {
    let indeks;
    if (poprzedni < 0) {
      indeks = losujIndeks(losuj, wszystkich);
    } else {
      // Losujemy spośród pozostałych par (bez poprzedniej) – równomiernie.
      const k = losujIndeks(losuj, wszystkich - 1);
      indeks = k >= poprzedni ? k + 1 : k;
    }
    const a = Math.floor(indeks / ile) + 2;
    const b = (indeks % ile) + 2;
    seria.push({ a, b, wynik: a * b });
    poprzedni = indeks;
  }
  return seria;
}

// b) Deterministyczny generator (mulberry32): to samo ziarno = ta sama sekwencja.
export function utworzLosowanie(ziarno) {
  let stan = Number(ziarno) >>> 0;
  return function losuj() {
    stan = (stan + 0x6d2b79f5) >>> 0;
    let t = stan;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// c) Liczba cyfr dla 0..100.
export function liczbaCyfr(n) {
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    throw new Error("Liczba musi być całkowita od 0 do 100.");
  }
  return String(n).length;
}

// d) Czy wpis ma już tyle cyfr, ile wynik.
export function czyZatwierdzic(wpis, wynik) {
  if (typeof wpis !== "string") return false;
  return wpis.length === liczbaCyfr(wynik);
}

// e) Czy odpowiedź jest dobra.
export function ocen(wpis, wynik) {
  return Number(wpis) === wynik;
}

function formatujCzas(czasMs) {
  const sekundy = Math.max(0, Math.floor(Number(czasMs) / 1000)) || 0;
  const m = Math.floor(sekundy / 60);
  const s = sekundy % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// f) Podsumowanie serii.
export function podsumuj(odpowiedzi, czasMs) {
  const pomylki = [];
  let dobre = 0;
  for (const o of odpowiedzi) {
    if (ocen(o.wpis, o.wynik)) {
      dobre++;
    } else {
      pomylki.push({ a: o.a, b: o.b, wynik: o.wynik, wpis: o.wpis });
    }
  }
  return { dobre, wszystkie: odpowiedzi.length, czas: formatujCzas(czasMs), pomylki };
}

// g) Poprawna godzina "HH:MM" 00:00–23:59.
export function poprawnaGodzina(tekst) {
  return typeof tekst === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(tekst);
}

function godzinaDnia(godzina, teraz, przesuniecieDni = 0) {
  const [h, m] = godzina.split(":").map(Number);
  return new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate() + przesuniecieDni, h, m, 0, 0);
}

// h) Ile ms do najbliższego wystąpienia godziny (czas lokalny).
export function msDoPrzypomnienia(godzina, teraz) {
  if (!poprawnaGodzina(godzina)) return null;
  const dzis = godzinaDnia(godzina, teraz);
  if (dzis.getTime() >= teraz.getTime()) {
    return dzis.getTime() - teraz.getTime();
  }
  return godzinaDnia(godzina, teraz, 1).getTime() - teraz.getTime();
}

// j) Data lokalna "RRRR-MM-DD".
export function dataLokalna(teraz) {
  const r = String(teraz.getFullYear()).padStart(4, "0");
  const m = String(teraz.getMonth() + 1).padStart(2, "0");
  const d = String(teraz.getDate()).padStart(2, "0");
  return `${r}-${m}-${d}`;
}

// i) Czy przypomnieć teraz (najwyżej raz dziennie).
export function czyPrzypomniecTeraz(godzina, teraz, ostatniaData) {
  if (!poprawnaGodzina(godzina)) return false;
  if (teraz.getTime() < godzinaDnia(godzina, teraz).getTime()) return false;
  return ostatniaData !== dataLokalna(teraz);
}

function dwie(n) {
  return String(n).padStart(2, "0");
}

// Data (dzień) z obliczonej daty, godzina i minuta wprost z "HH:MM"
// (odporne na lukę przy zmianie czasu).
function czasLokalnyIcs(d, godzina) {
  return `${String(d.getFullYear()).padStart(4, "0")}${dwie(d.getMonth() + 1)}${dwie(d.getDate())}T${godzina.replace(":", "")}00`;
}

function czasUtcIcs(d) {
  return `${String(d.getUTCFullYear()).padStart(4, "0")}${dwie(d.getUTCMonth() + 1)}${dwie(d.getUTCDate())}T${dwie(d.getUTCHours())}${dwie(d.getUTCMinutes())}${dwie(d.getUTCSeconds())}Z`;
}

// Znaki specjalne w polach tekstowych iCalendar.
function tekstIcs(t) {
  return String(t)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// Zawijanie linii dłuższych niż 75 bajtów (RFC 5545): CRLF + spacja.
function zawin(linia) {
  const kodowanie = new TextEncoder();
  const czesci = [];
  let biezaca = "";
  let bajty = 0;
  let limit = 75;
  for (const znak of linia) {
    const dl = kodowanie.encode(znak).length;
    if (bajty + dl > limit) {
      czesci.push(biezaca);
      biezaca = "";
      bajty = 0;
      limit = 74; // kolejne linie zaczynają się od spacji
    }
    biezaca += znak;
    bajty += dl;
  }
  czesci.push(biezaca);
  return czesci.join("\r\n ");
}

// Koniec wydarzenia: DTSTART + 10 minut, ten sam czas lokalny "pływający".
// Dzień liczony z daty kalendarzowej (południe), żeby zmiana czasu nie przesunęła dnia.
function koniecIcs(start, godzina) {
  const [gg, mm] = godzina.split(":").map(Number);
  const minuty = gg * 60 + mm + 10;
  const dzien = new Date(start.getFullYear(), start.getMonth(), start.getDate() + Math.floor(minuty / 1440), 12);
  const reszta = minuty % 1440;
  return czasLokalnyIcs(dzien, `${dwie(Math.floor(reszta / 60))}:${dwie(reszta % 60)}`);
}

const ZNAKI_UID = "0123456789abcdefghijklmnopqrstuvwxyz";

// Unikalny UID przy każdym pobraniu (iOS może odrzucić powtórzony UID).
function uidIcs(godzina, teraz, losowa) {
  let znaki = "";
  for (let i = 0; i < 6; i++) {
    znaki += ZNAKI_UID[Math.floor(losowa() * ZNAKI_UID.length) % ZNAKI_UID.length];
  }
  return `tabliczka-${godzina.replace(":", "")}-${czasUtcIcs(teraz)}-${znaki}@tabliczka.local`;
}

// k) Plik kalendarza z codziennym przypomnieniem.
// losowa – funkcja jak Math.random (w testach wstrzykiwana, by wynik był powtarzalny).
export function utworzIcs(godzina, adres, teraz, losowa = Math.random) {
  if (!poprawnaGodzina(godzina)) {
    throw new Error("Godzina musi mieć postać GG:MM (od 00:00 do 23:59).");
  }
  const start = new Date(teraz.getTime() + msDoPrzypomnienia(godzina, teraz));
  const link = `${adres}?start=10`;
  const linie = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//firma-agenci//Tabliczka//PL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uidIcs(godzina, teraz, losowa)}`,
    `DTSTAMP:${czasUtcIcs(teraz)}`,
    `DTSTART:${czasLokalnyIcs(start, godzina)}`,
    `DTEND:${koniecIcs(start, godzina)}`,
    "RRULE:FREQ=DAILY",
    `SUMMARY:${tekstIcs("Tabliczka mnożenia – 10 przykładów")}`,
    `URL:${link}`,
    `DESCRIPTION:${tekstIcs(`Ćwiczenie: ${link}`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${tekstIcs("Tabliczka mnożenia – 10 przykładów")}`,
    "TRIGGER:-PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return linie.map(zawin).join("\r\n") + "\r\n";
}
