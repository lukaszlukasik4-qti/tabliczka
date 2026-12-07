// Interfejs ćwiczenia: start -> ćwiczenie -> podsumowanie.
import { generujSerie, utworzLosowanie, czyZatwierdzic, ocen, podsumuj } from "./logika.js";
import { uruchomPrzypomnienie } from "./przypomnienie.js";
import { dodajWynik, formatujDate, wczytajHistorie, zapiszHistorie, wyczyscHistorie } from "./historia.js";

const KLUCZ_ZAKRES = "tabliczka.zakres";
const ZAKRESY = [5, 10];
const DOMYSLNY_ZAKRES = 10;
const POCHWALY = ["Super!", "Brawo!", "Świetnie!", "Ekstra!", "Doskonale!"];

// Parametry adresu: ?seed=123 (tylko liczba całkowita >= 0), ?szybko=1.
const parametry = new URLSearchParams(window.location.search);
const tekstZiarna = parametry.get("seed");
const poprawneZiarno = tekstZiarna !== null && /^\d{1,10}$/.test(tekstZiarna);
const losuj = poprawneZiarno ? utworzLosowanie(Number(tekstZiarna)) : Math.random;
// Pochwała z osobnego, też deterministycznego źródła (stałe zrzuty w testach).
const losujPochwale = poprawneZiarno ? utworzLosowanie(Number(tekstZiarna) + 1) : Math.random;
const szybko = parametry.get("szybko") === "1";
const CZAS_DOBRZE = szybko ? 100 : 1200;
const CZAS_ZLE = szybko ? 100 : 2000;

const $ = (id) => document.getElementById(id);
const ekrany = {
  start: $("ekran-start"),
  cwiczenie: $("ekran-cwiczenie"),
  podsumowanie: $("ekran-podsumowanie"),
  ustawienia: $("ekran-ustawienia"),
  historia: $("ekran-historia"),
};
const el = {
  postep: $("postep"),
  pasek: $("pasek-wypelnienie"),
  czynniki: $("czynniki"),
  wpis: $("wpis"),
  informacja: $("informacja"),
  wynik: $("wynik"),
  czas: $("czas"),
  pochwala: $("pochwala"),
  pomylki: $("pomylki"),
  historiaLista: $("historia-lista"),
  historiaPusta: $("historia-pusta"),
  historiaWyczysc: $("historia-wyczysc"),
  historiaPotwierdzenie: $("historia-potwierdzenie"),
};

// localStorage może być niedostępny (np. tryb prywatny) – wtedy null i brak zapisu.
function pobierzStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
const storage = pobierzStorage();

function wczytajZakres() {
  try {
    const z = Number(storage.getItem(KLUCZ_ZAKRES));
    return ZAKRESY.includes(z) ? z : DOMYSLNY_ZAKRES;
  } catch {
    return DOMYSLNY_ZAKRES;
  }
}

function zapiszZakres(zakres) {
  try {
    storage.setItem(KLUCZ_ZAKRES, String(zakres));
  } catch {
    // brak zapisu – wybór działa do zamknięcia aplikacji
  }
}

const stan = {
  zakres: wczytajZakres(),
  zakresSerii: DOMYSLNY_ZAKRES,
  ekranPrzedHistoria: "start",
  dlugosc: 10,
  seria: [],
  indeks: 0,
  wpis: "",
  odpowiedzi: [],
  start: 0,
  koniec: 0,
  zablokowane: true,
  timer: null,
};

function pokazEkran(nazwa) {
  for (const [klucz, ekran] of Object.entries(ekrany)) {
    ekran.hidden = klucz !== nazwa;
  }
}

// Przełącznik zakresu: aria-pressed na wybranym przycisku.
function pokazZakres() {
  for (const p of document.querySelectorAll("[data-zakres]")) {
    p.setAttribute("aria-pressed", String(Number(p.dataset.zakres) === stan.zakres));
  }
}

function wybierzZakres(zakres) {
  if (!ZAKRESY.includes(zakres)) return;
  stan.zakres = zakres;
  zapiszZakres(zakres);
  pokazZakres();
}

