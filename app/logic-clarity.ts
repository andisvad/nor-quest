export type QuestionClarification = {
  prompt?: string;
  rules?: string[];
  explanation: string;
  solutionCases?: { observation: string; conclusion: string }[];
  solutionSteps?: string[];
  commonMistakes?: string[];
};

// Keyed by existing question IDs: wording changes must not reorder choices or saved drafts.
export const logicClarity: Record<string, QuestionClarification> = {
  "logic-01": {
    prompt: "Continuă șirul 3, 7, 15, 31, … folosind aceeași regulă la fiecare pas. Ce număr urmează?",
    explanation: "Înmulțim numărul cu 2, apoi adăugăm 1. Verificăm fiecare pas: 3 × 2 + 1 = 7; 7 × 2 + 1 = 15; 15 × 2 + 1 = 31. Aplicăm aceeași regulă încă o dată: 31 × 2 + 1 = 63. Nu alegem un număr doar pentru că este mai mare; regula trebuie să funcționeze și la pașii anteriori.",
  },
  "logic-02": {
    rules: ["Pentru acest exercițiu, consideră că informațiile date sunt adevărate și că nu există excepții."],
    explanation: "Regula spune că fiecare membru are ecuson. Dacă Daria ar fi membră, ar trebui să aibă și ea unul. Dar ni se spune că nu are. Deci, folosind strict regula exercițiului, Daria nu este membră. În viața reală cineva și-ar putea uita ecusonul, însă aici nu adăugăm situații care nu apar în cerință. Nu aflăm nimic despre cine conduce clubul sau câți membri are.",
  },
  "logic-03": {
    prompt: "Ana, Bogdan și Cezar aleg fiecare câte un animal diferit: o pisică, un câine sau un pește. Bogdan alege pisica, iar Cezar nu alege peștele. Ce animal îi rămâne Anei?",
    explanation: "Fiecare animal poate fi ales de o singură persoană. Bogdan a luat pisica, deci rămân câinele și peștele. Cezar nu alege peștele, așa că el ia câinele. Anei îi rămâne peștele. Condiția «un animal diferit pentru fiecare» este esențială: fără ea, problema nu ar avea o singură soluție.",
  },
  "logic-04": {
    rules: [
      "Ai 9 bile care arată la fel. 8 au exact aceeași greutate, iar una este mai grea. Nu știi care este bila mai grea.",
      "Ai o balanță cu două talere (două platouri). Talerul cu greutatea mai mare coboară. Dacă greutățile sunt egale, talerele rămân la același nivel.",
      "O cântărire înseamnă o singură comparație între cele două talere. Balanța nu afișează greutatea în grame. Poți lăsa bile deoparte.",
    ],
    prompt: "Vrei să găsești sigur bila mai grea folosind cel mult două cântăriri. Ce alegi să faci la prima cântărire?",
    explanation: "Compari 3 bile cu alte 3 și lași 3 deoparte. Ca să urmărim ușor rezolvarea, numerotăm bilele de la 1 la 9: pui 1, 2, 3 pe talerul stâng și 4, 5, 6 pe cel drept. Bilele 7, 8, 9 rămân pe masă. Nu trebuie să ghicești bila imediat: prima cântărire trebuie să ne spună în care grup de 3 se află.",
    solutionCases: [
      { observation: "Talerul stâng coboară", conclusion: "Bila mai grea este una dintre 1, 2, 3. Celelalte 6 bile ies din căutare." },
      { observation: "Talerul drept coboară", conclusion: "Bila mai grea este una dintre 4, 5, 6. Celelalte 6 bile ies din căutare." },
      { observation: "Talerele rămân la același nivel", conclusion: "Cele 6 bile cântărite sunt normale. Bila mai grea este una dintre 7, 8, 9, lăsate pe masă." },
    ],
    solutionSteps: [
      "Din grupul de 3 identificat, alegi două bile. Pui una pe talerul stâng și una pe cel drept. A treia rămâne pe masă. Aceasta este a doua cântărire.",
      "Dacă un taler coboară, bila de pe acel taler este cea mai grea. Dacă talerele rămân la același nivel, bila lăsată pe masă este cea mai grea.",
      "Exemplu: prima cântărire este egală, deci rămân 7, 8, 9. Compari 7 cu 8. Dacă și acestea sunt egale, răspunsul este bila 9. Ai folosit exact două cântăriri.",
    ],
    commonMistakes: [
      "1 bilă contra 8 nu compară grupe egale. Un taler poate fi mai greu doar fiindcă are mai multe bile. Nu garantează găsirea bilei speciale cu încă o singură cântărire.",
      "Toate cele 9 bile pe un taler, cu celălalt gol, arată doar că bilele cântăresc mai mult decât nimic. Nu afli care bilă este mai grea.",
    ],
  },
  "logic-05": {
    prompt: "În acest joc, ▲ înseamnă «adaugă 2», iar ● înseamnă «înmulțește rezultatul cu 3». Pornești de la 4 și urmezi comenzile ▲, apoi ●. Ce rezultat obții?",
    explanation: "Comenzile se execută pe rând, de la stânga la dreapta. După ▲ ai 4 + 2 = 6. Apoi aplici ● la rezultatul 6: 6 × 3 = 18. Nu înmulțești doar numărul 2 și nu schimbi ordinea comenzilor. Este ca o rețetă: întâi termini primul pas, apoi folosești rezultatul la pasul următor.",
  },
  "logic-06": {
    explanation: "Diferența dintre vecini este mereu 3: 5 − 2 = 3, 8 − 5 = 3 și 11 − 8 = 3. Următorul pas este deci 11 + 3 = 14. Numerele 13 și 16 nu respectă aceeași regulă.",
  },
  "logic-07": {
    prompt: "Toți merii sunt pomi. Planta din grădină este un măr (pomul, nu fructul). Ce putem spune sigur despre ea?",
    explanation: "Ni se spune că orice măr este un pom și că planta noastră este un măr. Prin urmare, este un pom. Nu știm cât de înalt este sau dacă are fructe chiar acum: un măr poate fi tânăr ori poate să nu fie sezonul fructelor.",
  },
  "logic-08": {
    prompt: "Trei dintre următoarele sunt forme plane, iar una este un corp geometric: triunghi, pătrat, cerc, cub. Care este corpul geometric?",
    explanation: "Cubul este un corp geometric: are lungime, lățime și înălțime și ocupă spațiu, ca un zar. Triunghiul, pătratul și cercul sunt forme plane, pe care le reprezentăm pe o foaie. Criteriul cerut este plan (2D) sau corp (3D), nu numărul de colțuri.",
  },
  "logic-09": {
    explanation: "Căutăm aceeași legătură: animalul și locul în care își are adăpostul. Pasărea are cuib; albina trăiește într-o colonie care poate fi adăpostită într-un stup. Vizuinile și acvariile nu sunt adăposturi pentru albine.",
  },
  "logic-10": {
    prompt: "În acest exercițiu, regula este: «Dacă a plouat, terenul este acum ud». Știm că terenul nu este ud. Ce putem concluziona folosind doar aceste informații?",
    explanation: "Presupunem că regula este adevărată, fără excepții. Dacă ar fi plouat, terenul ar trebui să fie ud. Ni se spune că nu este ud, deci, în condițiile exercițiului, nu a plouat. Nu introducem alte explicații, cum ar fi «s-a uscat între timp», fiindcă regula precizează că ar fi ud acum. Despre anotimp nu avem informații.",
  },
  "logic-11": {
    prompt: "Într-un cod, înlocuiești A cu 1, B cu 2 și C cu 3. Scrii cifrele una lângă alta, în ordinea literelor, fără să le aduni. Cum scrii CAB?",
    explanation: "Luăm literele pe rând: C devine 3, A devine 1, B devine 2. Păstrăm ordinea, deci obținem 312. Nu adunăm 3 + 1 + 2: cerința este să scriem un cod, nu să calculăm o sumă.",
  },
  "logic-12": {
    explanation: "«Mai mare decât 6» exclude 6, iar «mai mic decât 10» exclude 10. Numerele întregi dintre ele sunt 7, 8 și 9. Dintre acestea, doar 8 este par, adică se împarte exact la 2. Verificăm toate cele trei condiții, nu doar una.",
  },
  "logic-13": {
    prompt: "Două cuburi identice au împreună aceeași greutate ca 6 bile identice. Câte bile au aceeași greutate ca un singur cub?",
    explanation: "Cuburile au aceeași greutate, deci fiecare reprezintă jumătate din greutatea celor 6 bile. Împărțim bilele în două grupe egale: 6 ÷ 2 = 3. Un cub cântărește cât 3 bile. Verificare: două cuburi înseamnă 3 + 3 = 6 bile.",
  },
  "logic-14": {
    prompt: "Într-un șir format doar din Mara, Dan și Vlad, Mara este înaintea lui Dan, iar Dan este înaintea lui Vlad. Cine este ultimul în șir?",
    explanation: "Scriem ordinea de la primul la ultimul: Mara → Dan → Vlad. Dan trebuie să fie după Mara și înainte de Vlad, deci Vlad este ultimul. Nu avem nevoie de distanțe sau de viteze: comparăm doar pozițiile din șir.",
  },
  "logic-15": {
    prompt: "Despre o singură cheie se spun două lucruri: «Cheia este în sertar» și «Cheia este în ghiozdan». Exact una dintre afirmații este adevărată. Aflăm că cheia nu este în sertar. Unde este cheia?",
    explanation: "«Exact una este adevărată» înseamnă că una este adevărată, iar cealaltă este falsă. Prima afirmație este falsă, fiindcă cheia nu e în sertar. A doua trebuie deci să fie adevărată: cheia este în ghiozdan. Varianta «pe masă» ar face ambele afirmații false și ar încălca regula.",
  },
};
