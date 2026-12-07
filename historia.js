// Historia wyników serii: czyste funkcje + odczyt/zapis w localStorage (przekazanym jako storage).
// Wpis: {data: "RRRR-MM-DD HH:MM", dobre, wszystkie, czas: "m:ss", zakres}. Bez danych osobowych.

export const KLUCZ_HISTORIA = "tabliczka.historia";
export const MAKS_WPISOW = 30;

const WZOR_DATY = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const WZOR_CZASU = /^\d+:[0-5]\d$/;
const ZAKRESY = [5, 10];

// Czy wpis ma wszystkie wymagane pola w dobrym formacie.
export function poprawnyWpis(w) {
  return (
    w !== null &&
    typeof w === "object" &&
    !Array.isArray(w) &&
    typeof w.data === "string" &&
    WZOR_DATY.test(w.data) &&
    Number.isInteger(w.wszystkie) &&
    w.wszystkie > 0 &&
    Number.isInteger(w.dobre) &&
    w.dobre >= 0 &&
    w.dobre <= w.wszystkie &&
    typeof w.czas === "string" &&
    WZOR_CZASU.test(w.czas) &&
    ZAKRESY.includes(w.zakres)
  );
}

// Kopia tylko dozwolonych pól (żadne inne dane nie trafiają do historii).
function oczysc(w) {
  return { data: w.data, dobre: w.dobre, wszystkie: w.wszystkie, czas: w.czas, zakres: w.zakres };
}

// Data i godzina lokalna "RRRR-MM-DD HH:MM".
export function formatujDate(data) {
  const d2 = (n) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${d2(data.getMonth() + 1)}-${d2(data.getDate())} ${d2(data.getHours())}:${d2(data.getMinutes())}`;
}

// Nowa lista: najnowszy wpis na początku, maksymalnie 30 (najstarsze odpadają). Nie zmienia `lista`.
export function dodajWynik(lista, wpis) {
  if (!poprawnyWpis(wpis)) {
    throw new Error("Niepoprawny wpis historii.");
  }
  const stare = Array.isArray(lista) ? lista : [];
  return [oczysc(wpis), ...stare].slice(0, MAKS_WPISOW);
}

// Odczyt historii. Brak klucza, uszkodzony JSON, brak storage -> []. Złe wpisy pomijane. Nie rzuca.
export function wczytajHistorie(storage) {
  try {
    const tekst = storage.getItem(KLUCZ_HISTORIA);
    if (tekst === null || tekst === undefined) return [];
    const dane = JSON.parse(tekst);
    if (!Array.isArray(dane)) return [];
    return dane.filter(poprawnyWpis).map(oczysc).slice(0, MAKS_WPISOW);
  } catch {
    return [];
  }
}

// Zapis historii. Zwraca true, gdy się udało (localStorage może być niedostępny).
export function zapiszHistorie(storage, lista) {
  try {
    storage.setItem(KLUCZ_HISTORIA, JSON.stringify(lista));
    return true;
  } catch {
    return false;
  }
}

// Usunięcie całej historii. Zwraca true, gdy się udało.
export function wyczyscHistorie(storage) {
  try {
    storage.removeItem(KLUCZ_HISTORIA);
    return true;
  } catch {
    return false;
  }
}
