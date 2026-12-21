# Interviewstudio 1.0.0 · Prüfbericht

**Stand 21. Dezember 2026** · [Anleitung](ANLEITUNG.md) · [Fallmatrix](pruefdaten.json) · [Kontrastmessung](FARBEN.md) · [Quellen und Lizenzen](../THIRD_PARTY_NOTICES.md)

**Ergebnis.** Beide HTML-Ausgaben bestanden die vorgesehenen 154 Browserfälle mit insgesamt 1.695 Einzelprüfungen. Zehn zusätzliche Node-Tests bestanden. Alle Laufdaten stammen aus neu angelegten Browserprofilen und künstlichen Beispielen. In einem echten Bewerbungsgespräch wurden weder Mikrofon noch Bildschirm erfasst.

| Geprüfte Datei | Größe in Bytes | Browserfälle | Einzelprüfungen | Beobachtete Aktionen im zentralen Verteiler |
| --- | ---: | ---: | ---: | ---: |
| Kompakt · index.html im Quellordner | 6.173.191 | 77 von 77 | 853 | 77 von 77 |
| Vollversion · Interviewstudio.html und index.html im ZIP | 123.114.391 | 77 von 77 | 842 | 76 von 76 |

Die kompakte Version braucht eine Auswahl für Sprachpakete. In der Vollversion sind beide Pakete enthalten. Die zusätzliche Aktion der kompakten Ausgabe heißt `set-pack`. Die Testläufe prüfen auch die Zurückweisung einer falschen Datei. Die [Fallmatrix](pruefdaten.json) ordnet jede im Browser angeklickte Aktion mindestens einem Fall mit Wirkungsprüfung zu und enthält die vollständigen SHA-256-Werte beider HTML-Dateien. Die Anzahl deckt die Aktionsnamen ab. Wiederholte Buttons in nutzerdefinierten Listen können beliebig viele Instanzen bilden.

## Was die Anwendung abdeckt

