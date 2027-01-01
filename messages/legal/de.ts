import type { LegalTexts } from "./en";

export const de: LegalTexts = {
  updated: "Zuletzt aktualisiert: {date}",
  owner: {
    named: "**{name}** betreibt {app} und ist für deine Daten verantwortlich. Du erreichst die Person über die [Kontaktseite](/contact).",
    unnamed: "Die Personen, die {app} betreiben, sind für deine Daten verantwortlich. Du erreichst sie über die [Kontaktseite](/contact).",
  },
  privacy: {
    title: "Datenschutz",
    intro: "Was {app} über dich weiß, wofür es das nutzt und wie du es löschst.",
    sections: [
      { title: "Wer verantwortlich ist", body: "{owner}" },
      {
        title: "Was wir speichern",
        body: `- **Dein Konto:** Benutzername, E-Mail-Adresse, Datum der Registrierung und dein Passwort in verschlüsselter Form. Niemand kann es lesen, auch wir nicht. Wenn du dich mit GitHub oder GitLab anmeldest, auch deine Kennung dort und die Adresse deines Profilbilds.
- **Was du teilen möchtest:** Profil, X-Konto, Links, Spiele, Bilder, Ideen, Stimmen, Bewertungen und Nachrichten.
- **Was du angemeldet spielst:** welche Spiele du geöffnet hast, den ersten und letzten Tag und an wie vielen verschiedenen Tagen. Das dient der Rangliste der Spiele, zu denen am meisten zurückgekehrt wird. Sie zeigt nur Summen.
- **Deine IP-Adresse:** etwa einen Tag lang, um Passwort-Raten, Spam und künstlich erhöhte Spielzahlen zu verhindern.

Du kannst dich ohne Konto umsehen. Dann zählen wir nur die Partie, nicht wer du bist.`,
      },
      {
        title: "Was alle sehen",
        body: "Deinen Benutzernamen, dein Profil und alles, was du veröffentlichst. Deine E-Mail-Adresse sehen nur du und die Personen, die die Seite verwalten. Deine Stimmen erscheinen nur in den Summen.",
      },
      {
        title: "Was wir nicht tun",
        body: "Wir verkaufen deine Daten nicht, zeigen keine Werbung, nutzen keine Analysedienste und treffen keine automatischen Entscheidungen über dich.",
      },
      {
        title: "Warum wir das dürfen",
        body: `- **Um dir den gewünschten Dienst zu bieten:** dein Konto und was du veröffentlichst.
- **Aus berechtigtem Interesse an einer sicheren und nützlichen Seite:** IP-Adressen, Meldungen und Spielzahlen. Du kannst dem widersprechen, indem du uns schreibst.`,
      },
      {
        title: "Wer noch beteiligt ist",
        body: `- **Cloudflare** liefert die Seite aus und schützt sie. Deshalb läuft der gesamte Datenverkehr darüber, auch deine IP-Adresse. Es ist ein US-Unternehmen und kann Daten gemäß seiner Vereinbarung zur Datenverarbeitung außerhalb des Europäischen Wirtschaftsraums verarbeiten.
- **Der Hosting-Anbieter des Servers**, auf dem Datenbank und Bilder liegen.
- **GitHub und GitLab**, nur wenn du dich damit anmeldest. Wir fragen dort auch öffentliche Angaben zu den hier verlinkten Repositories ab, ohne etwas über dich zu senden.
- **Roblox und Steam**, bei Spielen von hier, die es auch dort gibt. Unser Server fragt deren öffentliche Zahlen ab, ohne etwas über dich zu senden.
- **Andere Websites:** Manche Beschreibungen und Profilbilder laden Bilder von anderen Servern, die deine IP-Adresse sehen. Spiele öffnen sich auf den Seiten der Leute, die sie gemacht haben, mit deren eigenen Regeln.

Wir geben Daten auch weiter, wenn das Gesetz uns dazu verpflichtet.`,
      },
      {
        title: "Cookies",
        body: `Nur die, die die Seite zum Funktionieren braucht. Deshalb gibt es kein Banner:

- \`sl_session\`: hält dich 30 Tage angemeldet.
- \`sl_lang\` und \`sl_theme\`: merken sich ein Jahr lang deine Sprache und den hellen oder dunklen Modus.
- Bei der Anmeldung mit GitHub oder GitLab ein temporäres, das 10 Minuten gilt.

Cloudflare kann eigene Sicherheits-Cookies setzen.`,
      },
      {
        title: "Wie lange wir es behalten",
        body: `Bis du es löschst. In [deinen Kontoeinstellungen](/settings) kannst du das ganze Konto löschen, samt Profil, Spielen, Bildern, Ideen, Stimmen, Bewertungen und Nachrichten. Nachrichten mit Antworten bleiben stehen, aber leer und ohne Namen.

Gelöschte Daten können noch etwa zwei Wochen in unseren Sicherungen liegen.`,
      },
      {
        title: "Deine Rechte",
        body: `Du kannst eine Kopie deiner Daten verlangen, sie berichtigen, löschen, mitnehmen oder ihre Nutzung einschränken oder ihr widersprechen. Vieles davon geht direkt in deinem Konto. Für alles andere nutze die [Kontaktseite](/contact). Wir antworten innerhalb eines Monats.

Wenn du meinst, dass wir mit deinen Daten falsch umgegangen sind, kannst du dich bei der Datenschutzbehörde deines Landes beschweren. In Spanien ist das die [AEPD](https://www.aepd.es).`,
      },
      { title: "Mindestalter", body: "Um ein Konto zu erstellen, musst du mindestens 16 Jahre alt sein." },
      { title: "Änderungen", body: "Wenn wir etwas Wichtiges ändern, kündigen wir es auf der Seite an, bevor es gilt." },
    ],
  },
  rules: {
    title: "Regeln",
    intro: "Kurz gesagt: Lade hoch, was dir gehört, sag die Wahrheit darüber und geh gut mit anderen um.",
    sections: [
      {
        title: "Was du hochladen kannst",
        body: `Spiele, die mit Hilfe von KI entstanden sind, fertig oder nicht, und Ideen dafür. Sie müssen nicht Open Source sein.

Sie müssen dir gehören, oder du brauchst die Erlaubnis der Person, die sie gemacht hat. Das gilt auch für Code, Grafik, Musik und Marken, die du verwendest.`,
      },
      {
        title: "Was nicht erlaubt ist",
        body: `- Alles Illegale und jegliche sexuelle Inhalte mit Minderjährigen.
- Explizite sexuelle Inhalte.
- Hass, Drohungen, Belästigung oder private Daten anderer Personen.
- Schadsoftware, Betrug oder Links, die woanders hinführen als angegeben.
- Sich als jemand anderes auszugeben oder fremde Arbeit als eigene darzustellen.
- Spam oder mehrere Konten, um Stimmen oder Spielzahlen zu erhöhen.`,
      },
      {
        title: "Spiele mit Krypto",
        body: `Wenn dein Spiel Token, NFTs oder eine Wallet nutzt, gib es beim Hochladen an und beantworte die Fragen ehrlich. Es zu verschweigen ist ein Grund, das Spiel zu entfernen.

Die Risikostufe ergibt sich aus den Angaben der Person, die es hochlädt. {app} prüft sie nicht, und sie ist keine Finanzberatung. Setze nie Geld ein, dessen Verlust du dir nicht leisten kannst.`,
      },
      {
        title: "Deine Arbeit bleibt deine",
        body: "Mit dem Veröffentlichen gehört uns dein Spiel nicht. Du erlaubst uns nur, das Hochgeladene, etwa Texte und Bilder, auf {app} zu zeigen, solange es veröffentlicht ist. Die Lizenz, die du wählst, bestimmt, was andere damit tun dürfen.",
      },
      {
        title: "Spiele anderer Leute",
        body: "Sie gehören denen, die sie gemacht haben, und öffnen sich auf deren Seiten. Wir prüfen ihren Code nicht und stehen nicht dafür ein, was dort passiert. Sei so vorsichtig wie bei jedem anderen Link.",
      },
      {
        title: "Meldungen und Entfernung",
        body: `Wenn du etwas siehst, das gegen diese Regeln verstößt, nutze die Schaltfläche **Melden** daneben. Wenn jemand deine Arbeit ohne Erlaubnis hochgeladen hat, schreib uns über die [Kontaktseite](/contact) mit einem Link dorthin und einem zu deinem Original.

Meldungen liest ein Mensch. Wir können Inhalte ausblenden oder entfernen und Konten schließen, die gegen die Regeln verstoßen. Wenn dich das trifft und du nicht einverstanden bist, schreib uns: Wir nennen dir den Grund und prüfen es noch einmal.`,
      },
      {
        title: "Dein Konto",
        body: "Du musst mindestens 16 Jahre alt sein. Pass auf dein Passwort auf und gib es nicht weiter. Du kannst dein Konto jederzeit in den [Einstellungen](/settings) löschen.",
      },
      {
        title: "Der Dienst",
        body: `{app} ist kostenlos. Wir tun unser Bestes, können aber nicht versprechen, dass immer alles funktioniert oder nie etwas verloren geht. Behalte deshalb eine eigene Kopie von allem, was du hochlädst. Nichts hiervon nimmt dir die Rechte, die dir das Gesetz gibt.

Wenn wir diese Regeln wesentlich ändern, kündigen wir es auf der Seite an, bevor sie gelten.`,
      },
    ],
  },
  contact: {
    title: "Kontakt",
    intro: "Für Fragen zur Seite, zu deinen Daten oder zu etwas, das hier nicht stehen sollte.",
    email: "E-Mail",
    x: "Auf X",
    none: "Die Personen, die die Seite verwalten, haben noch keinen Kontaktweg angegeben.",
    reportTitle: "Um ein Spiel oder eine Nachricht zu melden",
    report: "Am schnellsten geht es mit der Schaltfläche Melden daneben.",
    passwordTitle: "Wenn du dein Passwort vergessen hast",
    password: "Nenne uns deinen Benutzernamen. Wir schicken einen Link für ein neues an die E-Mail-Adresse, mit der du dich registriert hast.",
  },
};
