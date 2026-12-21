// Das Material ist für das Interviewstudio geschrieben. Die Beispiele enthalten keine realen Arbeitgeber.
export const tracks = {
  mix: ['Gemischt', 'Mixed', 'shuffle'],
  start: ['Kennenlernen', 'Introduction', 'messages-square'],
  story: ['Verhalten', 'Behaviour', 'waypoints'],
  lead: ['Führung', 'Leadership', 'users'],
  product: ['Produkt & Fallstudie', 'Product & case', 'layers'],
  tech: ['Systemdesign', 'System design', 'network'],
  code: ['Programmierung', 'Coding', 'code-xml'],
  end: ['Abschluss', 'Closing', 'flag'],
  own: ['Eigene Fragen', 'My questions', 'pencil-line'],
  stars: ['Gemerkt', 'Saved', 'bookmark']
}
export const topics = Object.keys(tracks).slice(1, -2)
export const sample = {
  id: 'sample',
  kind: 'profile',
  demo: true,
  role: 'Product Manager',
  company: '',
  cv: `Seit vier Jahren begleite ich digitale Produkte von der ersten Nutzerbefragung bis zur Einführung.
Als zwei Teams um dieselbe Entwicklungskapazität konkurrierten, moderierte ich einen Workshop und priorisierte nach Kundennutzen. Beide Teams trugen die Entscheidung mit.
Für den Einstieg neuer Kunden führte ich zwölf Interviews. Nach einem Test mit einer kürzeren Anmeldung stieg die Abschlussquote von 61 auf 74 Prozent.
Als ein Pilotprojekt sein Ziel verfehlte, sprach ich mit dem Support und änderte die Reihenfolge der Funktionen. Nach sechs Wochen sank die Zahl der Anfragen um ein Viertel.
Ich betreute ein Team aus Design, Analyse und Entwicklung. Wir halbierten die Zeit bis zur ersten Rückmeldung.`,
  job: `Du entwickelst zusammen mit Design und Entwicklung eine digitale Plattform. Im Mittelpunkt stehen Priorisierung, Nutzerinterviews und die Auswertung von Experimenten. Du vertrittst die Produktstrategie gegenüber mehreren Teams und machst den Erfolg anhand von Kennzahlen sichtbar.`,
  notes:
    'Mich motiviert es, komplexe Abläufe für Menschen einfacher zu machen. Ich möchte erfahren, wie das Team Entscheidungen über die Roadmap trifft.',
  changed: 1,
  rev: 'sample'
}
const pool = {
  start: [
    [
      'Erzählen Sie kurz von sich. Was führt Sie zu dieser Stelle?',
      'Tell me a little about yourself. What brings you to this role?'
    ],
    ['Was reizt Sie an {role} besonders?', 'What interests you most about {role}?'],
    [
      'Was möchten Sie in den ersten 90 Tagen erreichen?',
      'What would you aim to achieve in your first 90 days?'
    ],
    [
      'Welche Stärke aus Ihrer letzten Tätigkeit hilft Ihnen hier konkret?',
      'Which strength from your last role would make a difference here?'
    ],
    ['Warum möchten Sie sich beruflich verändern?', 'Why are you looking for a change now?'],
    [
      'An welcher Fähigkeit arbeiten Sie gerade? Wie messen Sie den Fortschritt?',
      'Which skill are you developing right now and how do you measure progress?'
    ],
    [
      'Was sollten wir über Sie erfahren, das in Ihrem Lebenslauf fehlt?',
      'What should we know about you that is missing from your résumé?'
    ],
    [
      'Was bedeutet für Sie gute Zusammenarbeit mit anderen Fachbereichen?',
      'What does good cross-functional collaboration look like to you?'
    ],
    [
      'Welche Erfahrung qualifiziert Sie besonders für {role}?',
      'Which experience best prepared you for {role}?'
    ]
  ],
  story: [
    [
      'Wann mussten Sie eine schwierige Entscheidung unter Zeitdruck treffen?',
      'Tell me about a difficult decision you had to make under time pressure.'
    ],
    [
      'Beschreiben Sie einen Konflikt im Team. Wie haben Sie ihn gelöst?',
      'Describe a conflict within your team. How did you resolve it?'
    ],
    [
      'Erzählen Sie von einem Fehler und davon, was Sie daraus gelernt haben.',
      'Tell me about a mistake you made and what you learned.'
    ],
    [
      'Wie sind Sie zuletzt mit widersprüchlichen Prioritäten umgegangen?',
      'How did you handle competing priorities most recently?'
    ],
    [
      'Wann haben Sie Ihre Meinung aufgrund neuer Daten geändert?',
      'When did new evidence change your mind?'
    ],
    [
      'Wie sind Sie mit einer Beschwerde umgegangen, die Sie zunächst nicht nachvollziehen konnten?',
      'How did you handle a customer complaint you initially disagreed with?'
    ],
    [
      'Erzählen Sie von einem Projekt, dessen Ziel unklar war.',
      'Tell me about a project without a clear goal.'
    ],
    [
      'Wann mussten Sie einer Entscheidung widersprechen und sie anschließend mittragen?',
      'When did you disagree with a decision and then commit to it?'
    ],
    [
      'Wann haben Sie einen umständlichen Prozess vereinfacht?',
      'Tell me about a process you made simpler.'
    ],
    [
      'Welches kritische Feedback hat Ihre Arbeitsweise verändert?',
      'Which critical feedback changed how you work?'
    ]
  ],
  lead: [
    [
      'Wie würden Sie ein Team durch eine ungeplante Veränderung führen?',
      'How would you lead a team through an unexpected change?'
    ],
    [
      'Wie haben Sie Verantwortung abgegeben, ohne den Überblick zu verlieren?',
      'How did you delegate ownership while staying informed?'
    ],
    [
      'Wie führen Sie ein Gespräch über anhaltende Leistungsschwierigkeiten?',
      'How would you address persistent underperformance?'
    ],
    [
      'Was tun Sie, wenn zwei Teams dieselbe knappe Ressource brauchen?',
      'What do you do when two teams need the same scarce resource?'
    ],
    [
      'Wie schaffen Sie Raum für Widerspruch in Ihrem Team?',
      'How do you make it safe to challenge your decisions?'
    ],
    [
      'Wie haben Sie eine Kollegin oder einen Kollegen in der Entwicklung unterstützt?',
      'How did you help a colleague grow in their role?'
    ],
    [
      'Wie gehen Sie mit einem unrealistischen Ziel der Geschäftsleitung um?',
      'How do you handle an unrealistic target set by leadership?'
    ],
    [
      'Woran merken Sie, dass Ihr Führungsstil wirkt?',
      'How do you know your leadership style is effective?'
    ]
  ],
  product: [
    [
      'Wie priorisieren Sie, wenn Kundennutzen und Umsatz in verschiedene Richtungen weisen?',
      'How would you prioritise when customer value and revenue pull in different directions?'
    ],
    [
      'Die Abschlussquote sinkt um 15 Prozent. Wie grenzen Sie die Ursache ein?',
      'Conversion has dropped by 15 percent. How would you isolate the cause?'
    ],
    [
      'Wie testen Sie eine Produktidee in einer Woche mit kleinem Budget?',
      'How would you test a product idea in a week on a small budget?'
    ],
    [
      'Wie würden Sie die Nachfrage nach einem neuen Mobilitätsdienst abschätzen?',
      'How would you estimate demand for a new mobility service?'
    ],
    [
      'Eine beliebte Funktion verursacht hohe Kosten. Würden Sie sie einstellen?',
      'A popular feature is expensive to maintain. Would you retire it?'
    ],
    [
      'Welche Kennzahl eignet sich für den Einstieg neuer Nutzer? Was übersieht sie?',
      'What is a useful onboarding metric and what does it miss?'
    ],
    [
      'Wie prüfen Sie, ob eine Preiserhöhung sinnvoll ist?',
      'How would you decide whether to raise prices?'
    ],
    [
      'Wie gehen Sie vor, wenn ein Experiment ein uneindeutiges Ergebnis liefert?',
      'What would you do with an inconclusive experiment?'
    ]
  ],
  tech: [
    [
      'Wie entwerfen Sie einen zuverlässigen Benachrichtigungsdienst für eine Million Menschen?',
      'How would you design a reliable notification service for a million people?'
    ],
    [
      'Wie verhindern Sie doppelte Buchungen bei vielen gleichzeitigen Anfragen?',
      'How would you prevent double bookings under heavy concurrent traffic?'
    ],
    [
      'Wie migrieren Sie eine große Datenbank im laufenden Betrieb?',
      'How would you migrate a large database without downtime?'
    ],
    [
      'Wie grenzen Sie sporadische Latenzspitzen in einem verteilten System ein?',
      'How would you investigate intermittent latency spikes in a distributed system?'
    ],
    [
      'Wie würden Sie eine Offline-Synchronisation mit Konfliktbehandlung planen?',
      'How would you design offline sync and resolve conflicting edits?'
    ],
    [
      'Wann würden Sie einen Cache einsetzen und wie halten Sie ihn aktuell?',
      'When would you add a cache and how would you keep it up to date?'
    ],
    [
      'Wie gestalten Sie Zugriffskontrollen für mehrere Organisationen in derselben Anwendung?',
      'How would you design access controls in a multi-tenant app?'
    ],
    ['Wie überwachen Sie eine neue API nach der Einführung?', 'How would you monitor a newly released API?']
  ],
  code: [
    [
      'Wie finden Sie den ersten Buchstaben, der in einem Text nur einmal vorkommt?',
      'How would you find the first non-repeating character in a string?'
    ],
    [
      'Wie erkennen Sie, ob zwei Zahlen in einer Liste zusammen einen Zielwert ergeben?',
      'How would you find two numbers in a list that add up to a target?'
    ],
    [
      'Wie führen Sie zwei sortierte Listen effizient zusammen?',
      'How would you merge two sorted lists efficiently?'
    ],
    [
      'Wie prüfen Sie eine Zeichenfolge auf korrekt geschachtelte Klammern?',
      'How would you check whether brackets in a string are balanced?'
    ],
    [
      'Wie würden Sie die häufigsten zehn Einträge eines Datenstroms bestimmen?',
      'How would you find the ten most frequent items in a stream?'
    ],
    [
      'Wie erkennen Sie einen Zyklus in einer verketteten Liste?',
      'How would you detect a cycle in a linked list?'
    ],
    [
      'Wie testen Sie eine Funktion, die überlappende Zeitintervalle zusammenfasst?',
      'How would you test a function that merges overlapping time intervals?'
    ],
    [
      'Wie würden Sie den kürzesten Weg in einem ungewichteten Graphen finden?',
      'How would you find the shortest path in an unweighted graph?'
    ]
  ],
  end: [
    ['Welche Fragen haben Sie an uns?', 'What questions do you have for us?'],
    [
      'Welche Rahmenbedingungen sind Ihnen bei Ihrer nächsten Stelle wichtig?',
      'What conditions matter most in your next role?'
    ],
    [
      'Welche Gehaltsvorstellung haben Sie für diese Position?',
      'What are your salary expectations for this position?'
    ],
    ['Was brauchen Sie von Ihrer künftigen Führungskraft?', 'What do you need from your future manager?'],
    [
      'Wann könnten Sie anfangen und wie stellen Sie sich die Übergabe vor?',
      'When could you start and how would you manage the handover?'
    ],
    ['Warum sollten wir uns für Sie entscheiden?', 'Why should we choose you?'],
    [
      'Was möchten Sie vor dem nächsten Schritt noch klären?',
      'What would you like to clarify before moving forward?'
    ],
    [
      'Wie sieht für Sie ein erfolgreiches erstes Jahr in dieser Rolle aus?',
      'What would a successful first year look like to you?'
    ]
  ]
}
export const catalogue = Object.entries(pool).flatMap(([topic, questions]) =>
  questions.map(([de, en], i) => ({ id: topic + '-' + i, topic, de, en }))
)
export const titleOf = (p) => [p.role, p.company].filter(Boolean).join(' · ') || 'Ohne Profil'
export const pick = (lang, de, en) => (lang === 'en' ? en : de)
export function wording(q, p, lang) {
  return (q[lang] ?? q.text).replaceAll('{role}', () =>
    p.role
      ? pick(lang, 'die Position „' + p.role + '“', 'the ' + p.role + ' position')
      : pick(lang, 'die Stelle', 'this role')
  )
}
export const languages = { de: 'Deutsch', en: 'Englisch' }
export const topicLabel = (key, lang = 'de') => tracks[key]?.[lang === 'en' ? 1 : 0] || ''
