/** Tekster til hjelpeskjermen. Holdt adskilt fra visningen så de er lette å rette på. */

export interface Problem {
  id: string;
  title: string;
  /** Det mest sannsynlige først. */
  causes: string[];
  fixes: string[];
}

export const BULK_SIGNS = [
  'Deigen har økt 50–75 % i volum (bruk en beholder med rette sider og merk starten med tape).',
  'Overflaten er hvelvet og glatt, ikke flat eller sunket inn.',
  'Du ser bobler langs sidene og noen på toppen.',
  'Deigen dirrer som gelé når du rister beholderen.',
  'Den slipper kantene og føles luftig og lett, ikke tung og klissete.',
];

export const BULK_NOTES = [
  'Tiden er bare en pekepinn – det er deigen som bestemmer. Varm deig går fort, kald deig går sakte.',
  'Skal deigen i kjøleskapet etterpå? Stopp nærmere 50 %. Den fortsetter litt der inne.',
  'Mye fullkorn og rug hever mindre i volum. Se mer etter bobler og lukt enn høyde.',
];

export const POKE = [
  { id: 'under', title: 'Spretter tilbake med en gang', verdict: 'Trenger mer tid', text: 'Gi den 15–30 min til og test igjen.', tone: 'warn' as const },
  { id: 'klar', title: 'Kommer sakte tilbake, en liten grop blir igjen', verdict: 'Klar for ovnen', text: 'Stek nå.', tone: 'ok' as const },
  { id: 'over', title: 'Gropen blir stående, deigen kan synke', verdict: 'Overhevet', text: 'Stek med en gang. Den blir flatere, men god. Neste gang: kortere heving.', tone: 'danger' as const },
];

export const POKE_HOW =
  'Mel en finger og trykk ca. 1 cm ned i deigen. Testen gjelder etterhevingen. Rett fra kjøleskapet er deigen stivere og spretter seinere tilbake, så der er den mindre pålitelig.';

export const PROBLEMS: Problem[] = [
  {
    id: 'flatt',
    title: 'Flatt brød som flyter utover',
    causes: [
      'Overhevet: bulken eller etterhevingen gikk for lenge.',
      'For svak overflatespenning da brødet ble formet.',
      'For høy hydrering for melet du bruker.',
      'Surdeigen var ikke på topp da du lagde deigen.',
    ],
    fixes: [
      'Stopp bulken tidligere (ca. 50 %) og bruk poke test.',
      'Form strammere og la deigen hvile 20 min før endelig forming.',
      'Senk vannet med 5 prosentpoeng.',
      'Bruk surdeigen når den er på topp – se Surdeig-fanen.',
    ],
  },
  {
    id: 'gummi',
    title: 'Gummiaktig eller klissete krumme',
    causes: ['Skåret for tidlig – brødet steker ferdig mens det avkjøles.', 'Understekt.', 'Underhevet deig.'],
    fixes: [
      'Vent minst 1 time (helst 2) før du skjærer. Rugbrød: et døgn.',
      'Stek til skorpen er mørk og kjernetemperaturen er 96–98 °C.',
      'La bulken gå litt lenger.',
    ],
  },
  {
    id: 'surt',
    title: 'For surt',
    causes: ['Lang kald heving.', 'Surdeigen var forbi toppen (sulten).', 'Mye fullkorn og rug.', 'Lite levain og lang, kjølig heving.'],
    fixes: [
      'Kortere tid i kjøleskapet, eller stek samme dag.',
      'Mat oftere eller med mer mel (1:5:5), og bruk surdeigen på toppen.',
      'Bytt litt fullkorn med siktet hvetemel.',
      'Hev varmere (24–26 °C). Det gir mildere, mer melkesyre.',
    ],
  },
  {
    id: 'hull',
    title: 'Store hull bare øverst, tett nederst',
    causes: ['Underhevet – den vanligste årsaken.', 'Formet for løst, med luftlommer under overflaten.', 'For lite damp eller for lav temperatur i starten.'],
    fixes: [
      'La bulken gå lenger, til deigen er hvelvet og boblete.',
      'Avgass forsiktig og form stramt.',
      'Forvarm gryta godt (45–60 min) og stek med lokk de første 20 min.',
    ],
  },
  {
    id: 'tett',
    title: 'Tett krumme med få hull',
    causes: ['Underhevet deig.', 'Kald deig (under 24 °C).', 'Svak surdeig.', 'Lav hydrering.'],
    fixes: [
      'Bruk DDT-kalkulatoren for riktig vanntemperatur.',
      'Sett deigen et lunt sted, f.eks. i ovnen med bare lyset på.',
      'Mat surdeigen to ganger før baking.',
    ],
  },
  {
    id: 'blek',
    title: 'Blek skorpe',
    causes: ['Overhevet – gjæren har spist opp sukkeret.', 'For kort tid uten lokk.', 'For lav ovnstemperatur.'],
    fixes: ['Kortere heving.', 'Stek 5–10 min lenger uten lokk.', 'Sjekk ovnen med et termometer.'],
  },
  {
    id: 'starter',
    title: 'Surdeigen hever ikke',
    causes: ['For kaldt.', 'Nylig tatt ut av kjøleskapet.', 'Mel med lite næring.', 'Klor i vannet.'],
    fixes: [
      'Hold den på 24–27 °C.',
      'Mat 2–3 ganger på benken før du baker.',
      'Bland inn 10–20 % fullkorn eller rug.',
      'La vannet stå åpent en time først.',
    ],
  },
];

