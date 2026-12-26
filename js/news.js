/* =========================================================
   News & breaking news
   Edit this file to post announcements. Every text is given
   once per language (en / id / de); if a language is missing,
   the English text is shown.
   ========================================================= */

window.NEWS = {

  /* Breaking news: shown as a pop-up when the page opens, and pinned
     at the top of the News section. Use it for short-notice changes,
     e.g. a different service time this Sunday.
     - Set "active" to true to show it, false to hide it.
     - Give every new notice a new "id": visitors who closed the
       previous notice will then see the new one. */
  breaking: {
    active: false,
    id: "example-notice",
    title: {
      en: "Change of service time",
      id: "Perubahan jam ibadah",
      de: "Geänderte Gottesdienstzeit"
    },
    text: {
      en: "This Sunday the service starts at 11:00 instead of 10:30.",
      id: "Minggu ini ibadah dimulai pukul 11:00, bukan 10:30.",
      de: "An diesem Sonntag beginnt der Gottesdienst um 11:00 statt um 10:30 Uhr."
    }
  },

  /* Announcements, newest first.
     A simple announcement needs only:  { title: {...}, text: {...} }
     (optional: date: "YYYY-MM-DD", shown above the title).
     Any announcement can have until: "YYYY-MM-DD": it is shown through that day
     and disappears by itself the day after (no need to edit the file again).
     A featured announcement (see the example below) can also have:
       label     small heading above the title
       title     (optional here) heading of the card
       subtitle  line under the title (e.g. a Bible text)
       facts     list of { icon, title, note }; icon is calendar, place, person or language
       rows      several blocks (e.g. one per city), each with title, subtitle and facts
       link      { href, label }: button at the bottom (opens in a new tab)
       image     either { src, alt }: a brochure, shown as a thumbnail with a button; opens as a pop-up
                 or { slides: [{ src, alt }, ...] }: a wide banner across the top of the card (no pop-up;
                 it links to "link"). Several slides change by themselves and numbered buttons below
                 let visitors pick one; all slides need the same size.
     Put image files in images/ and use src "/images/<name>.jpg".
     While this list is empty (and no breaking news is active), the whole
     News section and its menu link are hidden. Separate several blocks with commas. */
  items: [
    {
      until: "2027-08-09",
      label: { en: "EREC 2027", id: "EREC 2027", de: "EREC 2027" },
      image: {
        slides: [
          { src: "/images/erec-stockholm-2027.jpg", alt: { en: "EREC 2027 Stockholm: Love of God", id: "EREC 2027 Stockholm: Love of God", de: "EREC 2027 Stockholm: Love of God" } },
          { src: "/images/erec-wiesbaden-2027.jpg", alt: { en: "EREC 2027 Wiesbaden: Holiness of God", id: "EREC 2027 Wiesbaden: Holiness of God", de: "EREC 2027 Wiesbaden: Holiness of God" } }
        ]
      },
      rows: [
        {
          title: { en: "Stockholm", id: "Stockholm", de: "Stockholm" },
          subtitle: { en: "Love of God", id: "Love of God", de: "Love of God" },
          facts: [
            {
              icon: "calendar",
              title: { en: "6–9 May 2027", id: "6–9 Mei 2027", de: "6.–9. Mai 2027" }
            },
            {
              icon: "place",
              title: { en: "STF Lillsved, Värmdö", id: "STF Lillsved, Värmdö", de: "STF Lillsved, Värmdö" },
              note: { en: "Lillsvedsvägen 100, 13990 Värmdö, Sweden", id: "Lillsvedsvägen 100, 13990 Värmdö, Swedia", de: "Lillsvedsvägen 100, 13990 Värmdö, Schweden" }
            }
          ]
        },
        {
          title: { en: "Wiesbaden", id: "Wiesbaden", de: "Wiesbaden" },
          subtitle: { en: "Holiness of God", id: "Holiness of God", de: "Holiness of God" },
          facts: [
            {
              icon: "calendar",
              title: { en: "6–9 August 2027", id: "6–9 Agustus 2027", de: "6.–9. August 2027" }
            },
            {
              icon: "place",
              title: { en: "Jugendherberge Wiesbaden", id: "Jugendherberge Wiesbaden", de: "Jugendherberge Wiesbaden" },
              note: { en: "Blücherstraße 66, 65195 Wiesbaden, Germany", id: "Blücherstraße 66, 65195 Wiesbaden, Jerman", de: "Blücherstraße 66, 65195 Wiesbaden" }
            }
          ]
        }
      ],
      link: {
        href: "https://erec.irec-europe.org/",
        label: { en: "More information & registration", id: "Informasi & pendaftaran", de: "Informationen & Anmeldung" }
      }
    }
  ]
};
