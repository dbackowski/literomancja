# Literomancja

**[▶ Zagraj w przeglądarce](https://dbackowski.github.io/literomancja/)**

Roguelike ze słowami po polsku. Układasz wyrazy z liter w ręce i zadajesz nimi obrażenia wrogom. Wybierasz drogę na mapie, zbierasz talizmany i zwoje, ulepszasz płytki i przebudowujesz worek liter. Każda forma ze słownika się liczy.

Gra działa jako PWA: na Androidzie (Chrome) można ją zainstalować przyciskiem na ekranie tytułowym albo z menu przeglądarki („Dodaj do ekranu głównego”). Po pierwszym uruchomieniu działa bez internetu.

## Uruchomienie lokalnie
```bash
python3 build.py --web
cd dist && python3 -m http.server 8000
```
Potem otwórz http://localhost:8000/

`python3 build.py` (bez `--web`) buduje pojedynczą stronę `index.html` + `slowa.txt` do podglądu.

## GitHub Pages
Workflow `.github/workflows/pages.yml` przy każdym pushu na `main` buduje `dist/` i publikuje go na GitHub Pages.
Jednorazowo trzeba w ustawieniach repozytorium (Settings → Pages) ustawić Source na „GitHub Actions”.

## Pliki
| Plik | Co to jest |
|---|---|
| `core.js` | Logika: słownik, punktacja, talizmany, zwoje, ścieżki, wrogowie i elity, mapa, wydarzenia, walka. Działa w przeglądarce i w Node. |
| `fx.js` | Efekty: portrety wrogów (SVG), cząsteczki, animacje ataków, dźwięk (WebAudio). |
| `page.html` | Interfejs. Znaczniki `/*CORE*/` i `/*FX*/` są zastępowane treścią `core.js` i `fx.js`. |
| `build.py` | Buduje stronę do podglądu albo PWA (`--web`). |
| `web/` | Manifest, service worker, ikony i czcionki (offline) dla PWA. |
| `slowa.bin` | Słownik: 1 158 358 słów (2–10 liter), kodowanie prefiksowe + gzip. |
| `tools/build_dict.py` | Buduje `slowa.bin` z listy SJP.PL. |
| `tools/icons.js` | Renderuje ikony PNG (wymaga Playwright). |

## Licencje i źródła
- Słownik: [SJP.PL – wersja do gier słownych](https://sjp.pl/sl/growy/) (CC BY 4.0 / GPL 2).
- Czcionki: Alegreya i Alegreya Sans (SIL Open Font License 1.1).
