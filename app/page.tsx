"use client";

import { useEffect, useMemo, useState } from "react";
import { extraQuestions } from "./question-bank-extra";
import { scienceExplanations } from "./science-explanations";
import { questionMetadata, type Difficulty } from "./question-metadata";
import { dailyFacts, getDailyFactIndex, localDateKey } from "./daily-facts";
import { logicClarity, type QuestionClarification } from "./logic-clarity";

type View = "home" | "missions" | "progress" | "parent";
type DomainId = "reading" | "math" | "logic" | "science" | "world" | "geography" | "english" | "digital" | "finance" | "practical" | "social" | "cycling" | "creative";
type Choice = { label: string; correct: boolean };
type Question = { id?: string; prompt: string; choices: Choice[]; feedback: string; explanation?: string; visual?: readonly string[]; visualCaption?: string; visualIndex?: number; visualSheet?: string; skill?: string; difficulty?: Difficulty } & Partial<QuestionClarification>;
type Domain = {
  id: DomainId;
  name: string;
  role: string;
  icon: string;
  color: string;
  soft: string;
  group: "Fundații academice" | "Gândire & creație" | "Lume & cetățenie" | "Viață & autonomie";
  tagline: string;
  questions: Question[];
};
type Attempt = { id?: string; domain: DomainId; score: number; date: string; setIndex?: number };
type ProgressState = { xp: number; completed: DomainId[]; attempts: Attempt[]; baselineDate?: string; completedChallenges?: string[]; earnedRewards?: string[] };
type MissionDraft = { attemptId?: string; startedAt?: string; setIndex: number; questionIndex: number; missionAnswers: boolean[]; selected: number | null; answered: boolean; updatedAt: string };
type MissionDrafts = Partial<Record<DomainId, MissionDraft>>;
type AnswerRecord = {
  id: string;
  attemptId: string;
  domain: DomainId;
  setIndex: number;
  missionPosition: number;
  questionId: string;
  skill: string;
  difficulty: Difficulty;
  prompt: string;
  selectedAnswer: string;
  selectedChoiceIndex: number;
  correctAnswer: string;
  correctChoiceIndex: number;
  correct: boolean;
  attemptStartedAt: string;
  answeredAt: string;
};
type ChallengePhase = "brief" | "experiment" | "result" | "complete";
type WeeklyChallengeState = { phase: ChallengePhase; materials: string[]; hypothesis: string; timerEnd?: number; observation: string; reflection: string };

const WEEKLY_CHALLENGE_ID = "ice-shelter-01";
const MISSION_DRAFTS_KEY = "nor-quest-mission-drafts-v1";
const challengeMaterials = ["📦 Carton", "✨ Folie de aluminiu", "🧣 Material textil", "📄 Hârtie", "🧻 Vată", "🧴 Recipient de plastic"];
const initialChallenge: WeeklyChallengeState = { phase: "brief", materials: [], hypothesis: "", observation: "", reflection: "" };

type AcademyRank = { xp: number; name: string; icon: string; reward: string; colors: readonly [string, string] };
const academyRanks: readonly AcademyRank[] = [
  { xp: 0, name: "Boboc Curios", icon: "🌱", reward: "Norul Începutului", colors: ["#56c7a1", "#248868"] },
  { xp: 500, name: "Explorator de Idei", icon: "🧭", reward: "Busola Norilor", colors: ["#62bde9", "#3473c7"] },
  { xp: 1000, name: "Detectiv al Cunoașterii", icon: "🔎", reward: "Lupa de Argint", colors: ["#8d83f5", "#5542bf"] },
  { xp: 1500, name: "Strateg în Formare", icon: "♟️", reward: "Tabla Strategului", colors: ["#f19a60", "#c55354"] },
  { xp: 2000, name: "Cercetător Junior", icon: "🧪", reward: "Atomul Curios", colors: ["#45c8c6", "#237aa0"] },
  { xp: 2500, name: "Inventator de Soluții", icon: "💡", reward: "Scânteia Nor", colors: ["#ffd560", "#e58b29"] },
  { xp: 3000, name: "Savant al Academiei", icon: "🧠", reward: "Mintea Galactică", colors: ["#dc78d5", "#833caa"] },
  { xp: 3500, name: "Maestru al Misiunilor", icon: "🎯", reward: "Ținta de Aur", colors: ["#ff767f", "#bd3558"] },
  { xp: 4000, name: "Gardian al Cunoașterii", icon: "🛡️", reward: "Scutul Cunoașterii", colors: ["#527be5", "#293d9e"] },
  { xp: 4500, name: "Legendă a Academiei", icon: "⭐", reward: "Steaua Nor Quest", colors: ["#f9bf3f", "#c46f20"] },
  { xp: 5000, name: "Rectorul Curiozității", icon: "🎓", reward: "Coroana Academiei", colors: ["#957cf5", "#4932a8"] },
];

