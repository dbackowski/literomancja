# Literomancja – notatki dla Claude

Roguelike ze słowami po polsku (teksty interfejsu po polsku; z użytkownikiem rozmawiaj w jego języku).

- `core.js` – cała logika gry, bez DOM (działa też w Node). `fx.js` – efekty wizualne i dźwięk. `page.html` – interfejs.
- Po zmianach: `python3 build.py` (podgląd: `index.html` + `slowa.txt`) i `python3 build.py --web` (PWA w `dist/`).
- Balans sprawdzaj symulacją: `node tools/sim.js . common.txt human 60` (opis w nagłówku pliku).
- Zapis wyprawy w `localStorage` pod kluczem `literomancja.run.vN` – przy niezgodnej zmianie stanu podbij N.
- Teksty mają być neutralne płciowo (bez „pokonałeś”, „przeszedłeś” itp.).
- Opisy commitów pisz po polsku.
