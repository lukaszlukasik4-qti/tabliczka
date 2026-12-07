// Ustawienia rodzica, codzienne przypomnienie (zegar, piknięcie, powiadomienie, baner),
// plik kalendarza .ics i rejestracja service workera.
import { poprawnaGodzina, czyPrzypomniecTeraz, dataLokalna, utworzIcs } from "./logika.js";

const KLUCZ_USTAWIENIA = "tabliczka.ustawienia";
const KLUCZ_OSTATNIE = "tabliczka.ostatnie-przypomnienie";
const DOMYSLNE = { godzina: "17:00", wlaczone: false };
const CO_ILE_MS = 30 * 1000;

const TYTUL = "Czas na tabliczkę!";
const OPCJE_POWIADOMIENIA = {
  body: "10 przykładów – kliknij i zaczynamy",
  icon: "./ikona-192.png",
  tag: "tabliczka",
  renotify: true,
  requireInteraction: true,
  data: { url: "./?start=10" },
};

const STATUS = {
  granted: "Powiadomienia włączone",
  brak: "Brak zgody – włącz powiadomienia w ustawieniach przeglądarki",
  nieobslugiwane: "Ta przeglądarka nie obsługuje powiadomień",
};

const $ = (id) => document.getElementById(id);

// ---------- localStorage (może być niedostępny, np. tryb prywatny) ----------

function czytaj(klucz) {
  try {
    return localStorage.getItem(klucz);
  } catch {
    return null;
  }
}

function zapisz(klucz, wartosc) {
  try {
    localStorage.setItem(klucz, wartosc);
    return true;
  } catch {
    return false;
  }
}

export function wczytajUstawienia() {
  try {
    const u = JSON.parse(czytaj(KLUCZ_USTAWIENIA));
    if (u && poprawnaGodzina(u.godzina)) {
      return { godzina: u.godzina, wlaczone: u.wlaczone === true };
    }
  } catch {
    // uszkodzony zapis – domyślne
  }
  return { ...DOMYSLNE };
}

// ---------- zgoda na powiadomienia ----------

function obslugujePowiadomienia() {
  return "Notification" in window && "serviceWorker" in navigator;
}

function zgoda() {
  return obslugujePowiadomienia() ? Notification.permission : "nieobslugiwane";
}

// Starsze Safari: requestPermission przyjmuje funkcję zwrotną zamiast zwracać Promise.
function poprosOZgode() {
  if (!obslugujePowiadomienia()) return Promise.resolve("nieobslugiwane");
  return new Promise((ok) => {
    try {
      const wynik = Notification.requestPermission(ok);
      if (wynik && typeof wynik.then === "function") wynik.then(ok, () => ok("denied"));
    } catch {
      ok("denied");
    }
  });
}

function opisZgody(stanZgody) {
  if (stanZgody === "granted") return STATUS.granted;
  if (stanZgody === "nieobslugiwane") return STATUS.nieobslugiwane;
  return STATUS.brak;
}

// ---------- iPhone / iPad poza ekranem głównym ----------

function toIos() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function zEkranuGlownego() {
  return navigator.standalone === true ||
    (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches);
}

// ---------- dźwięk ----------

let audio = null;

// Tworzy / wznawia AudioContext. Wywoływane przy każdym dotknięciu strony,
// bo przeglądarki pozwalają na dźwięk dopiero po geście użytkownika.
function pobierzAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    if (!audio) audio = new AC();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    return null;
  }
  return audio;
}

// 3 krótkie tony 880 Hz: 0,15 s dźwięku + 0,1 s przerwy, łącznie 0,65 s.
function pikniecie() {
  const ac = pobierzAudio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + 0.02;
    for (let i = 0; i < 3; i++) {
      const start = t0 + i * 0.25;
      const osc = ac.createOscillator();
      const glosnosc = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      glosnosc.gain.setValueAtTime(0.0001, start);
      glosnosc.gain.exponentialRampToValueAtTime(0.4, start + 0.01);
      glosnosc.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
      osc.connect(glosnosc).connect(ac.destination);
      osc.start(start);
      osc.stop(start + 0.16);
    }
  } catch {
    // brak dźwięku nie może zatrzymać przypomnienia
  }
}

// ---------- przypomnienie ----------

let startSerii = () => {};

function pokazBaner() {
  $("baner-przypomnienia").hidden = false;
}