const baseDomains: Domain[] = [
  {
    id: "reading", name: "Lectură", role: "Detectiv de sens", icon: "📚", color: "#7057ef", soft: "#eeeaff",
    group: "Fundații academice",
    tagline: "Găsește indicii, idei și perspective.",
    questions: [
      {
        prompt: "Mara nu notează măsurarea fiindcă recipientul fusese răsturnat. Ce arată alegerea ei?",
        choices: [
          { label: "Că datele trebuie să fie corecte și explicabile", correct: true },
          { label: "Că nu îi place să lucreze cu numere", correct: false },
          { label: "Că orice măsurare este inutilă", correct: false },
        ],
        feedback: "O concluzie bună pornește de la date în care putem avea încredere.",
      },
      {
        prompt: "«Tudor a râs de harta sunetelor. După ce a văzut-o, a propus să adauge o legendă.» Ce putem deduce?",
        choices: [
          { label: "Tudor și-a schimbat părerea și a ajutat ideea", correct: true },
          { label: "Tudor nu a înțeles niciodată proiectul", correct: false },
          { label: "Legenda a fost ideea profesorului", correct: false },
        ],
        feedback: "Acțiunea lui de la final este indiciul că și-a revizuit prima reacție.",
      },
      {
        prompt: "Un text explică dansul albinelor, apoi arată cum cercetătorii îl testează. Care este ideea principală?",
        choices: [
          { label: "Albinele comunică despre hrană, iar explicația poate fi verificată", correct: true },
          { label: "Toate albinele dansează exact la fel", correct: false },
          { label: "Cercetătorii produc miere în laborator", correct: false },
        ],
        feedback: "Ideea principală acoperă întregul text, nu doar un detaliu interesant.",
      },
      {
        prompt: "Care propoziție este cea mai bună dovadă că arborii tineri au nevoie de îngrijire după plantare?",
        choices: [
          { label: "«Arborii tineri necesită apă și protecție în primii ani.»", correct: true },
          { label: "«Copacii pot avea coroane mari.»", correct: false },
          { label: "«În oraș există multe străzi.»", correct: false },
        ],
        feedback: "Dovada bună susține direct afirmația, fără să ne oblige să ghicim.",
      },
      {
        prompt: "În propoziția «Harta a transformat o impresie într-o întrebare», ce înseamnă cel mai probabil expresia?",
        choices: [
          { label: "O observație vagă a devenit ceva ce putea fi cercetat", correct: true },
          { label: "Harta s-a transformat fizic într-un semn de întrebare", correct: false },
          { label: "Elevii au uitat ce observaseră", correct: false },
        ],
        feedback: "Expresia descrie trecerea de la o senzație la o investigație clară.",
      },
    ],
  },
  {
    id: "finance", name: "Educație financiară", role: "Administrator de resurse", icon: "💰", color: "#2f9b60", soft: "#e5f8ed",
    group: "Viață & autonomie",
    tagline: "Planifică, economisește și ia decizii bune despre bani.",
    questions: [
      {
        prompt: "Care dintre următoarele este mai degrabă o nevoie decât o dorință?",
        choices: [
          { label: "Mâncare pentru o masă sănătoasă", correct: true },
          { label: "Un al treilea skin într-un joc", correct: false },
          { label: "O jucărie cumpărată doar fiindcă este la modă", correct: false },
        ],
        feedback: "Nevoile susțin viața și funcționarea de zi cu zi; dorințele pot fi plăcute, dar pot aștepta.",
      },
      {
        prompt: "Primești 50 lei. Pui 10 lei deoparte și cumperi o carte de 32 lei. Câți bani îți rămân pentru alte cheltuieli?",
        choices: [
          { label: "8 lei", correct: true }, { label: "18 lei", correct: false }, { label: "28 lei", correct: false },
        ],
        feedback: "După economisire rămân 40 lei, iar 40 − 32 = 8 lei.",
      },
      {
        prompt: "Vrei să strângi 120 lei și economisești 20 lei pe săptămână. În câte săptămâni ajungi la țintă?",
        choices: [
          { label: "6 săptămâni", correct: true }, { label: "5 săptămâni", correct: false }, { label: "12 săptămâni", correct: false },
        ],
        feedback: "120 ÷ 20 = 6. O țintă devine mai ușoară când o împărțim în pași regulați.",
      },
      {
        prompt: "Dacă alegi să cumperi acum un joc, nu mai ai bani pentru excursie. Ce descrie această situație?",
        choices: [
          { label: "Orice alegere are un cost de oportunitate: renunți la altceva", correct: true },
          { label: "Banii se dublează după cumpărături", correct: false },
          { label: "Prețurile nu contează dacă îți place ceva", correct: false },
        ],
        feedback: "Costul de oportunitate este cea mai bună alternativă la care renunți când alegi ceva.",
      },
      {
        prompt: "Un joc îți cere PIN-ul cardului unui adult ca să primești monede gratuite. Ce faci?",
        choices: [
          { label: "Nu introduc și nu trimit datele; închid și anunț adultul", correct: true },
          { label: "Îl trimit unui prieten ca să încerce el", correct: false },
          { label: "Îl introduc dacă oferta expiră repede", correct: false },
        ],
        feedback: "PIN-ul și datele cardului sunt secrete. Presiunea și promisiunea de gratuitate sunt semne de alarmă.",
      },
    ],
  },
  {
    id: "practical", name: "Chestii practice", role: "Meșter & explorator", icon: "🧰", color: "#b66a2c", soft: "#fff0e3",
    group: "Viață & autonomie",
    tagline: "Înțelege lucrurile, folosește unelte și reacționează sigur.",
    questions: [
      {
        prompt: "Simți un miros puternic de gaz în casă. Care este reacția sigură?",
        choices: [
          { label: "Nu aprind nimic și nu acționez întrerupătoare; ies și anunț imediat un adult", correct: true },
          { label: "Aprind lumina ca să caut sursa", correct: false },
          { label: "Aprind un chibrit ca să verific", correct: false },
        ],
        feedback: "O scânteie poate aprinde gazul. Prioritatea este ieșirea în siguranță și chemarea unui adult sau a serviciilor de urgență.",
      },
      {
        prompt: "Un cablu electric este ud și pare deteriorat. Ce faci?",
        choices: [
          { label: "Nu îl ating, țin oamenii la distanță și chem un adult", correct: true },
          { label: "Îl ridic repede cu mâna", correct: false },
          { label: "Îl acopăr cu un prosop ud", correct: false },
        ],
        feedback: "Apa și electricitatea sunt o combinație periculoasă. Un copil nu trebuie să încerce reparația.",
      },
      {
        prompt: "O țeavă de sub chiuvetă începe să piardă apă. Care este primul plan bun?",
        choices: [
          { label: "Închid robinetul dacă este sigur și știu cum, protejez zona și chem un adult", correct: true },
          { label: "Ignor apa până dispare", correct: false },
          { label: "Ating prizele din apropiere ca să văd dacă funcționează", correct: false },
        ],
        feedback: "Oprirea sursei, evitarea electricității și chemarea unui adult limitează paguba fără risc inutil.",
      },
      {
        prompt: "Trebuie să strângi un șurub la un proiect făcut împreună cu un adult. Ce alegi?",
        choices: [
          { label: "Șurubelnița potrivită capului șurubului și lucrez lent, cu piesa stabilă", correct: true },
          { label: "Un cuțit, fiindcă încape aproximativ", correct: false },
          { label: "Cea mai mare unealtă, indiferent de șurub", correct: false },
        ],
        feedback: "Unealta potrivită oferă control, protejează piesa și reduce riscul de accidentare.",
      },
      {
        prompt: "Te-ai separat de familie într-un loc aglomerat. Ce faci?",
        choices: [
          { label: "Rămân într-un loc sigur și vizibil și cer ajutor unui polițist, agent de pază sau angajat", correct: true },
          { label: "Plec singur cât mai departe să îi caut", correct: false },
          { label: "Merg cu primul necunoscut care spune că mă ajută", correct: false },
        ],
        feedback: "Un punct sigur, personalul identificabil și datele de contact memorate ajută familia să te găsească.",
      },
    ],
  },
  {
    id: "social", name: "Social skills", role: "Comunicator atent", icon: "🤝", color: "#db587a", soft: "#ffeaf0",
    group: "Viață & autonomie",
    tagline: "Comunică limpede, respectă limite și repară neînțelegeri.",
    questions: [
      {
        prompt: "Intri într-o încăpere unde sunt câțiva adulți și copii pe care îi cunoști. Care este începutul politicos?",
        choices: [
          { label: "Salut clar și privesc persoanele cărora mă adresez", correct: true },
          { label: "Îi întrerup imediat ca să povestesc ceva", correct: false },
          { label: "Mă prefac că nu există nimeni", correct: false },
        ],
        feedback: "Un salut simplu arată că ai observat și respecți oamenii din jur.",
      },
      {
        prompt: "Un prieten nu este de acord cu tine. Care răspuns păstrează conversația utilă?",
        choices: [
          { label: "«Eu văd altfel pentru că... Tu ce dovadă ai?»", correct: true },
          { label: "«Ești prost dacă nu crezi ca mine.»", correct: false },
          { label: "Îl întrerup de fiecare dată", correct: false },
        ],
        feedback: "Poți critica ideea fără să ataci persoana și poți cere explicații cu respect.",
      },
      {
        prompt: "Ai lovit din greșeală proiectul unui coleg și l-ai stricat. Ce înseamnă o scuză bună?",
        choices: [
          { label: "Recunosc ce am făcut, spun că îmi pare rău și întreb cum pot repara", correct: true },
          { label: "Spun «scuze dacă te-ai supărat» și plec", correct: false },
          { label: "Dau vina pe coleg pentru că proiectul era acolo", correct: false },
        ],
        feedback: "O scuză reală include responsabilitate, empatie și o încercare de reparare.",
      },
      {
        prompt: "Cineva spune că nu vrea să fie fotografiat. Ce faci?",
        choices: [
          { label: "Respect refuzul și nu public nicio imagine cu persoana", correct: true },
          { label: "Fac poza pe ascuns", correct: false },
          { label: "Public poza doar într-un grup mare", correct: false },
        ],
        feedback: "Limitele și consimțământul contează și în fotografii, glume și interacțiuni online.",
      },
      {
        prompt: "La masă sau într-un spațiu public, ce regulă arată considerație pentru ceilalți?",
        choices: [
          { label: "Vorbesc la un volum potrivit, aștept rândul și las locul curat", correct: true },
          { label: "Pun sunetul telefonului la maximum", correct: false },
          { label: "Las gunoiul pentru următoarea persoană", correct: false },
        ],
        feedback: "Buna purtare înseamnă să observi efectul propriului comportament asupra spațiului comun.",
      },
    ],
  },
  {
    id: "cycling", name: "Reguli pentru bicicliști", role: "Biciclist responsabil", icon: "🚲", color: "#3977c5", soft: "#e8f1ff",
    group: "Viață & autonomie",
    tagline: "Învață acum pentru piste sigure și pentru drumurile de mai târziu.",
    questions: [
      {
        prompt: "Nor are 10 ani. Unde poate conduce legal bicicleta în România?",
        choices: [
          { label: "Pe drumuri special amenajate și semnalizate; nu pe drumurile publice obișnuite", correct: true },
          { label: "Pe orice stradă dacă este cu prietenii", correct: false },
          { label: "Pe carosabil dacă poartă cască", correct: false },
        ],
        feedback: "În România, conducerea bicicletei pe drumurile publice este permisă de la 14 ani. Sub 14 ani sunt permise doar drumurile special amenajate și semnalizate.",
      },
      {
        prompt: "Ajungi cu bicicleta la o trecere pentru pietoni fără traversare specială pentru biciclete. Cum traversezi?",
        choices: [
          { label: "Cobor și merg pe lângă bicicletă, după ce mă asigur", correct: true },
          { label: "Accelerez ca să traversez repede", correct: false },
          { label: "Trec în zig-zag printre pietoni", correct: false },
        ],
        feedback: "Pe trecerea pentru pietoni, biciclistul devine pieton: coboară și conduce bicicleta pe lângă el.",
      },
      {
        prompt: "Ce verifici înainte de o ieșire pe o pistă permisă?",
        choices: [
          { label: "Frânele, direcția, anvelopele, soneria, luminile/reflectoarele și casca", correct: true },
          { label: "Doar culoarea bicicletei", correct: false },
          { label: "Doar dacă telefonul este încărcat", correct: false },
        ],
        feedback: "O bicicletă sigură are frâne și direcție funcționale, avertizare sonoră și elemente de vizibilitate; casca trebuie potrivită corect.",
      },
      {
        prompt: "Cum merge un grup de bicicliști într-un spațiu unde circulația este permisă și există și alți participanți?",
        choices: [
          { label: "În șir, cu distanță, viteză controlată și fără căști audio care blochează sunetele", correct: true },
          { label: "În paralel, ocupând tot traseul", correct: false },
          { label: "Cât mai aproape unul de altul, făcând concurs", correct: false },
        ],
        feedback: "Spațiul, vizibilitatea și comunicarea reduc riscul de coliziune și protejează pietonii.",
      },
      {
        prompt: "Prietenii vor să iasă de pe pistă și să continue pe o stradă cu mașini. Nor are 10 ani. Ce face?",
        choices: [
          { label: "Nu îi urmează pe carosabil; se oprește într-un loc sigur și contactează părintele", correct: true },
          { label: "Îi urmează ca să nu pară fricos", correct: false },
          { label: "Merge pe contrasens ca să vadă mașinile", correct: false },
        ],
        feedback: "Siguranța și legea sunt mai importante decât presiunea grupului. Un plan de traseu stabilit cu părintele trebuie respectat.",
      },
    ],
  },
  {
    id: "math", name: "Matematică", role: "Arhitect de numere", icon: "➗", color: "#f05d78", soft: "#ffe9ee",
    group: "Fundații academice",
    tagline: "Modelează lumea cu numere și forme.",
    questions: [
      {
        prompt: "O rețetă pentru 4 persoane folosește 300 g de făină. Câtă făină trebuie pentru 6 persoane?",
        choices: [
          { label: "400 g", correct: false }, { label: "450 g", correct: true }, { label: "600 g", correct: false },
        ],
        feedback: "300 ÷ 4 = 75 g pentru o persoană, iar 75 × 6 = 450 g.",
      },
      {
        prompt: "Care fracție este mai mare?",
        choices: [
          { label: "3/4", correct: true }, { label: "5/8", correct: false }, { label: "Sunt egale", correct: false },
        ],
        feedback: "3/4 devine 6/8, iar 6/8 este mai mare decât 5/8.",
      },
      {
        prompt: "Un film începe la 17:45 și durează 1 oră și 38 de minute. Când se termină?",
        choices: [
          { label: "19:13", correct: false }, { label: "19:23", correct: true }, { label: "18:83", correct: false },
        ],
        feedback: "17:45 + 1 oră = 18:45, apoi încă 38 minute înseamnă 19:23.",
      },
      {
        prompt: "Un dreptunghi are lungimea 9 cm și lățimea 5 cm. Care este aria lui?",
        choices: [
          { label: "28 cm²", correct: false }, { label: "45 cm²", correct: true }, { label: "14 cm²", correct: false },
        ],
        feedback: "Aria este lungime × lățime: 9 × 5 = 45 cm². 28 cm ar fi perimetrul.",
      },
      {
        prompt: "Nor a citit 18 pagini luni, 25 marți, 12 miercuri și 25 joi. Câte pagini a citit în total?",
        choices: [
          { label: "70", correct: false }, { label: "80", correct: true }, { label: "90", correct: false },
        ],
        feedback: "18 + 25 + 12 + 25 = 80. Gruparea 25 + 25 și 18 + 12 face calculul mai ușor.",
      },
    ],
  },
  {
    id: "logic", name: "Logică", role: "Strateg de puzzle", icon: "🧩", color: "#1787c9", soft: "#e4f5ff",
    group: "Gândire & creație",
    tagline: "Testează reguli și găsește strategii.",
    questions: [
      {
        prompt: "Șirul este 3, 7, 15, 31... Care este următorul număr?",
        choices: [
          { label: "47", correct: false }, { label: "62", correct: false }, { label: "63", correct: true },
        ],
        feedback: "Fiecare număr se dublează, apoi se adaugă 1.",
      },
      {
        prompt: "Toți membrii clubului au ecuson. Daria nu are ecuson. Ce putem concluziona din aceste două informații?",
        choices: [
          { label: "Daria nu este membră a clubului", correct: true },
          { label: "Daria conduce clubul", correct: false },
          { label: "Nu există membri în club", correct: false },
        ],
        feedback: "În logica premiselor: dacă fiecare membru are ecuson, cine nu are ecuson nu poate fi membru.",
      },
      {
        prompt: "Ana, Bogdan și Cezar aleg pisică, câine și pește. Bogdan alege pisica, Cezar nu alege peștele. Ce alege Ana?",
        choices: [
          { label: "Pisica", correct: false }, { label: "Câinele", correct: false }, { label: "Peștele", correct: true },
        ],
        feedback: "Pisica este deja la Bogdan; Cezar trebuie să aibă câinele, deci Anei îi rămâne peștele.",
      },
      {
        prompt: "Vrei să găsești bila mai grea dintre 9 bile, în cel mult două cântăriri. Ce faci la prima cântărire?",
        choices: [
          { label: "Pun 3 bile pe un taler, 3 pe celălalt și las 3 deoparte", correct: true },
          { label: "Pun 1 bilă pe un taler și celelalte 8 pe celălalt", correct: false },
          { label: "Pun toate cele 9 bile pe un taler și las celălalt gol", correct: false },
        ],
        feedback: "Împărțirea în trei grupe egale reduce problema la doar trei bile după prima cântărire.",
      },
      {
        prompt: "Într-un cod, ▲ înseamnă +2 și ● înseamnă ×3. Pornind de la 4, ce obții după ▲ apoi ●?",
        choices: [
          { label: "14", correct: false }, { label: "18", correct: true }, { label: "20", correct: false },
        ],
        feedback: "Aplicăm operațiile în ordine: 4 + 2 = 6, apoi 6 × 3 = 18.",
      },
    ],
  },
  {
    id: "science", name: "Știință", role: "Cercetător curios", icon: "🔬", color: "#08a978", soft: "#e2fbf2",
    group: "Fundații academice",
    tagline: "Întreabă, testează și urmează dovezile.",
    questions: [
      {
        prompt: "Vrei să testezi dacă lumina schimbă viteza de creștere a unei plante. Ce trebuie păstrat la fel?",
        choices: [
          { label: "Cantitatea de apă și tipul plantei", correct: true },
          { label: "Numărul de frunze la final", correct: false },
          { label: "Cantitatea de lumină", correct: false },
        ],
        feedback: "Schimbăm lumina, dar controlăm celelalte condiții importante.",
      },
      {
        prompt: "Când apa lichidă devine vapori, ce se întâmplă cu materia?",
        choices: [
          { label: "Dispare complet", correct: false },
          { label: "Rămâne materie, dar este răspândită în aer", correct: true },
          { label: "Se transformă în lumină", correct: false },
        ],
        feedback: "Particulele de apă nu dispar; ele se deplasează în aer sub formă de vapori.",
      },
      {
        prompt: "De ce se schimbă lungimea umbrei unui băț în timpul zilei?",
        choices: [
          { label: "Poziția aparentă a Soarelui se schimbă pe cer", correct: true },
          { label: "Bățul crește și scade", correct: false },
          { label: "Aerul împinge umbra", correct: false },
        ],
        feedback: "Rotația Pământului face ca Soarele să pară că se deplasează, schimbând unghiul luminii.",
      },
      {
        prompt: "În lanțul iarbă → lăcustă → broască → barză, ce se întâmplă probabil cu broaștele dacă scad mult lăcustele?",
        choices: [
          { label: "Scad, pentru că au mai puțină hrană", correct: true },
          { label: "Cresc imediat, pentru că au mai multă iarbă", correct: false },
          { label: "Nu pot fi influențate deloc", correct: false },
        ],
        feedback: "Schimbarea unei verigi poate influența organismele care depind de ea pentru hrană.",
      },
      {
        prompt: "Două plante primesc aceeași apă. Planta cu 8 ore de lumină crește 7 cm, cea cu 4 ore crește 4 cm. Care concluzie este corectă?",
        choices: [
          { label: "În acest test, mai multă lumină a fost asociată cu o creștere mai mare", correct: true },
          { label: "Orice plantă din lume crește exact 7 cm la 8 ore de lumină", correct: false },
          { label: "Apa nu influențează niciodată plantele", correct: false },
        ],
        feedback: "Datele susțin o concluzie limitată la test; nu o regulă universală.",
      },
    ],
  },
  {
    id: "world", name: "Lume & cultură", role: "Istoric & cetățean", icon: "🏛️", color: "#e28b16", soft: "#fff3dc",
    group: "Lume & cetățenie",
    tagline: "Înțelege istoria, instituțiile și viața democratică.",
    questions: [
      {
        prompt: "Care ordine este corectă, de la cel mai vechi la cel mai recent?",
        choices: [
          { label: "Piramidele → Primul Război Mondial → internetul", correct: true },
          { label: "Internetul → piramidele → Primul Război Mondial", correct: false },
          { label: "Primul Război Mondial → internetul → piramidele", correct: false },
        ],
        feedback: "Cronologia ne ajută să vedem cauza, schimbarea și contextul.",
      },
      {
        prompt: "De ce este împărțită puterea între Parlament, Guvern și instanțe într-o democrație?",
        choices: [
          { label: "Pentru ca instituțiile să se controleze reciproc și să limiteze abuzul", correct: true },
          { label: "Pentru ca nimeni să nu fie răspunzător pentru decizii", correct: false },
          { label: "Pentru ca legile să fie secrete", correct: false },
        ],
        feedback: "Separarea puterilor reduce riscul ca o singură persoană sau instituție să controleze totul.",
      },
      {
        prompt: "Înainte de a alege un reprezentant al clasei, care este metoda cea mai responsabilă?",
        choices: [
          { label: "Compari propunerile și comportamentul candidaților, apoi alegi singur", correct: true },
          { label: "Votezi ce spune ultimul mesaj primit", correct: false },
          { label: "Alegi doar după cine promite cele mai multe premii", correct: false },
        ],
        feedback: "O alegere responsabilă se bazează pe informații, criterii și gândire proprie.",
      },
      {
        prompt: "Care este rolul principal al unei constituții într-un stat democratic?",
        choices: [
          { label: "Stabilește regulile fundamentale, drepturile și limitele puterii", correct: true },
          { label: "Alege câștigătorii concursurilor sportive", correct: false },
          { label: "Înlocuiește toate legile și toate alegerile", correct: false },
        ],
        feedback: "Constituția organizează instituțiile și protejează principii și drepturi fundamentale.",
      },
      {
        prompt: "Un istoric cercetează o scrisoare scrisă în 1918 și un manual publicat în 2020. Care este sursa primară?",
        choices: [
          { label: "Scrisoarea din 1918", correct: true },
          { label: "Manualul din 2020", correct: false },
          { label: "Ambele sunt automat surse primare", correct: false },
        ],
        feedback: "Scrisoarea este o mărturie creată în perioada studiată; manualul interpretează ulterior.",
      },
    ],
  },
  {
    id: "geography", name: "Geografie & călătorii", role: "Navigator al lumii", icon: "🧭", color: "#0f9f9a", soft: "#e4f9f8",
    group: "Lume & cetățenie",
    tagline: "Citește hărți, planifică trasee și descoperă locuri.",
    questions: [
      {
        prompt: "Pe ce continent se află Brazilia și ce ocean se află la estul ei?",
        choices: [
          { label: "America de Sud și Oceanul Atlantic", correct: true },
          { label: "Africa și Oceanul Indian", correct: false },
          { label: "Asia și Oceanul Pacific", correct: false },
        ],
        feedback: "Brazilia ocupă o mare parte din estul Americii de Sud, la Oceanul Atlantic.",
      },
      {
        prompt: "De ce există fusuri orare diferite pe Pământ?",
        choices: [
          { label: "Pământul se rotește, iar locurile sunt luminate la ore diferite", correct: true },
          { label: "Țările au anotimpuri diferite în fiecare zi", correct: false },
          { label: "Ceasurile merg cu viteze diferite", correct: false },
        ],
        feedback: "Pe măsură ce Pământul se rotește, amiaza ajunge în momente diferite la longitudini diferite.",
      },
      {
        prompt: "Pe o hartă obișnuită, partea de sus indică nordul. Orașul B este în dreapta orașului A. În ce direcție este B?",
        choices: [
          { label: "Est", correct: true }, { label: "Vest", correct: false }, { label: "Sud", correct: false },
        ],
        feedback: "Pe harta orientată cu nordul în sus, dreapta corespunde estului.",
      },
      {
        prompt: "Pleci într-o excursie la munte. Care este cea mai bună pregătire înainte de drum?",
        choices: [
          { label: "Verific traseul, vremea, durata și echipamentul și spun unui adult planul", correct: true },
          { label: "Plec fără traseu pentru că telefonul rezolvă orice", correct: false },
          { label: "Iau doar lucruri grele, indiferent dacă sunt utile", correct: false },
        ],
        feedback: "Planul, vremea, echipamentul și comunicarea reduc riscurile unei călătorii.",
      },
      {
        prompt: "Când vizitezi o țară cu obiceiuri diferite, ce comportament este potrivit?",
        choices: [
          { label: "Întreb politicos, observ regulile locale și evit să judec în grabă", correct: true },
          { label: "Râd de lucrurile pe care nu le cunosc", correct: false },
          { label: "Presupun că peste tot regulile sunt identice cu cele de acasă", correct: false },
        ],
        feedback: "Călătoria bună include curiozitate, respect și adaptare la contextul local.",
      },
    ],
  },
  {
    id: "english", name: "Engleză", role: "Mesager internațional", icon: "💬", color: "#385bb9", soft: "#e8eeff",
    group: "Fundații academice",
    tagline: "Înțelege și comunică dincolo de granițe.",
    questions: [
      {
        prompt: "Completează: Yesterday I ___ to the park.",
        choices: [
          { label: "go", correct: false }, { label: "went", correct: true }, { label: "gone", correct: false },
        ],
        feedback: "«Went» este forma de trecut a verbului «go».",
      },
      {
        prompt: "Read: «Leo missed the bus, so he walked to school.» Why did Leo walk?",
        choices: [
          { label: "Because he missed the bus", correct: true },
          { label: "Because the school was closed", correct: false },
          { label: "Because he lost his shoes", correct: false },
        ],
        feedback: "The word «so» connects the cause — missing the bus — to the result.",
      },
      {
        prompt: "Choose the correct sentence.",
        choices: [
          { label: "She has two brothers.", correct: true },
          { label: "She have two brothers.", correct: false },
          { label: "She having two brothers.", correct: false },
        ],
        feedback: "With «she», the present form is «has».",
      },
      {
        prompt: "Complete: The book is ___ the table.",
        choices: [
          { label: "on", correct: true }, { label: "at", correct: false }, { label: "from", correct: false },
        ],
        feedback: "We use «on» when something rests on a surface.",
      },
      {
        prompt: "What does «I changed my mind» mean?",
        choices: [
          { label: "I decided to think or choose differently", correct: true },
          { label: "I forgot my name", correct: false },
          { label: "I changed my clothes", correct: false },
        ],
        feedback: "The expression means that a person revised an opinion or decision.",
      },
    ],
  },
  {
    id: "digital", name: "Digital & AI", role: "Navigator digital", icon: "🤖", color: "#9b4dcc", soft: "#f7eaff",
    group: "Gândire & creație",
    tagline: "Folosește tehnologia atent și inteligent.",
    questions: [
      {
        prompt: "Un chatbot îți dă un fapt surprinzător. Care este primul pas bun?",
        choices: [
          { label: "Îl copiez, fiindcă AI nu greșește", correct: false },
          { label: "Îl verific în două surse credibile", correct: true },
          { label: "Îl trimit imediat tuturor", correct: false },
        ],
        feedback: "AI poate greși. Verificăm autorul, data și surse independente.",
      },
      {
        prompt: "Primești mesajul «Ai câștigat! Trimite parola în 5 minute». Ce faci?",
        choices: [
          { label: "Nu trimit parola, închid și cer ajutorul unui adult", correct: true },
          { label: "Trimit parola repede, ca să nu pierd premiul", correct: false },
          { label: "Trimit și parola unui prieten", correct: false },
        ],
        feedback: "Nimeni legitim nu trebuie să îți ceară parola. Presiunea de timp este și ea un semn de alarmă.",
      },
      {
        prompt: "Ce informație NU este potrivită pentru un chatbot public?",
        choices: [
          { label: "Adresa casei și programul zilnic", correct: true },
          { label: "O întrebare generală despre planete", correct: false },
          { label: "Titlul unei cărți cunoscute", correct: false },
        ],
        feedback: "Adresa și programul pot identifica sau localiza o persoană și trebuie protejate.",
      },
      {
        prompt: "Care cerere produce probabil un răspuns AI mai util?",
        choices: [
          { label: "Explică în 5 propoziții, pentru un copil de 10 ani, de ce plantele au nevoie de lumină", correct: true },
          { label: "Spune chestii", correct: false },
          { label: "Fă tot", correct: false },
        ],
        feedback: "O cerere bună precizează subiectul, publicul și forma răspunsului.",
      },
      {
        prompt: "Vezi o fotografie uimitoare distribuită fără autor sau dată. Cum verifici dacă este reală?",
        choices: [
          { label: "Caut sursa originală și verific dacă publicații credibile confirmă contextul", correct: true },
          { label: "Număr câte like-uri are", correct: false },
          { label: "O cred dacă arată foarte clar", correct: false },
        ],
        feedback: "Popularitatea și aspectul nu dovedesc autenticitatea; sursa și contextul sunt esențiale.",
      },
    ],
  },
  {
    id: "creative", name: "Creativitate", role: "Inventator de soluții", icon: "💡", color: "#d65e12", soft: "#fff0e4",
    group: "Gândire & creație",
    tagline: "Imaginează, testează și îmbunătățește.",
    questions: [
      {
        prompt: "Curtea școlii se încălzește vara. Care set conține idei cu adevărat diferite?",
        choices: [
          { label: "Un copac, doi copaci, trei copaci", correct: false },
          { label: "Umbrire, suprafață deschisă la culoare, program în ore răcoroase", correct: true },
          { label: "Un afiș mare, un afiș mic, un afiș verde", correct: false },
        ],
        feedback: "Ideile din categorii diferite oferă mai multe căi reale de testat.",
      },
      {
        prompt: "Cum îmbunătățești ideea vagă «plantăm un copac»?",
        choices: [
          { label: "Alegem locul după umbră, specia după climă și stabilim cine îl udă", correct: true },
          { label: "Spunem aceeași idee mai tare", correct: false },
          { label: "Eliminăm toate detaliile", correct: false },
        ],
        feedback: "O idee devine mai utilă când clarifică locul, criteriile și întreținerea.",
      },
      {
        prompt: "Trebuie să construiești un pod din 20 de paie. Ce abordare este cea mai creativă și responsabilă?",
        choices: [
          { label: "Fac un model mic, îl testez, observ unde cedează și îl modific", correct: true },
          { label: "Lipesc toate paiele la întâmplare și nu testez", correct: false },
          { label: "Copiez fără să înțeleg un pod desenat de altcineva", correct: false },
        ],
        feedback: "Creativitatea include prototipare, învățare din test și îmbunătățire.",
      },
      {
        prompt: "Biblioteca este puțin folosită. Care este cel mai bun test mic pentru ideea unui club de lectură?",
        choices: [
          { label: "Organizezi o întâlnire-pilot cu 6 elevi și ceri feedback", correct: true },
          { label: "Renovezi toată biblioteca înainte să întrebi pe cineva", correct: false },
          { label: "Presupui că ideea va funcționa", correct: false },
        ],
        feedback: "Un test mic oferă informații repede și limitează costul unei idei care trebuie ajustată.",
      },
      {
        prompt: "Ai două idei pentru economisirea apei. Cum alegi între ele?",
        choices: [
          { label: "Stabilesc criterii: apă economisită, cost, siguranță și ușurință", correct: true },
          { label: "Aleg mereu prima idee", correct: false },
          { label: "O aleg pe cea cu numele cel mai lung", correct: false },
        ],
        feedback: "Criteriile ajută la compararea ideilor după utilitate, nu doar după preferință.",
      },
    ],
  },
];