function rozpocznij(dlugosc) {
  clearTimeout(stan.timer);
  stan.dlugosc = dlugosc;
  stan.zakresSerii = stan.zakres;
  stan.seria = generujSerie(dlugosc, stan.zakresSerii, losuj);
  stan.indeks = 0;
  stan.odpowiedzi = [];
  pokazEkran("cwiczenie");
  pokazDzialanie();
  stan.start = performance.now();
}

function pokazDzialanie() {
  const d = stan.seria[stan.indeks];
  stan.wpis = "";
  el.czynniki.textContent = `${d.a} × ${d.b}`;
  odswiezWpis();
  el.postep.textContent = `${stan.indeks + 1} / ${stan.dlugosc}`;
  el.pasek.style.width = `${(stan.indeks / stan.dlugosc) * 100}%`;
  el.informacja.hidden = true;
  el.informacja.className = "informacja";
  el.informacja.textContent = "";
  stan.zablokowane = false;
}

function odswiezWpis() {
  el.wpis.textContent = stan.wpis === "" ? "?" : stan.wpis;
  el.wpis.classList.toggle("pusty", stan.wpis === "");
  el.wpis.classList.remove("zla-odpowiedz");
}

function dodajCyfre(cyfra) {
  if (stan.zablokowane) return;
  stan.wpis += cyfra;
  odswiezWpis();
  const d = stan.seria[stan.indeks];
  if (czyZatwierdzic(stan.wpis, d.wynik)) {
    zatwierdz();
  }
}

function kasuj() {
  if (stan.zablokowane || stan.wpis === "") return;
  stan.wpis = stan.wpis.slice(0, -1);
  odswiezWpis();
}

function zatwierdz() {
  stan.zablokowane = true;
  const d = stan.seria[stan.indeks];
  stan.odpowiedzi.push({ a: d.a, b: d.b, wynik: d.wynik, wpis: stan.wpis });
  const ostatnie = stan.indeks === stan.seria.length - 1;
  if (ostatnie) stan.koniec = performance.now();

  const dobrze = ocen(stan.wpis, d.wynik);
  if (dobrze) {
    const pochwala = POCHWALY[Math.floor(losujPochwale() * POCHWALY.length)];
    pokazInformacje("dobrze", pochwala);
  } else {
    pokazInformacje("zle", "Ojej!", `${d.a} × ${d.b} = ${d.wynik}`);
    el.wpis.classList.add("zla-odpowiedz");
  }
  el.informacja.hidden = false;
  el.pasek.style.width = `${((stan.indeks + 1) / stan.dlugosc) * 100}%`;

  stan.timer = setTimeout(() => {
    if (ostatnie) {
      pokazPodsumowanie();
    } else {
      stan.indeks++;
      pokazDzialanie();
    }
  }, dobrze ? CZAS_DOBRZE : CZAS_ZLE);
}

// Linia 1: znak w kółku (rysowany CSS-em) + słowo. Linia 2 (tylko "źle"): poprawne działanie.
function pokazInformacje(rodzaj, slowo, poprawne = null) {
  const linia = document.createElement("span");
  linia.className = "linia";
  const znak = document.createElement("span");
  znak.className = "znak";
  znak.setAttribute("aria-hidden", "true");
  const tekst = document.createElement("span");
  tekst.className = "slowo";
  tekst.textContent = slowo;
  linia.append(znak, tekst);
  el.informacja.replaceChildren(linia);
  if (poprawne !== null) {
    const p = document.createElement("span");
    p.id = "poprawny";
    p.className = "linia poprawny";
    p.textContent = poprawne;
    el.informacja.append(p);
  }
  el.informacja.className = `informacja ${rodzaj}`;
}

function pokazPodsumowanie() {
  const p = podsumuj(stan.odpowiedzi, stan.koniec - stan.start);
  el.wynik.textContent = `${p.dobre} / ${p.wszystkie}`;
  el.czas.textContent = p.czas;
  el.pomylki.replaceChildren();
  for (const m of p.pomylki) {
    const li = document.createElement("li");
    li.textContent = `${m.a} × ${m.b} = ${m.wynik} (było ${m.wpis})`;
    el.pomylki.append(li);
  }
  el.pomylki.hidden = p.pomylki.length === 0;
  el.pochwala.hidden = p.pomylki.length !== 0;
  zapiszWynik(p);
  pokazEkran("podsumowanie");
}