export const GLOSSARY: { term: string; text: string }[] = [
  { term: 'Surdeig (starter)', text: 'Mel og vann med ville gjærsopper og melkesyrebakterier. Den du mater og holder levende.' },
  { term: 'Levain', text: 'En porsjon av surdeigen som mates spesielt til en bake, så resten kan stå urørt.' },
  { term: 'Mating', text: 'Surdeig blandes med nytt mel og vann. 1:2:2 betyr 1 del surdeig, 2 deler mel og 2 deler vann.' },
  { term: 'Topp', text: 'Når surdeigen har hevet mest og så vidt begynner å synke. Da er den sterkest.' },
  { term: 'Rester (discard)', text: 'Surdeigen du tar bort før mating. Fin i knekkebrød, pannekaker og vafler.' },
  { term: 'Autolyse', text: 'Mel og vann står 30–60 min før levain og salt tilsettes. Glutenet utvikler seg av seg selv, og deigen blir lettere å jobbe med.' },
  { term: 'Bulkheving', text: 'Første heving av hele deigen samlet, fra levainen er blandet inn til forming. Her skjer det meste av smak og struktur.' },
  { term: 'Strekk og brett', text: 'Løft en side av deigen, strekk den og brett den over. Gå rundt 4 ganger. Bygger styrke uten elting.' },
  { term: 'Forforming og benkehvile', text: 'Deigen formes løst til en ball og hviler 20–30 min før endelig forming.' },
  { term: 'Kald heving (retard)', text: 'Det formede brødet står i kjøleskapet 8–48 timer. Gir mer smak, lettere skjæring og fleksibel steketid.' },
  { term: 'Etterheving', text: 'Siste heving etter forming, i romtemperatur eller i kjøleskapet.' },
  { term: 'Poke test', text: 'Trykk en melet finger i deigen og se hvor fort den kommer tilbake. Viser om etterhevingen er ferdig.' },
  { term: 'Bakerprosent', text: 'Alle ingredienser regnet i prosent av melet, der melet er 100 %. 700 g vann til 1000 g mel er 70 %.' },
  { term: 'Hydrering', text: 'Vann i prosent av mel. Reell hydrering tar med mel og vann fra levainen. Den er derfor litt høyere enn oppskriften viser.' },
  { term: 'DDT', text: 'Ønsket deigtemperatur, vanligvis 24–26 °C. Appen regner ut hvor varmt vannet må være for å treffe den.' },
  { term: 'Ovnsspring', text: 'Den raske hevingen de første 10–15 minuttene i ovnen.' },
  { term: 'Øre', text: 'Den hevede kanten langs snittet på et godt stekt brød.' },
];