function ukryjBaner() {
  $("baner-przypomnienia").hidden = true;
}

async function pokazPowiadomienie() {
  if (zgoda() !== "granted") return;
  try {
    const rejestracja = await navigator.serviceWorker.ready;
    await rejestracja.showNotification(TYTUL, OPCJE_POWIADOMIENIA);
  } catch (e) {
    console.warn("Nie udało się pokazać powiadomienia:", e);
  }
}

export function przypomnij() {
  pikniecie();
  if (document.visibilityState === "visible") pokazBaner();
  return pokazPowiadomienie();
}

function sprawdzZegar() {
  const u = wczytajUstawienia();
  if (!u.wlaczone) return;
  const teraz = new Date();
  if (czyPrzypomniecTeraz(u.godzina, teraz, czytaj(KLUCZ_OSTATNIE))) {
    zapisz(KLUCZ_OSTATNIE, dataLokalna(teraz));
    przypomnij();
  }
}

// ---------- ekran ustawień ----------

function komunikat(tekst, rodzaj) {
  const k = $("komunikat-ustawien");
  k.textContent = tekst;
  k.className = `komunikat ${rodzaj}`;
  k.hidden = tekst === "";
}

function odswiezStatusZgody() {
  $("status-zgody").textContent = opisZgody(zgoda());
}

function wypelnijFormularz() {
  const u = wczytajUstawienia();
  $("godzina").value = u.godzina;
  $("przypomnienie-wl").checked = u.wlaczone;
  komunikat("", "");
  odswiezStatusZgody();
  $("instrukcja-ios").hidden = !(toIos() && !zEkranuGlownego());
}

function zapiszFormularz(e) {
  e.preventDefault();
  const godzina = $("godzina").value;
  if (!poprawnaGodzina(godzina)) {
    komunikat("Wpisz godzinę, np. 17:00.", "blad");
    return;
  }
  const wlaczone = $("przypomnienie-wl").checked;
  if (!zapisz(KLUCZ_USTAWIENIA, JSON.stringify({ godzina, wlaczone }))) {
    komunikat("Nie udało się zapisać ustawień w tej przeglądarce.", "blad");
    return;
  }
  komunikat("Zapisano.", "ok");
  // Prośba o zgodę od razu w obsłudze kliknięcia (Safari wymaga gestu).
  if (wlaczone && zgoda() === "default") {
    poprosOZgode().then(odswiezStatusZgody);
  } else {
    odswiezStatusZgody();
  }
}

function pobierzKalendarz() {
  const godzina = $("godzina").value;
  if (!poprawnaGodzina(godzina)) {
    komunikat("Wpisz godzinę, np. 17:00.", "blad");
    return;
  }
  const adres = new URL("./", window.location.href).href; // adres aplikacji bez ?zapytania
  const tresc = utworzIcs(godzina, adres, new Date());
  const plik = new Blob([tresc], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(plik);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tabliczka.ics";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
}

// ---------- start ----------

function zarejestrujSW() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch((e) => {
    console.warn("Service worker niezarejestrowany:", e);
  });
  // Kliknięcie powiadomienia, gdy okna nie dało się przenieść na ./?start=10.
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data && e.data.typ === "start10") startSerii(10);
  });
}

export function uruchomPrzypomnienie({ pokazEkran, start }) {
  startSerii = start;

  $("ustawienia-otworz").addEventListener("click", () => {
    wypelnijFormularz();
    pokazEkran("ustawienia");
  });
  $("ustawienia-wroc").addEventListener("click", () => pokazEkran("start"));
  $("formularz-ustawien").addEventListener("submit", zapiszFormularz);
  $("test-przypomnienia").addEventListener("click", () => przypomnij());
  $("kalendarz").addEventListener("click", pobierzKalendarz);
  $("baner-start").addEventListener("click", () => {
    ukryjBaner();
    startSerii(10);
  });
  $("baner-zamknij").addEventListener("click", ukryjBaner);

  for (const zdarzenie of ["pointerdown", "touchend", "keydown"]) {
    document.addEventListener(zdarzenie, pobierzAudio, { capture: true, passive: true });
  }

  zarejestrujSW();
  setInterval(sprawdzZegar, CO_ILE_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") sprawdzZegar();
  });
  window.addEventListener("focus", sprawdzZegar);
  sprawdzZegar();
}