Die drei Vorbilder wurden anhand ihrer Produktseiten betrachtet. [InterviewBee](https://interviewbee.ai/) verbindet Gesprächstraining mit Nachfragen. [LockedIn AI](https://www.lockedinai.com/) beschreibt Hilfen zur laufenden Frage mit Bezug zu Bewerbungsunterlagen. [Final Round AI](https://www.finalroundai.com/) kombiniert die Vorbereitung auf eine Zielrolle mit verschiedenen Gesprächsformaten. Der Vergleich bezieht sich auf beschriebene Funktionen. Kostenpflichtige Zugänge wurden nicht ausprobiert.

Im Interviewstudio bilden **Vorbereitung, Übung, erlaubte Live-Hilfe und Nachbereitung** einen gemeinsamen Ablauf. Ein Profil verbindet Stellenanzeige, Lebenslauf und eigene Notizen. Sieben Themen mit 59 deutsch-englischen Fragepaaren, eigene Fragen, Lesezeichen und Wiederholungen ergänzen die Arbeit am Stellenprofil. Die lokale Analyse sucht Textmerkmale und passende Auszüge. Das generative Modell kann auf ausdrücklichen Wunsch eigene Fragen und Formulierungen ergänzen. Fachliche Richtigkeit, persönliche Eignung und Erfolg im Gespräch lassen sich damit nicht feststellen.

Der Schwerpunkt liegt auf persönlichen Beispielen. Bildschirmaufgaben, automatische Sprechertrennung, heimliche Aufzeichnung und eine unsichtbare Anzeige für Bildschirmfreigaben gehören nicht zum Funktionsumfang. Das separate Lesefenster kann Angaben aus dem Profil enthalten und für Dritte sichtbar sein.

## Geprüfte Abläufe

| Ablauf | Wirkung und Abgrenzung | Fälle in der Matrix |
| --- | --- | --- |
| Start und Vorbereitung | Ohne Netzwerk aus einer Datei starten. Mit lokalem Webstart dieselben Bytes ausliefern. Neues Profil anlegen, bearbeiten und speichern. Gleichnamige Profile anhand ihrer eigenen Notizen unterscheiden. GitHub-Ziel in Kopfzeile und Hilfe prüfen. | journey, http, profiles, examples |
| Unterlagen | PDF, DOCX und UTF-8-Text lokal lesen. Fehlerhafte Eingaben behandeln, vorherige Inhalte schützen und Werte nach erneutem Start im Export vergleichen. | files |
| Training | Frage wählen, Pause, Zielzeit, Eingabe, Feedback und Übernahme der angezeigten Nachfrage. Problematische Fragen noch einmal üben und die frühere Antwort getrennt sehen. Eigene Fragen, Sprachen und Lesezeichen prüfen. | bank, coaching, journey, keyboard |
| Live-Hilfe | Frage und eigene Notiz trennen. Begleitfenster, Schriftgröße, passende Auszüge, Wechsel und reine Notiz ohne Frage. Bericht heruntergeladen und ausgewertet. | live, mobile |
| Daten und Wiederherstellung | Unterbrochene Entwürfe, Verlust des dauerhaften Speichers, Abbruch und Bestätigung von Löschaktionen sowie Sicherung und Import als verknüpfte Kopien. | data, drafts, persistence, memoryOnly |
| Parallele Fenster | Gegenläufige Änderungen aus zwei Fenstern als Datei und auf einem gemeinsamen lokalen Webursprung. Aktiven Profilentwurf erhalten. Bei konkurrierenden Antworten Kopie wählen, beide Fassungen anschließend über die zugehörigen Profile und Exporte identifizieren. | syncfile, syncweb, conflict |
| Dokumente | Text und Markdown heruntergeladen. Druckdialog im Test abgefangen. Druckansicht in drei Browsern geprüft. Chrome erzeugte je Ausgabe eine dreiseitige A4-PDF. Extrahierter Text enthielt die erste und letzte Passage, sämtliche 67 Testmarken und keine privaten Profilmarker. | print, http, journey |
| Sprache | Zwei künstlich gesprochene WAV-Dateien in allen drei Browsern lokal erkennen. Wortgruppen für Team, Projekt und Konflikt prüfen und beide Texte mit der heruntergeladenen Sicherung vergleichen. | voice |
| Audiofreigabe | Chrome mit virtuellem WAV-Mikrofon, zusätzlichen simulierten Tonquellen und echtem Ton eines zweiten Testtabs. Freigabe, Deaktivierung der Bildspur, Erkennung, Ende der Spuren und JSON-Export prüfen. | mic, share, tab, tabFile |
| KI | Eingebautes Browser-Modell und Vorlesen mit Testdoubles. Lokales Apple-Modell in drei Browsern tatsächlich aufgerufen. In Chrome zudem Tab-Ton, Transkription, automatische Antwort und Zuordnung im Export am Stück geprüft. | systemApis, apple, liveAI |
| Oberfläche | Tastatur, sichtbare Ziele, Touch, Überläufe, Maße, Farbschemata, Kontrast, Dialoge und Namen in der Barrierefreiheitsprüfung. | keyboard, mobile, layout, contrast, accessibility |

### Was bei einem Abbruch erhalten blieb

In Chrome wurde der Seitenprozess gezielt mit `Page.crash` beendet. Die Tests haben das Absturzereignis abgewartet. Die gespeicherte Antwort und in einem zweiten Versuch der noch eben eingegebene Satz waren nach Wiederöffnung wieder zugänglich. Auch der Zwischenstand eines offenen Profilentwurfs ließ sich prüfen oder verwerfen. WebKit und Firefox wurden durch Schließen und Wiederöffnen geprüft.

Die App nutzt IndexedDB und einen zusätzlichen lokalen Entwurf, soweit der Browser beide Speicher zulässt. Ein erfolgreich getesteter Seitenabsturz belegt keine vollständige Wiederherstellung bei Stromausfall oder nach dem Löschen von Browserdaten. Noch nicht in Text umgewandelter Ton und die letzten Sekunden der Uhr können verloren gehen. Verwende regelmäßig die JSON-Sicherung. Die App verschlüsselt Texte und Sicherungen nicht selbst.

### Bild, Ton und lokale KI

Chrome hat im isolierten Browser ausschließlich einen über einen eindeutigen Titel ausgewählten Testtab mit künstlicher Sprachausgabe erfasst. Der Browser lieferte eine Audio- und eine Bildspur. Nur die Audiospur wurde verarbeitet. Die Bildspur war deaktiviert. Der erwartete deutsche Satz über die Arbeit im Team und einen Konflikt kam als Text im Fragefeld und wortgleich in der exportierten Sitzung an. Das funktionierte als Datei und im lokalen Webstart. Der Kamera-Hinweis in Chrome bei lokalem Webstart ist im Protokoll separat erfasst. Der HTTP-Starter sperrt Kamerazugriff. Die Testoptionen zur Wahl des Tabs existieren nur im isolierten Prüfbrowser.

Im kombinierten Test lieferte der vorhandene lokale Apfel-Dienst nach ausdrücklicher Aktivierung den Vorschlag. Das Ergebnis im Browser und in der exportierten Sitzung stimmten überein. Das prüft den vollständigen Weg der Daten. Die Richtigkeit der KI-Aussagen muss der Anwender prüfen. [Apfel](https://github.com/Arthur-Ficial/apfel) und [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) sind getrennte, optionale Wege.

**Offen in der Praxis** bleiben echtes Mikrofon, Kopfhörerton während einer Tabfreigabe, Call-Plattformen, verschiedene Akzente und Umgebungsgeräusche, physische Mobilgeräte, Screenreader, native Druckdialoge und ein tatsächlich installiertes Browser-Sprachmodell. Die simulierten Stimmen belegen die Steuerung des Vorlesens. Eine echte Audioausgabe einer Systemstimme wurde dabei nicht abgehört. Für echte Live-Gespräche bitte erst die Zustimmung aller Beteiligten einholen. Die [Freigabequellen](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) hängen von Browser und Betriebssystem ab.

## Gestaltung und Bedienbarkeit

Nach dem [Apple Design Skill](https://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b) liegen die vier Ziele auf breiten Fenstern in der Seitenleiste und bei wenig Platz unten in einer beschrifteten Tab-Leiste ([sidebars.md › Best practices](https://developer.apple.com/design/human-interface-guidelines/sidebars), [tab-bars.md › Best practices](https://developer.apple.com/design/human-interface-guidelines/tab-bars)). Systemschrift, sichtbarer Tastaturfokus und eine eigene Untergrenze von 44 × 44 CSS-Pixeln für die gemessenen Bedienflächen folgen [typography.md › Using system fonts](https://developer.apple.com/design/human-interface-guidelines/typography) und [accessibility.md › Mobility](https://developer.apple.com/design/human-interface-guidelines/accessibility). Nach [Apple Design von Emil Kowalski](https://github.com/emilkowalski/skills/blob/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design/SKILL.md) bleiben Übergänge kurz und reduzierte Bewegung wird berücksichtigt. Die ruhige grüne Welle, die Reihenfolge der Inhalte und die Kontrastgrenze von 4,5 zu 1 für den gemessenen Text sind eigene Gestaltungsentscheidungen.

- Je Browser und Ausgabe **266 Ansichten** mit Breiten von 320 bis 1.440 CSS-Pixeln, darunter Querformat mit 812 × 375, hell und dunkel sowie ausgewählte Varianten mit 135 % Grundschrift. Geprüft wurden Seitenüberlauf, Textfragmente in Schaltflächen, ausgewählte Optionsbeschriftungen und Bedienflächen. Das ersetzt keine Sichtprüfung beliebig langer Eingaben.
- **96 Zustände** mit axe-core 4.14.1 und den ausgewählten WCAG-Tags für 2.0 A/AA, 2.1 A/AA und 2.2 AA. Im Schlusslauf gab es keine als Verstoß gemeldete Regel. Für vier Verlaufsflächen je Lauf verlangte axe eine gesonderte Farbprüfung. Das Ergebnis ist keine vollständige WCAG-Zertifizierung.
- [43 Grundkombinationen und 936 Textfragmente vor der Welle](FARBEN.md) wurden gesondert berechnet bzw. an Browserbildern ausgewertet. Das kleinste Verhältnis der Basisfarben lag bei 5,798 zu 1. Über den Verläufen waren es 4,848 zu 1.
- [Beispielansicht auf kleinem Bildschirm](Mobil.png) · [Training](Training.png) · [Live-Hilfe](Live-Hilfe.png). Die Symbole stammen aus Lucide und Primer Octicons. Das App-Logo und die Welle sind eigenständige SVG-Grafiken.

## Frühere Befunde und Nachprüfung

| Beobachtung im Vorlauf | Maßnahme und Nachtest |
| --- | --- |
| PDF-Text stand beim Dateistart nicht bereit. | Der Build liefert den PDF-Worker im klassischen Format mit. Dateien lokal eingelesen, erneut geöffnet und in der Sicherung kontrolliert. |
| Chrome konnte aus einer lokalen Datei den Audioprozessor nicht zuverlässig als Modul laden. PCM-WAV benötigte in Firefox einen unabhängigen Leseweg. | Für den Dateistart gibt es einen alternativen Audioprozessor und einen eigenen PCM-Leser. Mikrofon mit virtuellem Ton, echte Tab-Erkennung und zweisprachiger Dateitest bestanden. |
| Erste Tab-Tonprobe ohne Pegel | Das Testprogramm hatte Chrome stumm gestartet. Der isolierte Folgelauf nutzt einen virtuellen Ausgang und prüft tatsächliche Audiodaten. Die Kamera bleibt beim Webstart gesperrt. |
| Unterbrochener Entwurf, schmale Profilauswahl und sehr frühe Wiederholung | Bedienwege und Wartebedingungen geprüft. Der Endtest wählt die gewünschte Stelle auf 320, 390 und 820 Pixeln und bestätigt Änderungen nach erneuter Öffnung. |
| Scrollbarer Ton-Dialog der Vollversion für die Tastatur schwer erreichbar | Eigenes Fokusziel ergänzt. Alle drei Browser erreichten den Textbereich und die Ende-Taste bewegte ihn. Erneute axe-Prüfung ohne gemeldeten Verstoß. |
| Falscher Überstand im Kontrasttest | Der Prüfcode maß bei 320 Pixeln auch die für Screenreader erhaltene, visuell verdeckte Beschriftung „Neu mischen“. Jetzt werden die sichtbaren Schriftfragmente in der Karte gemessen. Die Schaltfläche behält ihren Namen. |

Die lokalen Prüfbelege trennen frühere Fehlversuche, Messfehler und Endstand. `Vorbefunde/Zuordnung.csv` verweist pro Browser und früherem HTML-Hash auf die Nachtests beider Ausgaben. Die Testdateien enthalten ausschließlich synthetische Daten.

## Reproduzieren

Getestet auf macOS 27.2.1 mit Node.js 24.19.0, Playwright 1.66.1, Chrome 159.0.8154.113, WebKit 27.2 und Firefox 162.0.1. Die Dateien in der Fallmatrix verwenden die Playwright-Bezeichnung `chromium` auch für den installierten Chrome. Für die Textprüfung der PDF muss `pdftotext` verfügbar sein. Im Quellordner mit Node.js ab 22.16 und npm ausführen.

~~~sh
npm ci
npm test
npm run format:check
npx playwright install chromium webkit firefox
QA_OUT=artifacts/kompakt npm run qa
~~~

Die normalen Browserläufe berühren weder echte Geräte noch ein externes KI-Konto. Die Testseiten verwenden frische Profile, überwiegend ohne Netz. Lokale HTTP-Prüfungen laufen auf der Loopback-Adresse und vergleichen vorab die ausgelieferten Bytes mit der angegebenen Datei. Der Test `systemApis` ersetzt die optionalen Browser-Schnittstellen. Die separaten Modelltests verwenden den echten lokalen Dienst erst nach bewusster Auswahl.

### Ausgabe mit beiden Sprachpaketen

Die Originalarchive [Deutsch](https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip) und [Englisch](https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip) unverändert in den Ordner `private` legen. Das Build-Programm prüft die in `src/voice.js` festgehaltenen SHA-256-Werte. Die Archive bleiben außerhalb der Versionsverwaltung.

~~~sh
mkdir -p private
export MODELS_DIR="$PWD/private"
export STUDIO_HTML="$PWD/private/Interviewstudio.html"
node tools/build.mjs
node tools/build.mjs --check
QA_INPUT="$STUDIO_HTML" QA_OUT=artifacts/voll npm run qa
unset STUDIO_HTML
~~~

### Zusätzliche Sprach- und Modelltests

Kurze, rein künstliche Sprachproben im Ordner `private` als `de.wav` und `en.wav` bereitstellen. Die Vorlage ist 16-Bit-PCM, 44.100 Hz, mono. Ein Beispiel für einen Mac mit den Stimmen Anna und Samantha sowie ffmpeg folgt. Die Sprachproben sind nicht Bestandteil der Auslieferung.

~~~sh
export QA_AUDIO="$PWD/private"
say -v Anna -o "$QA_AUDIO/de.aiff" 'Erzählen Sie mir bitte etwas über Ihre Arbeit im Team. Wie haben Sie einen Konflikt gelöst?'
say -v Samantha -o "$QA_AUDIO/en.aiff" 'Tell me something about your last project. How did you handle a conflict at work?'
for lang in de en
do
  ffmpeg -i "$QA_AUDIO/$lang.aiff" -ar 44100 -ac 1 -c:a pcm_s16le "$QA_AUDIO/$lang.wav"
done
~~~

Für die folgenden Befehle `QA_INPUT` jeweils auf die gewünschte Datei setzen. Das Mikrofon verwendet nur virtuelle Testgeräte. Für die reale Tab-Freigabe verwendet der Test einen eigens erzeugten, eindeutig benannten Tab in einer separaten Chrome-Instanz. Die Browser-Testoptionen sind im [Chromium-Test für die Bildschirmfreigabe](https://chromium.googlesource.com/chromium/src/%2B/refs/heads/main/chrome/browser/media/webrtc/webrtc_getdisplaymedia_browsertest.cc) beschrieben.

~~~sh
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export MODELS_DIR="$PWD/private"
export QA_INPUT="$PWD/private/Interviewstudio.html"
export ZIEL="$PWD/artifacts/voll"
CASES=voice QA_OUT="$ZIEL-sprache" npm run qa
CASES=mic,share,tab,tabFile ENGINES=chromium QA_OUT="$ZIEL-ton" npm run qa
~~~

Die nächsten beiden Läufe nur mit dem vertrauten, bereitstehenden lokalen Apfel-Modell am Anschluss 11434 ausführen. Die Modellantwort ist variabel. Geprüft werden auch Zustand, Weiterverwendung und Zuordnung im Export.

~~~sh
TEST_APPLE=1 CASES=apple QA_OUT="$ZIEL-ki" npm run qa
TEST_APPLE=1 CASES=liveAI ENGINES=chromium QA_OUT="$ZIEL-gespraech" npm run qa
~~~

Für die kompakte Fassung `QA_INPUT="$PWD/index.html"` und einen eigenen Ausgabeordner verwenden. Jeder Lauf erzeugt `bilanz.json` mit Versionsbezug. Bereits vorhandene Belege sollten in getrennten Ordnern bleiben.
