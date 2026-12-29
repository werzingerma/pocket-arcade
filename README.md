# pocket arcade

retro-spiele fürs handy. läuft im browser, auch offline.

**spielen:** https://werzingerma.github.io/pocket-arcade/

## spiele

- snake
- minesweeper
- space invaders

## offline spielen

Öffne die [Startseite](https://werzingerma.github.io/pocket-arcade/) einmal mit Internetverbindung. Sobald „funktioniert auch offline“ erscheint, kannst du die Seite schließen und alle drei Spiele ohne Netz starten. Du musst die Spiele vorher nicht einzeln öffnen.

Die Dateien bleiben im jeweiligen Browserprofil. Wenn du die Websitedaten löschst oder der Browser den Speicher freigibt, öffne die Startseite erneut online.

## installieren (optional)

**iphone:** safari → teilen → "zum home-bildschirm"
**android:** chrome → menü → "zum startbildschirm hinzufügen"

## offline-modus testen

Der [Browsertest](.github/workflows/offline.yml) läuft bei jedem Push und Pull Request. Er lädt die App im Unterverzeichnis `/pocket-arcade/`, trennt die Verbindung und startet alle drei Spiele in einem neuen Tab. Er prüft auch den direkten Einstieg über ein Spiel, die Rückkehr zum Menü, fremde Caches und den Fall einer fehlenden Spieldatei.

Lokal mit Node.js 26 ausführen.

```sh
cd _tests
npm ci --ignore-scripts
npx playwright install --only-shell chromium
npm test
```

Mit `npm test -- https://werzingerma.github.io/pocket-arcade/` lässt sich dieselbe Offline-Navigation gegen die veröffentlichte Seite prüfen. Der simulierte Downloadfehler läuft nur lokal.

Bei Änderungen an Spieldateien, Menü, Styles oder Icons die Cache-Version in `sw.js` erhöhen. Neue Offline-Dateien in `ASSETS` ergänzen.

## known issues

- highscores werden nicht gespeichert
- space invaders auf kleinen screens etwas eng

## todo

- [ ] highscores (localstorage)
- [ ] sound
- [ ] tetris

---

mit license
