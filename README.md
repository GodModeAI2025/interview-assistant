# Interviewstudio

**Bereite dich mit deinen eigenen Beispielen auf ein Bewerbungsgespräch vor.** Das Interviewstudio läuft direkt im Browser. Übe auf Deutsch oder Englisch, begleite mit Erlaubnis ein Gespräch und wiederhole später genau die Fragen, bei denen du unsicher warst.

[Download und Mac-Starter](https://github.com/GodModeAI2025/interview-assistant/releases/latest) · [Anleitung](docs/ANLEITUNG.md) · [Prüfbericht](docs/PRUEFUNG.md) · [Quellen und Lizenzen](THIRD_PARTY_NOTICES.md)

![Interviewstudio mit der ersten Frage, dem Musterprofil und der weiteren Runde](docs/Training.png)

## Deine erste Runde

1. **Interviewstudio.html** aus dem privaten Release herunterladen, an einen festen Ort legen und öffnen. In der ZIP-Ausgabe heißt dieselbe Datei **index.html**. Beide Sprachpakete sind bereits enthalten.
2. **Training starten**. Das fiktive Musterprofil ist zum Ausprobieren da. Für die eigene Bewerbung **Eigenes Profil anlegen** wählen, die Zielrolle eintragen und nach Möglichkeit Lebenslauf und Stellenanzeige ergänzen.
3. **Antwort diktieren** oder schreiben. **Feedback ansehen** zeigt, welche Punkte im Text erkennbar sind. Mit **Nachfrage üben** bearbeitest du die nächste Frage gleich im Gespräch.
4. Über **Beenden** zur Auswertung wechseln. Übe offene Punkte noch einmal oder lade einen Bericht. Sichere deine Daten regelmäßig über **Daten und Sicherung**.

Das Interviewstudio braucht für diese Schritte weder einen Account noch einen API-Schlüssel. Die kleinere **index.html im Quellrepository** enthält die Spracherkennung ohne Modelle. Für Diktat und Tab-Ton kannst du dort unter **Ton und KI** das passende Originalpaket wählen.

## Im Gespräch

Gib unter **Live-Hilfe** eine Frage ein. Du bekommst eine kurze Antwortstruktur und Fundstellen aus deinen Unterlagen. Auf Wunsch begleitet dich ein eigenes Lesefenster. Für Ton aus einem anderen Browser-Tab wähle in Chrome den Gesprächs-Tab und aktiviere im Freigabedialog den Ton. Die App hält Gesprächsnotizen und erkannte Fragen als Text fest.

![Live-Hilfe mit Frage, eigenen Notizen, Antwortplan und einem passenden Beispiel](docs/Live-Hilfe.png)

Verwende nur Hilfsmittel, die im Gespräch erlaubt sind. Hole vor der Transkription die Einwilligung aller Beteiligten ein. Wenn du deinen gesamten Bildschirm teilst, kann auch das Lesefenster zu sehen sein.

## Lokale KI dazuschalten

Für neue Formulierungen, individuelle Nachfragen und ausführlicheres Feedback kannst du ein unterstütztes Browser-Modell oder das lokale Apple-Modell verwenden. Die KI bleibt zunächst aus.

Auf einem Mac mit laufendem **Apfel** und Node.js 22.16 oder neuer das ZIP entpacken und **Mit lokaler KI starten.command** öffnen. Unter **Ton und KI** das **Mac-Modell aktivieren**. Für automatische Vorschläge in einer Live-Runde zusätzlich das Häkchen unter der Frage setzen. [Einrichtung und Grenzen](docs/ANLEITUNG.md#lokale-ki).

**Prüfe die Fakten.** Ein Stichwort oder eine gut klingende KI-Antwort kann eine Erfahrung falsch wiedergeben. Nutze nur Beispiele, die du selbst vertreten kannst.

## Speicherorte

Profile, Antworten und Notizen bleiben im jeweiligen Browserprofil. Die App speichert weder Aufnahmedateien noch Bildschirmbilder. Die lokalen Texte und exportierten Sicherungen sind unverschlüsselt. Eine andere Datei, ein anderer Browser oder der Mac-Starter können einen getrennten Speicher verwenden. Vor einem Wechsel eine JSON-Sicherung herunterladen und am Ziel **Datei einlesen** wählen.

## Für die Entwicklung

Mit Node.js ab 22.16 und npm im Quellrepository ausführen.

~~~sh
npm ci
npm run build
npm test
~~~

Die Anwendung öffnet sich ohne Build direkt aus der eingecheckten HTML-Datei. Einzelheiten zur Modellausgabe, den Browsern und den Prüfungen stehen im [Prüfbericht](docs/PRUEFUNG.md). Die gebündelten Drittanbieterkomponenten behalten ihre jeweiligen Lizenzen. Die Anwendung selbst ist ein privates Projekt.