// Wynik ukończonej serii -> historia na urządzeniu (bez danych osobowych).
function zapiszWynik(p) {
  const wpis = {
    data: formatujDate(new Date()),
    dobre: p.dobre,
    wszystkie: p.wszystkie,
    czas: p.czas,
    zakres: stan.zakresSerii,
  };
  try {
    zapiszHistorie(storage, dodajWynik(wczytajHistorie(storage), wpis));
  } catch {
    // zły wpis lub brak zapisu – podsumowanie i tak się pokazuje
  }
}

// ---------- ekran HISTORIA ----------

function pokazHistorie() {
  const lista = wczytajHistorie(storage);
  el.historiaLista.replaceChildren();
  for (const w of lista) {
    const li = document.createElement("li");
    li.className = "historia-wpis";
    const pola = [
      ["historia-data", w.data],
      ["historia-wynik", `${w.dobre} / ${w.wszystkie}`],
      ["historia-czas", w.czas],
      ["historia-zakres", `do ${w.zakres}`],
    ];
    for (const [klasa, tekst] of pola) {
      const s = document.createElement("span");
      s.className = klasa;
      s.textContent = tekst;
      li.append(s);
    }
    el.historiaLista.append(li);
  }
  const pusta = lista.length === 0;
  el.historiaLista.hidden = pusta;
  el.historiaPusta.hidden = !pusta;
  el.historiaWyczysc.hidden = pusta;
  el.historiaPotwierdzenie.hidden = true;
}

function otworzHistorie(skad) {
  clearTimeout(stan.timer);
  stan.ekranPrzedHistoria = skad;
  pokazHistorie();
  pokazEkran("historia");
}

// Zdarzenia
for (const przycisk of document.querySelectorAll("[data-zakres]")) {
  przycisk.addEventListener("click", () => wybierzZakres(Number(przycisk.dataset.zakres)));
}

for (const przycisk of document.querySelectorAll("[data-seria]")) {
  przycisk.addEventListener("click", () => rozpocznij(Number(przycisk.dataset.seria)));
}

$("klawiatura").addEventListener("click", (e) => {
  const przycisk = e.target.closest("button");
  if (!przycisk) return;
  if (przycisk.dataset.cyfra !== undefined) dodajCyfre(przycisk.dataset.cyfra);
  else if (przycisk.dataset.akcja === "kasuj") kasuj();
});

document.addEventListener("keydown", (e) => {
  if (ekrany.cwiczenie.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) {
    e.preventDefault();
    dodajCyfre(e.key);
  } else if (e.key === "Backspace") {
    e.preventDefault();
    kasuj();
  }
});

$("jeszcze-raz").addEventListener("click", () => rozpocznij(stan.dlugosc));
$("powrot").addEventListener("click", () => {
  clearTimeout(stan.timer);
  pokazEkran("start");
});

$("historia-otworz").addEventListener("click", () => otworzHistorie("start"));
$("historia-z-podsumowania").addEventListener("click", () => otworzHistorie("podsumowanie"));
$("historia-wroc").addEventListener("click", () => pokazEkran(stan.ekranPrzedHistoria));
// „Wyczyść” – najpierw potwierdzenie w aplikacji (bez window.confirm).
// Fokus: na „Anuluj” (bezpieczny wybór, czytnik ekranu ogłasza pytanie), potem z powrotem.
$("historia-wyczysc").addEventListener("click", () => {
  el.historiaWyczysc.hidden = true;
  el.historiaPotwierdzenie.hidden = false;
  $("historia-anuluj").focus();
});
$("historia-anuluj").addEventListener("click", () => {
  el.historiaPotwierdzenie.hidden = true;
  el.historiaWyczysc.hidden = false;
  el.historiaWyczysc.focus();
});
$("historia-tak").addEventListener("click", () => {
  wyczyscHistorie(storage);
  pokazHistorie();
  $("historia-naglowek").focus();
});

pokazZakres();
uruchomPrzypomnienie({ pokazEkran, start: rozpocznij });

// ?start=10 (z powiadomienia lub kalendarza): od razu seria 10, potem adres bez "start",
// żeby odświeżenie nie startowało ponownie.
if (parametry.get("start") === "10") {
  rozpocznij(10);
  const adres = new URL(window.location.href);
  adres.searchParams.delete("start");
  history.replaceState(null, "", adres.pathname + adres.search + adres.hash);
} else {
  pokazEkran("start");
}