const domains: Domain[] = baseDomains.map((domain) => {
  const questions = [...domain.questions, ...extraQuestions[domain.id]];
  const metadata = questionMetadata[domain.id];
  return {
    ...domain,
    questions: questions.map((question, index) => ({
      ...question,
      ...(domain.id === "science" ? scienceExplanations[index] : {}),
      ...(domain.id === "logic" ? logicClarity[`logic-${String(index + 1).padStart(2, "0")}`] : {}),
      id: `${domain.id}-${String(index + 1).padStart(2, "0")}`,
      visualIndex: domain.id === "logic" && index === 3 ? undefined : index,
      visualSheet: metadata.sheet,
      skill: metadata.skills[index],
      difficulty: metadata.difficulties[index],
    })),
  };
});

const domainGroups: Domain["group"][] = [
  "Fundații academice",
  "Gândire & creație",
  "Lume & cetățenie",
  "Viață & autonomie",
];

const defaultProgress: ProgressState = { xp: 120, completed: ["reading", "science"], attempts: [
  { domain: "reading", score: 78, date: "2026-08-08" },
  { domain: "science", score: 84, date: "2026-08-10" },
] };

function rankFromXp(xp: number) {
  const baseRank = [...academyRanks].reverse().find((rank) => xp >= rank.xp) ?? academyRanks[0];
  if (xp < 5500) return baseRank;
  const rectorLevel = Math.floor((xp - 5000) / 500) + 1;
  return { ...academyRanks[academyRanks.length - 1], xp: 5000 + (rectorLevel - 1) * 500, name: `Rectorul Curiozității · ${rectorLevel}` };
}
function makeAttemptId(domain: DomainId) {
  return `${domain}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function difficultyLabel(difficulty?: Difficulty) {
  return difficulty === 3 ? "Nivel 3 · Provocare" : difficulty === 2 ? "Nivel 2 · Mediu" : "Nivel 1 · Fundament";
}
function scoreLabel(score?: number) {
  if (score === undefined) return "Neexplorat";
  if (score >= 85) return "Avansat";
  if (score >= 70) return "Sigur";
  if (score >= 50) return "În dezvoltare";
  return "De consolidat";
}

function AcademyBadge({ rank, size = "medium", locked = false }: { rank: AcademyRank; size?: "small" | "medium" | "large"; locked?: boolean }) {
  return <span
    className={`academy-badge ${size}`}
    style={{ "--badge-light": rank.colors[0], "--badge-dark": rank.colors[1] } as React.CSSProperties}
    role="img"
    aria-label={locked ? `${rank.reward}, insignă blocată` : `${rank.reward}, insigna rangului ${rank.name}`}
  >
    <i aria-hidden="true">{rank.icon}</i>
    <b className="badge-cloud" aria-hidden="true">☁</b>
    <em aria-hidden="true">✦</em>
  </span>;
}

function persistMissionDraft(domain: DomainId, draft: MissionDraft) {
  let storedDrafts: MissionDrafts = {};
  try {
    const saved = localStorage.getItem(MISSION_DRAFTS_KEY);
    if (saved) storedDrafts = JSON.parse(saved);
  } catch { /* replace invalid stored drafts */ }
  const nextDrafts = { ...storedDrafts, [domain]: draft };
  localStorage.setItem(MISSION_DRAFTS_KEY, JSON.stringify(nextDrafts));
  return nextDrafts;
}

export default function Home() {
  const [view, setView] = useState<View>("home");
  const [progress, setProgress] = useState<ProgressState>(defaultProgress);
  const [active, setActive] = useState<Domain | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [missionAnswers, setMissionAnswers] = useState<boolean[]>([]);
  const [missionSet, setMissionSet] = useState(0);
  const [missionAttemptId, setMissionAttemptId] = useState("");
  const [missionStartedAt, setMissionStartedAt] = useState("");
  const [drafts, setDrafts] = useState<MissionDrafts>({});
  const [answerHistory, setAnswerHistory] = useState<AnswerRecord[]>([]);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challenge, setChallenge] = useState<WeeklyChallengeState>(initialChallenge);
  const [dailyFactOpen, setDailyFactOpen] = useState(false);
  const [dailyFactDate, setDailyFactDate] = useState("");
  const [dailyFactNumber, setDailyFactNumber] = useState(0);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("nor-quest-progress-v1");
    if (saved) {
      try { setProgress(JSON.parse(saved)); } catch { /* use demo state */ }
    }
    const savedDrafts = localStorage.getItem(MISSION_DRAFTS_KEY);
    if (savedDrafts) {
      try { setDrafts(JSON.parse(savedDrafts)); } catch { /* ignore invalid drafts */ }
    }
    const savedAnswers = localStorage.getItem("nor-quest-answer-history-v1");
    if (savedAnswers) {
      try {
        const parsed = JSON.parse(savedAnswers);
        if (Array.isArray(parsed)) setAnswerHistory(parsed);
      } catch { /* ignore invalid answer history */ }
    }
    const savedChallenge = localStorage.getItem("nor-quest-weekly-challenge-v1");
    if (savedChallenge) {
      try { setChallenge(JSON.parse(savedChallenge)); } catch { /* ignore invalid challenge state */ }
    }
    const today = new Date();
    const todayKey = localDateKey(today);
    setDailyFactDate(todayKey);
    setDailyFactNumber(getDailyFactIndex(today));
    if (localStorage.getItem("nor-quest-daily-fact-seen-v1") !== todayKey) setDailyFactOpen(true);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("nor-quest-progress-v1", JSON.stringify(progress));
  }, [progress, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(MISSION_DRAFTS_KEY, JSON.stringify(drafts));
  }, [drafts, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem("nor-quest-answer-history-v1", JSON.stringify(answerHistory));
  }, [answerHistory, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem("nor-quest-weekly-challenge-v1", JSON.stringify(challenge));
  }, [challenge, hydrated]);

  useEffect(() => {
    if (!challengeOpen || !challenge.timerEnd || challenge.phase !== "experiment") return;
    setClockNow(Date.now());
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClockNow(now);
      if (now >= challenge.timerEnd!) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge.phase, challenge.timerEnd, challengeOpen]);

  useEffect(() => {
    if (!dailyFactOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (dailyFactDate) localStorage.setItem("nor-quest-daily-fact-seen-v1", dailyFactDate);
        setDailyFactOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dailyFactDate, dailyFactOpen]);

  useEffect(() => {
    if (!hydrated || !active) return;
    const draft: MissionDraft = {
      attemptId: missionAttemptId,
      startedAt: missionStartedAt,
      setIndex: missionSet,
      questionIndex,
      missionAnswers,
      selected,
      answered,
      updatedAt: new Date().toISOString(),
    };
    setDrafts(persistMissionDraft(active.id, draft));
  }, [active, answered, hydrated, missionAnswers, missionAttemptId, missionSet, missionStartedAt, questionIndex, selected]);

  useEffect(() => {
    if (!hydrated || !active) return;
    const flushMissionDraft = () => {
      persistMissionDraft(active.id, {
        attemptId: missionAttemptId,
        startedAt: missionStartedAt,
        setIndex: missionSet,
        questionIndex,
        missionAnswers,
        selected,
        answered,
        updatedAt: new Date().toISOString(),
      });
    };
    const saveWhenHidden = () => { if (document.visibilityState === "hidden") flushMissionDraft(); };
    window.addEventListener("pagehide", flushMissionDraft);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      window.removeEventListener("pagehide", flushMissionDraft);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [active, answered, hydrated, missionAnswers, missionAttemptId, missionSet, missionStartedAt, questionIndex, selected]);

  const latestScores = useMemo(() => {
    const scores = new Map<DomainId, number>();
    progress.attempts.forEach((a) => scores.set(a.domain, a.score));
    return scores;
  }, [progress.attempts]);

  const nextDomain = domains.find((d) => !progress.completed.includes(d.id)) ?? domains[0];
  const explored = new Set(progress.completed).size;
  const average = latestScores.size
    ? Math.round([...latestScores.values()].reduce((a, b) => a + b, 0) / latestScores.size)
    : 0;
  const currentQuestion = active ? active.questions[questionIndex] : null;
  const correctChoice = currentQuestion?.choices.find((choice) => choice.correct);
  const challengeDone = progress.completedChallenges?.includes(WEEKLY_CHALLENGE_ID) ?? false;
  const secondsLeft = challenge.timerEnd ? Math.max(0, Math.ceil((challenge.timerEnd - clockNow) / 1000)) : 30 * 60;
  const timerLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const dailyFact = dailyFacts[dailyFactNumber];
  const dailyFactArtPosition = `${(dailyFact.art % 4) * (100 / 3)}% ${Math.floor(dailyFact.art / 4) * 100}%`;
  const currentRank = rankFromXp(progress.xp);
  const currentRankIndex = academyRanks.findIndex((rank) => rank.xp === currentRank.xp);
  const nextRank = progress.xp < 5000 ? academyRanks[currentRankIndex + 1] : { ...currentRank, xp: currentRank.xp + 500, name: `Rectorul Curiozității · ${Math.floor((currentRank.xp - 5000) / 500) + 2}` };
  const rankProgress = Math.min(100, Math.max(0, ((progress.xp - currentRank.xp) / 500) * 100));
  const xpToNextRank = Math.max(0, nextRank.xp - progress.xp);

  function beginMission(domain: Domain) {
    const attemptCount = progress.attempts.filter((attempt) => attempt.domain === domain.id).length;
    const draft = drafts[domain.id];
    const setIndex = draft && [0, 1, 2].includes(draft.setIndex) ? draft.setIndex : attemptCount % 3;
    const restoredSelected = draft && Number.isInteger(draft.selected) && draft.selected! >= 0 && draft.selected! <= 2 ? draft.selected : null;
    const restoredAnswers = draft && Array.isArray(draft.missionAnswers) ? draft.missionAnswers.filter((answer) => typeof answer === "boolean").slice(0, 5) : [];
    const canRestoreFeedback = Boolean(draft?.answered && restoredSelected !== null);
    const storedQuestion = draft && Number.isInteger(draft.questionIndex) ? draft.questionIndex : 0;
    const inferredQuestion = canRestoreFeedback ? Math.max(0, restoredAnswers.length - 1) : restoredAnswers.length;
    const restoredQuestion = Math.min(Math.max(storedQuestion, inferredQuestion, 0), 4);
    const attemptId = draft?.attemptId || makeAttemptId(domain.id);
    const startedAt = draft?.startedAt || new Date().toISOString();
    const start = setIndex * 5;
    setMissionSet(setIndex);
    setMissionAttemptId(attemptId);
    setMissionStartedAt(startedAt);
    setActive({ ...domain, questions: domain.questions.slice(start, start + 5) });
    setSelected(restoredSelected);
    setAnswered(canRestoreFeedback);
    setQuestionIndex(restoredQuestion);
    setMissionAnswers(restoredAnswers);
  }

  function checkAnswer() {
    if (selected === null || !active || !currentQuestion || !missionAttemptId || answered) return;
    const selectedChoice = currentQuestion.choices[selected];
    const correctChoiceIndex = currentQuestion.choices.findIndex((choice) => choice.correct);
    const correctChoice = currentQuestion.choices[correctChoiceIndex];
    const questionId = currentQuestion.id ?? `${active.id}-${String(missionSet * 5 + questionIndex + 1).padStart(2, "0")}`;
    const record: AnswerRecord = {
      id: `${missionAttemptId}:${questionId}`,
      attemptId: missionAttemptId,
      domain: active.id,
      setIndex: missionSet,
      missionPosition: questionIndex + 1,
      questionId,
      skill: currentQuestion.skill ?? "Abilitate generală",
      difficulty: currentQuestion.difficulty ?? 1,
      prompt: currentQuestion.prompt,
      selectedAnswer: selectedChoice.label,
      selectedChoiceIndex: selected,
      correctAnswer: correctChoice?.label ?? "",
      correctChoiceIndex,
      correct: selectedChoice.correct,
      attemptStartedAt: missionStartedAt,
      answeredAt: new Date().toISOString(),
    };
    setAnswerHistory((old) => {
      const next = old.some((answer) => answer.id === record.id) ? old : [...old, record];
      localStorage.setItem("nor-quest-answer-history-v1", JSON.stringify(next));
      return next;
    });
    const nextAnswers = [...missionAnswers, selectedChoice.correct];
    setDrafts(persistMissionDraft(active.id, {
      attemptId: missionAttemptId,
      startedAt: missionStartedAt,
      setIndex: missionSet,
      questionIndex,
      missionAnswers: nextAnswers,
      selected,
      answered: true,
      updatedAt: new Date().toISOString(),
    }));
    setMissionAnswers(nextAnswers);
    setAnswered(true);
  }

  function finishMission() {
    if (!active || missionAnswers.length !== active.questions.length) return;
    const score = Math.round((missionAnswers.filter(Boolean).length / active.questions.length) * 100);
    setProgress((old) => {
      const isFirstCompletion = !old.attempts.some((attempt) => attempt.domain === active.id && (attempt.setIndex ?? 0) === missionSet);
      const performanceBonus = score === 100 ? 15 : score >= 80 ? 10 : score >= 60 ? 5 : 0;
      const nextAttempts = [...old.attempts, { id: missionAttemptId, domain: active.id, score, date: new Date().toISOString().slice(0, 10), setIndex: missionSet }];
      const earnedRewards = old.earnedRewards ?? [];
      const domainsInSet = new Set(nextAttempts.filter((attempt) => (attempt.setIndex ?? 0) === missionSet).map((attempt) => attempt.domain));
      const groupsInSet = new Set(domains.filter((domain) => domainsInSet.has(domain.id)).map((domain) => domain.group));
      const diversityKey = `diversity-${missionSet}`;
      const balanceKey = `balance-${missionSet}`;
      const diversityBonus = isFirstCompletion && domainsInSet.size >= 3 && !earnedRewards.includes(diversityKey) ? 25 : 0;
      const balanceBonus = isFirstCompletion && groupsInSet.size === domainGroups.length && !earnedRewards.includes(balanceKey) ? 50 : 0;
      return {
        ...old,
        xp: old.xp + (isFirstCompletion ? 20 + performanceBonus + diversityBonus + balanceBonus : 0),
        completed: old.completed.includes(active.id) ? old.completed : [...old.completed, active.id],
        attempts: nextAttempts,
        earnedRewards: [...earnedRewards, ...(diversityBonus ? [diversityKey] : []), ...(balanceBonus ? [balanceKey] : [])],
        baselineDate: old.baselineDate ?? new Date().toISOString().slice(0, 10),
      };
    });
    setDrafts((old) => {
      const next = { ...old };
      delete next[active.id];
      localStorage.setItem(MISSION_DRAFTS_KEY, JSON.stringify(next));
      return next;
    });
    setActive(null); setMissionAttemptId(""); setMissionStartedAt(""); setView("progress");
  }

  function advanceMission() {
    if (!active || !answered) return;
    if (questionIndex === active.questions.length - 1) {
      finishMission();
      return;
    }
    const nextQuestionIndex = questionIndex + 1;
    setDrafts(persistMissionDraft(active.id, {
      attemptId: missionAttemptId,
      startedAt: missionStartedAt,
      setIndex: missionSet,
      questionIndex: nextQuestionIndex,
      missionAnswers,
      selected: null,
      answered: false,
      updatedAt: new Date().toISOString(),
    }));
    setQuestionIndex(nextQuestionIndex);
    setSelected(null);
    setAnswered(false);
  }

  function closeMission() {
    if (active) {
      setDrafts(persistMissionDraft(active.id, {
        attemptId: missionAttemptId,
        startedAt: missionStartedAt,
        setIndex: missionSet,
        questionIndex,
        missionAnswers,
        selected,
        answered,
        updatedAt: new Date().toISOString(),
      }));
    }
    setActive(null);
  }

  function resetDemo() {
    localStorage.removeItem("nor-quest-progress-v1");
    localStorage.removeItem(MISSION_DRAFTS_KEY);
    localStorage.removeItem("nor-quest-answer-history-v1");
    localStorage.removeItem("nor-quest-weekly-challenge-v1");
    setProgress({ xp: 0, completed: [], attempts: [] });
    setDrafts({});
    setAnswerHistory([]);
    setChallenge(initialChallenge);
  }

  function toggleChallengeMaterial(material: string) {
    setChallenge((old) => ({ ...old, materials: old.materials.includes(material) ? old.materials.filter((item) => item !== material) : [...old.materials, material] }));
  }

  function startChallengeTimer() {
    const now = Date.now();
    setClockNow(now);
    setChallenge((old) => ({ ...old, timerEnd: now + 30 * 60 * 1000 }));
  }

  function finishChallenge() {
    setChallenge((old) => ({ ...old, phase: "complete" }));
    setProgress((old) => {
      const completedChallenges = old.completedChallenges ?? [];
      if (completedChallenges.includes(WEEKLY_CHALLENGE_ID)) return old;
      return { ...old, xp: old.xp + 40, completedChallenges: [...completedChallenges, WEEKLY_CHALLENGE_ID] };
    });
  }

  function closeDailyFact() {
    if (dailyFactDate) localStorage.setItem("nor-quest-daily-fact-seen-v1", dailyFactDate);
    setDailyFactOpen(false);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("home")} aria-label="Acasă">
          <span className="brand-mark">N</span>
          <span><strong>NOR QUEST</strong><small>Academia curiozității</small></span>
        </button>
        <nav className="nav-tabs" aria-label="Navigare principală">
          <button className={view === "home" ? "active" : ""} onClick={() => setView("home")}>Acasă</button>
          <button className={view === "missions" ? "active" : ""} onClick={() => setView("missions")}>Misiuni</button>
          <button className={view === "progress" ? "active" : ""} onClick={() => setView("progress")}>Drumul meu</button>
        </nav>
        <button className="player-strip" aria-label={`${currentRank.name}, ${progress.xp} XP. Deschide Drumul prin Academie`} onClick={() => setView("progress")}>
          <AcademyBadge rank={currentRank} size="small" />
          <span><small>{currentRank.name.toUpperCase()}</small><strong>{progress.xp} XP</strong></span>
        </button>
      </header>

      {view === "home" && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">BUN VENIT ÎNAPOI, EXPLORATORULE</span>
              <h1>Mintea ta are multe<br/><em>superputeri.</em></h1>
              <p>Descoperă ce îți iese deja grozav și antrenează o abilitate nouă, pas cu pas.</p>
              <button className="primary big" onClick={() => beginMission(nextDomain)}>{drafts[nextDomain.id] ? "Continuă misiunea de azi" : "Pornește misiunea de azi"} <span>→</span></button>
              <span className="time-note">⏱ Aproximativ 8 minute · poți opri oricând</span>
              <button className="daily-fact-chip" onClick={() => setDailyFactOpen(true)}><span>🔭</span><span><small>ȘTIAI CĂ…</small><b>Descoperă curiozitatea zilei</b></span><i>→</i></button>
            </div>
            <div className="hero-world" aria-label="Planetă stilizată cu traseul misiunilor">
              <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="planet"><span>🚀</span><b>{explored}/{domains.length}</b><small>zone explorate</small></div>
              <span className="satellite s1">★</span><span className="satellite s2">✦</span><span className="satellite s3">●</span>
            </div>
          </section>

          <section className="content-section">
            <div className="section-heading"><div><span className="eyebrow">HARTA TA</span><h2>Explorează cele {domains.length} lumi</h2></div><button className="text-button" onClick={() => setView("missions")}>Vezi toate misiunile →</button></div>
            <div className="domain-groups">
              {domainGroups.map((group) => <section className="domain-group" key={group}>
                <h3 className="domain-group-title">{group}<span>{domains.filter((d) => d.group === group).length} profiluri</span></h3>
                <div className="domain-grid">
                  {domains.filter((d) => d.group === group).map((domain) => {
                    const score = latestScores.get(domain.id);
                    const draft = drafts[domain.id];
                    const hasResult = score !== undefined;
                    const isPerfect = score === 100;
                    return <button key={domain.id} className={`domain-card ${hasResult ? "completed" : ""}`} style={{"--accent":domain.color,"--soft":domain.soft} as React.CSSProperties} onClick={() => beginMission(domain)} aria-label={`${domain.name}: ${isPerfect ? "misiune completă, 100%" : hasResult ? `${score}%, continuă misiunea` : draft ? `${draft.missionAnswers.length} din 5 întrebări rezolvate` : "neînceput"}`}>
                      <span className="domain-icon">{domain.icon}</span>
                      <span className="domain-copy"><small>{domain.role}</small><strong>{domain.name}</strong><span>{domain.tagline}</span></span>
                      <span className="domain-status">{hasResult ? `${isPerfect ? "✓ " : ""}${score}%` : draft ? `${draft.missionAnswers.length}/5` : "NOU"}</span>
                      {hasResult && <span className="domain-complete-label">{isPerfect ? "MISIUNE COMPLETĂ" : "CONTINUĂ MISIUNEA"}</span>}
                    </button>;
                  })}
                </div>
              </section>)}
            </div>
          </section>

          <section className="weekly-card">
            <div><span className="eyebrow">PROVOCAREA SĂPTĂMÂNII</span><h2>Construiește un adăpost pentru un cub de gheață</h2><p>Ai 30 de minute și materiale din casă. Ce păstrează gheața cel mai mult timp?</p></div>
            <div className="challenge-reward"><b>{challengeDone ? "✓" : "+40"}</b><span>{challengeDone ? "provocare finalizată" : "XP pentru jurnalul experimentului"}</span><button onClick={() => setChallengeOpen(true)}>{challengeDone ? "Vezi aventura" : challenge.phase === "brief" ? "Accept misiunea" : "Continuă misiunea"}</button></div>
          </section>
        </>
      )}

      {view === "missions" && (
        <section className="page-section">
          <span className="eyebrow">ALEGE-ȚI AVENTURA</span>
          <h1>Misiuni scurte, puteri reale.</h1>
          <p className="lead">Încheie câte una sau două misiuni pe săptămână. XP-ul vine din încercare și reflecție, nu doar din răspunsuri perfecte.</p>
          <div className="mission-groups">
            {domainGroups.map((group) => <section className="mission-group" key={group}>
              <h2>{group}</h2>
              <div className="mission-list">
                {domains.filter((d) => d.group === group).map((d) => {
                  const score = latestScores.get(d.id);
                  const draft = drafts[d.id];
                  const hasResult = score !== undefined;
                  const isPerfect = score === 100;
                  return <article className={`mission-row ${hasResult ? "completed" : ""}`} key={d.id} style={{"--accent":d.color,"--soft":d.soft} as React.CSSProperties}>
                    <span className="mission-number">{isPerfect ? "✓" : String(domains.indexOf(d) + 1).padStart(2,"0")}</span><span className="domain-icon">{d.icon}</span>
                    <div><small>{d.role}</small><h3>{d.name}</h3><p>{d.tagline}</p></div>
                    <span className="mission-meta">{hasResult ? <><b className="mission-score">{isPerfect ? "✓ " : ""}{score}%</b><br/><span>{isPerfect ? "misiune completă" : "continuă misiunea"}</span></> : <>{draft ? `${draft.missionAnswers.length}/5 rezolvate` : "5 întrebări"}<br/><b>+20–35 XP</b></>}</span>
                    <button onClick={() => beginMission(d)}>{isPerfect ? "Reia" : draft || hasResult ? "Continuă" : "Începe"}</button>
                  </article>;
                })}
              </div>
            </section>)}
          </div>
        </section>
      )}

      {view === "progress" && (
        <section className="page-section academy-road-page">
          <span className="eyebrow">DRUMUL PRIN ACADEMIE</span><h1>Fiecare misiune te duce mai departe.</h1>
          <p className="lead">Câștigi XP când închei misiuni noi, înțelegi răspunsurile și explorezi domenii diferite. La fiecare 500 XP primești un rang nou.</p>

          <section className="rank-hero" aria-labelledby="current-rank-title">
            <AcademyBadge rank={currentRank} size="large" />
            <div className="rank-hero-copy"><small>RANGUL TĂU ACUM</small><h2 id="current-rank-title">{currentRank.name}</h2><p>{progress.xp} XP în total · încă {xpToNextRank} XP până la <strong>{nextRank.name}</strong></p></div>
            <div className="rank-progress" aria-label={`${Math.round(rankProgress)}% până la rangul următor`}><span><b>{currentRank.xp} XP</b><b>{nextRank.xp} XP</b></span><i><em style={{width:`${rankProgress}%`}} /></i></div>
          </section>

          <h2 className="academy-section-title">Rangurile Academiei</h2>
          <div className="rank-road">
            {academyRanks.map((rank) => {
              const unlocked = progress.xp >= rank.xp;
              const activeRank = currentRank.xp === rank.xp && progress.xp < 5500;
              return <article className={`rank-card ${unlocked ? "unlocked" : "locked"} ${activeRank ? "current" : ""}`} key={rank.xp}>
                <AcademyBadge rank={rank} locked={!unlocked} />
                <div><small>{rank.xp.toLocaleString("ro-RO")} XP</small><h3>{rank.name}</h3><p>{unlocked ? rank.reward : <><span className="rank-lock" aria-hidden="true">🔒</span>Se deblochează la {rank.xp.toLocaleString("ro-RO")} XP</>}</p></div>
                {activeRank && <b className="current-rank-pill">RANGUL TĂU</b>}
              </article>;
            })}
          </div>

          <h2 className="academy-section-title">Cum câștigi XP</h2>
          <div className="xp-rules">
            <article><b>+20 XP</b><span>Termini pentru prima dată un set de misiune</span></article>
            <article><b>+5 / +10 / +15 XP</b><span>Obții 3, 4 sau 5 răspunsuri corecte din 5</span></article>
            <article><b>+25 XP</b><span>Explorezi 3 domenii diferite în aceeași rundă</span></article>
            <article><b>+50 XP</b><span>Acoperi toate cele 4 familii de cunoștințe</span></article>
            <article><b>+40 XP</b><span>Finalizezi Provocarea săptămânii</span></article>
          </div>
          <div className="academy-fair-play"><span>🧠</span><div><b>XP pentru progres adevărat</b><p>Poți relua orice test ca să exersezi, dar repetarea aceluiași set nu acordă din nou XP. Nu pierzi niciodată XP pentru un răspuns greșit.</p></div></div>

          <h2 className="academy-section-title">Harta abilităților tale</h2>
          <div className="progress-summary academy-summary">
            <div><small>LUMI EXPLORATE</small><b>{explored}<span>/{domains.length}</span></b></div>
            <div><small>XP CÂȘTIGAT</small><b>{progress.xp}</b></div>
            <div><small>MEDIE ORIENTATIVĂ</small><b>{average || "—"}<span>{average ? "%" : ""}</span></b></div>
            <div><small>URMĂTOAREA MISIUNE</small><strong>{nextDomain.name}</strong></div>
          </div>
          <div className="skill-bars">
            {domains.map((d) => { const s=latestScores.get(d.id) ?? 0; return <div className="skill-row" key={d.id}>
              <span className="skill-name"><i style={{background:d.soft}}>{d.icon}</i><span><b>{d.name}</b><small>{scoreLabel(latestScores.get(d.id))}</small></span></span>
              <span className="bar"><i style={{width:`${s}%`,background:d.color}}/></span><b className="score">{s ? `${s}%` : "—"}</b>
            </div>})}
          </div>
          <div className="progress-note"><span>🧭</span><div><b>Recomandarea de acum</b><p>Explorează <strong>{nextDomain.name}</strong>, apoi folosește aceeași abilitate într-o activitate din viața reală. O singură prioritate este suficientă.</p></div></div>
        </section>
      )}

      {view === "parent" && (
        <section className="page-section parent-page">
          <span className="eyebrow">ZONA PĂRINTELUI</span><h1>Decizii calme, bazate pe dovezi.</h1>
          <p className="lead">Acest profil este criterial și orientativ. Nu reprezintă IQ, diagnostic sau percentilă internațională.</p>
          <div className="parent-grid">
            <article className="parent-card highlight"><small>PRIORITATE RECOMANDATĂ</small><h2>{nextDomain.name}</h2><p>{nextDomain.tagline} Lucrați 12 săptămâni cu două activități scurte și un proiect autentic pe săptămână.</p><button onClick={() => beginMission(nextDomain)}>Vezi misiunea-model</button></article>
            <article className="parent-card"><small>RITM BLÂND</small><h2>1 + 1, nu toate odată</h2><p>O zonă principală, una secundară ușoară. Reevaluare cu o formă echivalentă după 12 săptămâni.</p></article>
            <article className="parent-card"><small>URMĂTOAREA EVALUARE</small><h2>{progress.baselineDate ? "în 12 săptămâni" : "după prima rundă"}</h2><p>Mini-verificări la 4 săptămâni; fără repetarea acelorași itemi, fără cronometru ca obiectiv.</p></article>
          </div>
          <div className="progress-note"><span>🧾</span><div><b>{answerHistory.length} răspunsuri individuale salvate</b><p>Începând cu această versiune, fiecare răspuns verificat este păstrat pe acest dispozitiv împreună cu domeniul, abilitatea și nivelul de dificultate.</p></div></div>
          <h2 className="subheading">Cum citim profilul</h2>
          <div className="interpret-grid">
            <div><b>85–100%</b><span>Avansat</span><p>Mai multă profunzime, nu mai multe fișe.</p></div>
            <div><b>70–84%</b><span>Sigur</span><p>Menține prin proiecte și contexte noi.</p></div>
            <div><b>50–69%</b><span>În dezvoltare</span><p>Strategie explicită și practică scurtă.</p></div>
            <div><b>&lt;50%</b><span>De consolidat</span><p>Verifică limba, oboseala și lacunele de bază.</p></div>
          </div>
          <div className="parent-actions"><button className="secondary" onClick={() => setView("progress")}>Vezi profilul complet</button><button className="quiet" onClick={resetDemo}>Resetează datele demo</button></div>
        </section>
      )}

      <footer><span>Nor Quest · făcut pentru progres real</span><div style={{display:"flex",gap:14,flexWrap:"wrap"}}><a href="/admin" style={{color:"inherit",fontWeight:700}}>Conturi și administrare</a><button onClick={() => setView("parent")}>Zona părintelui 🔒</button></div></footer>

      {dailyFactOpen && (
        <div className="modal-backdrop fact-backdrop" role="dialog" aria-modal="true" aria-labelledby="daily-fact-title">
          <section className="daily-fact-modal">
            <button className="close" onClick={closeDailyFact} aria-label="Închide curiozitatea zilei">×</button>
            <div className="daily-fact-art" role="img" aria-label={`Ilustrație: ${dailyFact.title}`} style={{ backgroundPosition: dailyFactArtPosition }} />
            <div className="daily-fact-copy">
              <span className="daily-fact-kicker">🔬 ȘTIAI CĂ… · CURIOSUL ZILEI</span>
              <h2 id="daily-fact-title">{dailyFact.title}</h2>
              <p>{dailyFact.fact}</p>
              <div className="daily-wonder"><span>💭</span><div><small>ÎNTREBARE DE EXPLORATOR</small><b>{dailyFact.wonder}</b></div></div>
              <button className="primary daily-fact-action" onClick={closeDailyFact}>Super! Am aflat ceva nou ✦</button>
              <small className="daily-fact-note">Mâine te așteaptă o altă curiozitate.</small>
            </div>
          </section>
        </div>
      )}

      {challengeOpen && (
        <div className="modal-backdrop challenge-backdrop" role="dialog" aria-modal="true" aria-labelledby="challenge-title">
          <section className="challenge-modal">
            <button className="close" onClick={() => setChallengeOpen(false)} aria-label="Închide provocarea">×</button>
            <div className="challenge-heading"><span>🧊</span><div><small>PROVOCAREA SĂPTĂMÂNII · +40 XP</small><h2 id="challenge-title">Operațiunea: Salvează cubul!</h2></div></div>
            <div className="challenge-steps" aria-label="Progresul provocării">
              {(["brief", "experiment", "result", "complete"] as ChallengePhase[]).map((phase, index) => <i key={phase} className={phase === challenge.phase || (["brief", "experiment", "result", "complete"].indexOf(challenge.phase) > index) ? "active" : ""}>{index + 1}</i>)}
            </div>

            {challenge.phase === "brief" && <>
              <img className="challenge-hero" src="/weekly-challenge-ice-shelter-v1.jpg" alt="Copil construind un adăpost izolator și comparând două cuburi de gheață" />
              <div className="mission-brief"><small>🎯 MISIUNEA TA</small><h3>Construiește un adăpost care încetinește topirea gheții.</h3><p>Vei compara două cuburi egale: unul rămâne descoperit — acesta este <b>cubul-martor</b> — iar celălalt intră în adăpostul inventat de tine.</p></div>
              <h3 className="challenge-subtitle">1. Alege cel puțin două materiale</h3>
              <div className="material-picker">{challengeMaterials.map((material) => <button key={material} className={challenge.materials.includes(material) ? "selected" : ""} onClick={() => toggleChallengeMaterial(material)}>{challenge.materials.includes(material) ? "✓ " : "+ "}{material}</button>)}</div>
              <h3 className="challenge-subtitle">2. Care este predicția ta?</h3>
              <div className="hypothesis-picker">
                {["Straturile cu aer vor izola cel mai bine", "Folia va reflecta căldura", "Combinația mai multor materiale va câștiga"].map((idea) => <button key={idea} className={challenge.hypothesis === idea ? "selected" : ""} onClick={() => setChallenge((old) => ({ ...old, hypothesis: idea }))}>{idea}</button>)}
              </div>
              <button className="primary challenge-action" disabled={challenge.materials.length < 2 || !challenge.hypothesis} onClick={() => setChallenge((old) => ({ ...old, phase: "experiment" }))}>Am un plan · arată-mi experimentul →</button>
            </>}

            {challenge.phase === "experiment" && <>
              <div className="experiment-layout">
                <div><span className="challenge-kicker">PLANUL TĂU</span><h3>{challenge.materials.join(" + ")}</h3><p>Predicție: <b>{challenge.hypothesis}</b></p></div>
                <div className={`challenge-timer ${secondsLeft === 0 ? "done" : ""}`}><small>CRONOMETRU</small><b>{timerLabel}</b></div>
              </div>
              <div className="experiment-steps">
                <article><b>1</b><span>🧊🧊</span><p>Pune două cuburi egale pe două farfurii identice.</p></article>
                <article><b>2</b><span>🏠</span><p>Acoperă doar un cub cu adăpostul. Celălalt rămâne martor.</p></article>
                <article><b>3</b><span>⏱️</span><p>Ține-le în același loc și pornește cronometrul.</p></article>
                <article><b>4</b><span>🔎</span><p>Compară gheața rămasă sau apa topită după 30 de minute.</p></article>
              </div>
              <div className="safety-strip">👨‍👩‍👦 <b>Lucrează cu un adult.</b> Folosește materiale sigure, fără flacără, prize sau unelte ascuțite.</div>
              {!challenge.timerEnd ? <button className="primary challenge-action" onClick={startChallengeTimer}>Pornește cronometrul de 30 minute</button> : <button className="primary challenge-action" onClick={() => setChallenge((old) => ({ ...old, phase: "result" }))}>{secondsLeft === 0 ? "Timpul a expirat · notează rezultatul" : "Am terminat observația mai devreme"} →</button>}
              <button className="challenge-back" onClick={() => setChallenge((old) => ({ ...old, phase: "brief", timerEnd: undefined }))}>← Modifică planul</button>
            </>}

            {challenge.phase === "result" && <>
              <div className="result-hero"><span>🔬</span><div><small>JURNALUL CERCETĂTORULUI</small><h3>Ce ai observat?</h3><p>Nu există rezultat „rușinos”. Un experiment bun ne spune ceva chiar și când predicția nu se confirmă.</p></div></div>
              <div className="observation-picker">
                {["Cubul din adăpost s-a topit mai încet", "Ambele cuburi s-au topit aproximativ la fel", "Cubul-martor s-a topit mai încet"].map((result) => <button key={result} className={challenge.observation === result ? "selected" : ""} onClick={() => setChallenge((old) => ({ ...old, observation: result }))}>{result}</button>)}
              </div>
              <label className="reflection-field">Ce ai schimba la următoarea versiune?<textarea value={challenge.reflection} maxLength={180} placeholder="De exemplu: aș adăuga încă un strat de material..." onChange={(event) => setChallenge((old) => ({ ...old, reflection: event.target.value }))} /></label>
              <button className="primary challenge-action" disabled={!challenge.observation || challenge.reflection.trim().length < 3} onClick={finishChallenge}>Finalizează jurnalul · +40 XP</button>
              <button className="challenge-back" onClick={() => setChallenge((old) => ({ ...old, phase: "experiment" }))}>← Înapoi la experiment</button>
            </>}

            {challenge.phase === "complete" && <div className="challenge-complete">
              <span>🏆</span><small>PROVOCARE FINALIZATĂ</small><h2>Ai lucrat ca un cercetător adevărat!</h2><p>Ai făcut o predicție, ai păstrat un cub-martor, ai observat și ai îmbunătățit ideea. Asta înseamnă experiment științific.</p>
              <div><b>Rezultat</b><span>{challenge.observation}</span><b>Versiunea următoare</b><span>{challenge.reflection}</span></div>
              <button className="primary challenge-action" onClick={() => setChallengeOpen(false)}>Colectează recompensa ✦</button>
            </div>}

            {challenge.phase !== "complete" && <small className="challenge-save-note">✓ Progresul provocării se salvează automat pe acest dispozitiv.</small>}
          </section>
        </div>
      )}

      {active && currentQuestion && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="mission-title">
          <section className="mission-modal" style={{"--accent":active.color,"--soft":active.soft} as React.CSSProperties}>
            <button className="close" onClick={closeMission} aria-label="Închide și salvează progresul">×</button>
            <div className="mission-top"><span className="domain-icon">{active.icon}</span><div><small>MISIUNE RAPIDĂ · SET {String.fromCharCode(65 + missionSet)}/3 · {active.role}</small><h2 id="mission-title">{active.name}</h2></div><span className="xp-pill">+20 XP</span></div>
            <div className="mini-progress"><i style={{width:`${((questionIndex + 1) / active.questions.length) * 100}%`}}/><span>{questionIndex + 1} din {active.questions.length}</span></div>
            {active.id === "cycling" && <div className="legal-note"><b>Regula zero pentru Nor:</b> la 10 ani nu poate circula cu bicicleta pe drumurile publice obișnuite. Poate exersa numai pe drumuri special amenajate și semnalizate, cu traseul aprobat de părinte.</div>}
            <div className="question-tags"><span>🎯 {currentQuestion.skill}</span><span>{difficultyLabel(currentQuestion.difficulty)}</span></div>
            {currentQuestion.rules && <section className="question-rules" aria-label="Datele și regulile problemei"><h3>Ce știm și ce putem folosi</h3><ul>{currentQuestion.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul></section>}
            <h3 className="question">{currentQuestion.prompt}</h3>
            <div className="choices">
              {currentQuestion.choices.map((choice, i) => <button key={choice.label} disabled={answered} className={`${selected===i ? "selected" : ""} ${answered ? (choice.correct ? "correct" : selected===i ? "wrong" : "") : ""}`} onClick={() => setSelected(i)}><span>{String.fromCharCode(65+i)}</span>{choice.label}</button>)}
            </div>
            {answered ? <div className={`feedback ${currentQuestion.choices[selected!].correct ? "good" : "try"}`}>
              <h4>{currentQuestion.choices[selected!].correct ? "Excelent — ai legat corect indiciile!" : "Hai să vedem exact unde era capcana"}</h4>
              <div className="answer-compare">
                <div><small>AI ALES</small><b>{currentQuestion.choices[selected!].label}</b></div>
                <span>→</span>
                <div className="correct-answer"><small>RĂSPUNS CORECT</small><b>{correctChoice?.label}</b></div>
              </div>
              {currentQuestion.visualIndex !== undefined && currentQuestion.visualSheet && <figure className="explanation-cartoon">
                <div role="img" aria-label={currentQuestion.visualCaption ?? `Ilustrație pentru ${currentQuestion.skill}`} style={{ backgroundImage: `url('${currentQuestion.visualSheet}')`, backgroundPosition: `${(currentQuestion.visualIndex % 5) * 25}% ${Math.floor(currentQuestion.visualIndex / 5) * 50}%` }} />
                <figcaption>🔎 {currentQuestion.visualCaption ?? `Indiciu vizual: ${currentQuestion.skill}`}</figcaption>
              </figure>}
              {currentQuestion.visual && currentQuestion.visualIndex === undefined && <div className="concept-visual" aria-label={currentQuestion.visualCaption}>
                <div>{currentQuestion.visual.map((step, index) => <span key={step}><b>{step}</b>{index < currentQuestion.visual!.length - 1 && <i>→</i>}</span>)}</div>
                <small>{currentQuestion.visualCaption}</small>
              </div>}
              <div className="why-box"><b>De ce?</b><p>{currentQuestion.explanation ?? currentQuestion.feedback}</p></div>
              {currentQuestion.solutionCases && <div className="solution-cases"><table><caption>Prima cântărire: 1, 2, 3 comparate cu 4, 5, 6</caption><thead><tr><th scope="col">Ce observi</th><th scope="col">Ce afli sigur</th></tr></thead><tbody>{currentQuestion.solutionCases.map((item) => <tr key={item.observation}><th scope="row">{item.observation}</th><td>{item.conclusion}</td></tr>)}</tbody></table></div>}
              {currentQuestion.solutionSteps && <section className="solution-steps"><h4>A doua cântărire: găsim bila</h4><ol>{currentQuestion.solutionSteps.map((step) => <li key={step}>{step}</li>)}</ol></section>}
              {currentQuestion.commonMistakes && <section className="solution-mistakes"><h4>De ce nu alegem celelalte variante?</h4><ul>{currentQuestion.commonMistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul></section>}
            </div> : <div className="thinking-tip">💭 Poți explica în minte de ce ai ales răspunsul?</div>}
            <button className="primary modal-action" disabled={selected===null} onClick={answered ? advanceMission : checkAnswer}>{answered ? (questionIndex === active.questions.length - 1 ? "Vezi rezultatul" : "Următoarea întrebare") : "Verifică răspunsul"}</button>
            <small className="reward-rule">✓ Progres salvat automat · primești XP când termini misiunea.</small>
          </section>
        </div>
      )}
    </main>
  );
}
