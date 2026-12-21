# Schriftkontrast im Interviewstudio

Die sechs Layoutläufe ergeben die folgenden Kombinationen aus Schrift und Grundfläche. Die Liste führt gleiche Farbtöne auf einer deckenden Fläche und einer durchscheinenden Leiste getrennt. Bei der oberen und unteren Leiste ist die Grundfläche darunter im Raster der App gleichfarbig. Der Alpha-Anteil ändert dort das Ergebnis nicht. Berücksichtigt sind die RGB-Grundflächen in den gemessenen Zuständen inklusive Dialogen, ohne separate Bewertung aller Symbole und Systemelemente.

Für die Verläufe steht unten die zusätzliche Messung am gerenderten Hintergrund. Berechnet ist jeweils das Verhältnis der helleren zur dunkleren relativen Leuchtdichte, zu beiden Werten werden vorher 0,05 addiert. Die App verwendet für den gemessenen Text die eigene Untergrenze von 4,5 zu 1.

| Text | Grundfläche | Leiste | Verhältnis |
| --- | --- | --- | ---: |
| #4E625A | #E9F4F0 |  ·  | 5,798 |
| #4E625A | #F1F4F2 |  ·  | 5,891 |
| #06624F | #DBEDE6 |  ·  | 6,022 |
| #4E625A | #FAFBFA |  ·  | 6,290 |
| #4E625A | #FAFBFA | 0,91 | 6,290 |
| #06624F | #E9F4F0 |  ·  | 6,508 |
| #4E625A | #FFFFFF |  ·  | 6,524 |
| #A42E38 | #FAFBFA |  ·  | 6,689 |
| #A42E38 | #FFFFFF |  ·  | 6,939 |
| #06624F | #FAFBFA |  ·  | 7,059 |
| #06624F | #FFFFFF |  ·  | 7,323 |
| #FFFFFF | #06624F |  ·  | 7,323 |
| #91E4C4 | #204237 |  ·  | 7,436 |
| #C0D0CA | #1D342E |  ·  | 8,286 |
| #91E4C4 | #1D342E |  ·  | 8,907 |
| #FFAFAC | #19221F |  ·  | 9,287 |
| #FFFFFF | #034B3E |  ·  | 10,097 |
| #C0D0CA | #19221F |  ·  | 10,168 |
| #0C392E | #B3F5D6 |  ·  | 10,332 |
| #D6F7E9 | #103E36 |  ·  | 10,395 |
| #FFAFAC | #101614 |  ·  | 10,445 |
| #C0D0CA | #151D1A |  ·  | 10,729 |
| #91E4C4 | #19221F |  ·  | 10,930 |
| #0B241E | #91E4C4 |  ·  | 10,969 |
| #F3F8F6 | #293A34 |  ·  | 11,188 |
| #C0D0CA | #101614 |  ·  | 11,437 |
| #C0D0CA | #101614 | 0,93 | 11,437 |
| #EDFFFA | #103E36 |  ·  | 11,497 |
| #FFFFFF | #103E36 |  ·  | 11,902 |
| #91E4C4 | #101614 |  ·  | 12,293 |
| #F3F8F6 | #1D342E |  ·  | 12,363 |
| #172922 | #E6EBE8 |  ·  | 12,648 |
| #0B241E | #B5F7DF |  ·  | 13,487 |
| #172922 | #E9F4F0 |  ·  | 13,556 |
| #172922 | #F1F4F2 |  ·  | 13,774 |
| #172922 | #FAFBFA | 0,91 | 14,705 |
| #172922 | #FAFBFA |  ·  | 14,705 |
| #F3F8F6 | #19221F |  ·  | 15,170 |
| #172922 | #FFFFFF |  ·  | 15,254 |
| #F3F8F6 | #151D1A |  ·  | 16,006 |
| #F3F8F6 | #151C19 |  ·  | 16,145 |
| #F3F8F6 | #101614 | 0,93 | 17,062 |
| #F3F8F6 | #101614 |  ·  | 17,062 |

## Text vor der Welle

Für jede Kombination hat der Test die Schriftfarbe ermittelt, die Buchstaben kurz ausgeblendet und die RGB-Werte auf der Fläche hinter den einzelnen Zeilen aus einem Browserbild bestimmt. Die Tabelle nennt je Ausführung das ungünstigste Pixel aus allen Rechtecken. Sie umfasst Training, Übung, Auswertung und Einstieg in die Live-Hilfe bei 320, 390, 820 und 1.440 CSS-Pixeln mit 100 % Schrift im hellen und 135 % im dunklen Modus. Vollständig verdeckte Alternativtexte neben Symbolen werden durch ihren zugänglichen Namen geprüft und haben keine sichtbare Textfläche.

| Ausgabe | Browser | Fragmente | Text | Hintergrund | Minimum |
| --- | --- | ---: | --- | --- | ---: |
| Kompakt | chromium | 156 | #FFFFFF | #417D61 | 4,848 |
| Kompakt | firefox | 156 | #FFFFFF | #37725A | 5,649 |
| Kompakt | webkit | 156 | #FFFFFF | #3D7A5F | 5,063 |
| Vollversion | chromium | 156 | #FFFFFF | #417D61 | 4,848 |
| Vollversion | firefox | 156 | #FFFFFF | #37725A | 5,649 |
| Vollversion | webkit | 156 | #FFFFFF | #3D7A5F | 5,063 |

[Zurück zum Prüfbericht](PRUEFUNG.md)
