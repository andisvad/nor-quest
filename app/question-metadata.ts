export type Difficulty = 1 | 2 | 3;

type DomainMetadata = {
  sheet: string;
  skills: readonly string[];
  difficulties: readonly Difficulty[];
};

export const questionMetadata = {
  reading: {
    sheet: "/explanations-reading-v1.jpg",
    skills: ["Inferență", "Evoluția personajului", "Ideea principală", "Dovezi din text", "Sens figurat", "Informație explicită", "Inferență", "Scopul autorului", "Fapt și opinie", "Referință în text", "Rezumat", "Evaluarea surselor", "Cauză și efect", "Contrast", "Vocabular în context"],
    difficulties: [2, 2, 2, 2, 3, 1, 1, 2, 1, 1, 2, 3, 1, 2, 2],
  },
  finance: {
    sheet: "/explanations-finance-v1.jpg",
    skills: ["Nevoi și dorințe", "Buget", "Economisire", "Cost de oportunitate", "Siguranța banilor", "Rest și plăți", "Preț unitar", "Împărțirea bugetului", "Plan de economisire", "Venit", "Împrumut", "Publicitate", "Abonamente", "Protejarea PIN-ului", "Donații responsabile"],
    difficulties: [1, 2, 1, 3, 1, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2],
  },
  practical: {
    sheet: "/explanations-practical-v1.jpg",
    skills: ["Siguranță la gaz", "Siguranță electrică", "Intervenție la scurgeri", "Folosirea uneltelor", "Orientare în urgență", "Evacuare la incendiu", "Apel la 112", "Igiena alimentelor", "Alegerea uneltei", "Apă și electricitate", "Ajutor în spații publice", "Îngrijirea hainelor", "Siguranța bateriilor", "Măsurare în bucătărie", "Date pentru urgență"],
    difficulties: [2, 2, 2, 2, 1, 2, 1, 1, 1, 2, 1, 2, 2, 1, 1],
  },
  social: {
    sheet: "/explanations-social-v1.jpg",
    skills: ["Salut și prezență", "Dezacord respectuos", "Scuze și reparare", "Consimțământ", "Conduită în public", "Inițierea conversației", "Ascultare activă", "Gestionarea întreruperii", "Refuz politicos", "Reacție la bullying", "Incluziune în echipă", "Bune maniere ca musafir", "Recunoștință", "Spațiu comun", "Repararea conflictului"],
    difficulties: [1, 2, 2, 2, 1, 1, 2, 1, 1, 2, 2, 1, 1, 1, 2],
  },
  cycling: {
    sheet: "/explanations-cycling-v1.jpg",
    skills: ["Regula de vârstă", "Traversare corectă", "Verificarea bicicletei", "Deplasare în grup", "Presiunea grupului", "Zone permise", "Casca", "Vizibilitate", "Anticiparea portierelor", "Frânare pe ud", "Planificarea traseului", "Comunicare în grup", "Reacție la accident", "Trecere de pietoni", "Trecere feroviară"],
    difficulties: [1, 1, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 1, 2],
  },
  math: {
    sheet: "/explanations-math-v1.jpg",
    skills: ["Proporționalitate", "Compararea fracțiilor", "Calcul cu timpul", "Arie", "Adunare", "Adunare cu trecere", "Împărțire", "Fracții echivalente", "Perimetru", "Conversia unităților", "Estimare", "Șiruri numerice", "Bani și zecimale", "Problemă în doi pași", "Interpretarea datelor"],
    difficulties: [3, 2, 3, 2, 1, 2, 1, 2, 1, 1, 1, 2, 2, 2, 1],
  },
  logic: {
    sheet: "/explanations-logic-v1.jpg",
    skills: ["Regula unui șir", "Deducție", "Eliminare logică", "Strategie de cântărire", "Ordinea operațiilor", "Șiruri", "Clasificare logică", "Clasificare", "Analogie", "Implicație", "Decodare", "Condiții multiple", "Echivalență", "Ordine", "Adevăr exclusiv"],
    difficulties: [2, 2, 3, 3, 2, 1, 1, 1, 1, 3, 1, 1, 2, 1, 2],
  },
  science: {
    sheet: "/science-explanations-cartoon-v1.png",
    skills: ["Test controlat", "Stările materiei", "Lumină și umbre", "Lanț trofic", "Concluzii din date", "Schimbări reversibile", "Forțe și frecare", "Reflexia luminii", "Fotosinteză", "Variabile experimentale", "Corpul uman", "Rotația Pământului", "Proprietățile materialelor", "Circuit electric", "Interpretarea măsurătorilor"],
    difficulties: [2, 2, 2, 2, 3, 1, 1, 2, 2, 2, 1, 1, 1, 2, 1],
  },
  world: {
    sheet: "/explanations-world-v1.jpg",
    skills: ["Cronologie istorică", "Separarea puterilor", "Decizie civică", "Constituție", "Surse istorice", "Ordine cronologică", "Sursă primară", "Administrație locală", "Rolul Parlamentului", "Alegeri", "Drepturile minorităților", "Civilizații antice", "Revoluția Industrială", "Drepturi și responsabilități", "Servicii publice"],
    difficulties: [2, 3, 2, 2, 2, 1, 1, 1, 1, 1, 2, 1, 2, 2, 1],
  },
  geography: {
    sheet: "/explanations-geography-v1.jpg",
    skills: ["Localizare pe glob", "Fusuri orare", "Orientare", "Plan de călătorie", "Respect intercultural", "Oceane", "Ecuator și emisfere", "Puncte cardinale", "Legenda hărții", "Scara hărții", "Vreme și climă", "Geografia Europei", "Itinerar", "Comportament intercultural", "Siguranță în călătorie"],
    difficulties: [2, 3, 1, 2, 2, 1, 1, 1, 1, 2, 2, 1, 2, 1, 1],
  },
  english: {
    sheet: "/explanations-english-v1.jpg",
    skills: ["Past simple", "Cauză și rezultat", "Present simple: has", "Prepoziții", "Expresii uzuale", "Present simple", "Antonime", "There is/are", "Cerere politicoasă", "Înțelegerea textului", "Verbe neregulate", "Prepoziții de timp", "Vocabular: caracter", "Răspuns la ofertă", "Adverbe de frecvență"],
    difficulties: [1, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  },
  digital: {
    sheet: "/explanations-digital-v1.jpg",
    skills: ["Verificarea AI", "Phishing", "Date personale", "Prompting", "Verificarea imaginilor", "Parole", "Mesaje suspecte", "Verificarea linkurilor", "Drepturi de autor", "Erori AI", "Prompting clar", "Confidențialitate", "Backup", "Cyberbullying", "Echilibru digital"],
    difficulties: [2, 1, 1, 2, 3, 1, 1, 2, 2, 2, 2, 1, 1, 2, 1],
  },
  creative: {
    sheet: "/explanations-creative-v1.jpg",
    skills: ["Gândire divergentă", "Dezvoltarea ideii", "Prototipare", "Test pilot", "Criterii de evaluare", "Fluența ideilor", "Creativitate cu limite", "Prototip rapid", "Combinarea ideilor", "Selecția ideilor", "Schimbarea perspectivei", "Design centrat pe om", "Învățare din eșec", "Adaptarea la public", "Testare cu utilizatori"],
    difficulties: [2, 2, 2, 2, 3, 1, 2, 1, 2, 2, 2, 3, 1, 2, 2],
  },
} as const satisfies Record<string, DomainMetadata>;
