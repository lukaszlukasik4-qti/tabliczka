# Tabliczka

Prosta aplikacja do ćwiczenia tabliczki mnożenia dla dziecka. Działa w przeglądarce telefonu lub tabletu, także bez internetu (po pierwszym otwarciu).

- Zakres: „do 5” albo „do 10” (wybór zapamiętany na urządzeniu).
- Seria 10, 15 albo 20 działań, wynik i czas na końcu.
- Historia ostatnich 30 wyników (przycisk z wykresem na ekranie startowym).
- Codzienne przypomnienie dla rodzica (zębatka na ekranie startowym).

Adres: https://lukaszlukasik4-qti.github.io/tabliczka/

## Instalacja na ekranie głównym

- **Android (Chrome):** otwórz adres → menu ⋮ → „Dodaj do ekranu głównego” albo „Zainstaluj aplikację”.
- **iPhone / iPad (Safari):** otwórz adres → Udostępnij → „Do ekranu początkowego”.

Potem otwieraj Tabliczkę z ikony na ekranie.

## Przypomnienie

1. Na ekranie startowym stuknij zębatkę (Ustawienia dla rodzica).
2. Ustaw godzinę, zaznacz „Przypomnienie włączone”, stuknij „Zapisz”. Zezwól na powiadomienia, jeśli telefon zapyta.

Ograniczenia:
- Przypomnienie działa, gdy aplikacja jest otwarta – na ekranie albo w tle.
- Żeby przypominało zawsze (także po zamknięciu aplikacji) – stuknij „Dodaj do kalendarza” i otwórz pobrany plik.
- Wyciszony telefon = powiadomienie bez dźwięku.
- iPhone: powiadomienia działają tylko w aplikacji otwartej z ikony na ekranie początkowym.

## Test na telefonie

1. Otwórz aplikację z ikony na ekranie głównym.
2. Zębatka → „Sprawdź przypomnienie teraz” → ma się pokazać powiadomienie albo baner „Czas na tabliczkę!”; stuknięcie startuje serię 10.
3. Godzina w tle: ustaw godzinę za 2–3 minuty, zapisz, przejdź do innej aplikacji (Tabliczki nie zamykaj) i poczekaj – ma przyjść powiadomienie.
4. Kalendarz: „Dodaj do kalendarza” → otwórz pobrany plik → w kalendarzu jest codzienne wydarzenie o ustawionej godzinie.

## Uruchomienie lokalne (na komputerze)

W folderze `aplikacje/tabliczka`:

```
python3 -m http.server
```

i otwórz http://localhost:8000/ w przeglądarce. Serwer z testów: `node testy-ui/uruchom.mjs` (sam startuje i zamyka serwer).

## Testy

W folderze `aplikacje/tabliczka`:

```
npm test                    # logika i historia (node --test)
node testy-ui/uruchom.mjs   # testy ekranów w Chromium (Playwright), zapisują zrzuty do zrzuty/
```

## Dane

Wszystko (ustawienia, wybrany zakres, historia wyników) zostaje tylko na tym urządzeniu, w pamięci przeglądarki. Nic nie jest wysyłane. Historia nie zawiera imion ani innych danych osobowych. Wyczyścić ją można przyciskiem „Wyczyść” na ekranie historii.
