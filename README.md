# Literomancja

[![Testy i wdrożenie](https://github.com/dbackowski/literomancja/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/dbackowski/literomancja/actions/workflows/pages.yml)

Roguelike ze słowami po polsku.

![Literomancja – walka z Bykiem ortograficznym, w polu zaklęcia słowo MARCA](docs/screenshot.png)

Układasz wyrazy z liter w ręce i zadajesz nimi obrażenia wrogom. Wybierasz drogę na mapie, zbierasz talizmany i zwoje,
ulepszasz płytki i przebudowujesz worek liter. Każda forma ze słownika się liczy.

**[▶ Zagraj w przeglądarce](https://dbackowski.github.io/literomancja/)**

Gra działa jako PWA: na Androidzie (Chrome) można ją zainstalować przyciskiem na ekranie tytułowym albo z menu przeglądarki („Dodaj do ekranu głównego”). Po pierwszym uruchomieniu działa bez internetu.

## Uruchomienie lokalnie
```bash
python3 build.py --web
cd dist && python3 -m http.server 8000
```
Potem otwórz http://localhost:8000/

`python3 build.py` (bez `--web`) buduje pojedynczą stronę `index.html` + `slowa.txt` do podglądu.

## Pliki
| Plik | Co to jest |
|---|---|
| `core.js` | Logika: słownik, punktacja, talizmany, zwoje, ścieżki, wrogowie i elity, mapa, wydarzenia, walka. Działa w przeglądarce i w Node. |
| `fx.js` | Efekty: portrety wrogów (SVG), cząsteczki, animacje ataków, dźwięk (WebAudio). |
| `page.html` | Interfejs. Znaczniki `/*CORE*/` i `/*FX*/` są zastępowane treścią `core.js` i `fx.js`. |
| `build.py` | Buduje stronę do podglądu albo PWA (`--web`). |
| `web/` | Manifest, service worker, ikony i czcionki (offline) dla PWA. |
| `slowa.bin` | Słownik: 1 158 358 słów (2–10 liter), kodowanie prefiksowe + gzip. 106 153 z nich ma znacznik „popularne” – Wyrocznia podpowiada je w pierwszej kolejności. |
| `tools/build_dict.py` | Buduje `slowa.bin` z listy SJP.PL i oznacza słowa popularne (Morfeusz 2 + KWJP + `wordfreq`). |
| `tools/test.js` | Testy zasad: `node tools/test.js`. |
| `tools/sim.js` | Symulacja balansu: boty rozgrywają całe wyprawy. |
| `tools/icons.js` | Renderuje ikony PNG (wymaga Playwright). |
| `docs/screenshot.sh` | Odtwarza `docs/screenshot.png` (zrzut do README) w Chrome bez okna. |

## Licencje i źródła
- Słownik: [SJP.PL – wersja do gier słownych](https://sjp.pl/sl/growy/) (CC BY 4.0 / GPL 2).
- Słowa popularne: lematy z [Morfeusza 2](http://morfeusz.sgjp.pl/) (SGJP, BSD), częstości z [KWJP](https://github.com/ipipan/kwjp100-varia) (IPI PAN, CC BY 4.0)
  i [wordfreq](https://github.com/rspeer/wordfreq) (dane CC BY-SA 4.0).
- Czcionki: Alegreya i Alegreya Sans (SIL Open Font License 1.1).
