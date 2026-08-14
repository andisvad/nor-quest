"use client";

import { useEffect, useMemo, useState } from "react";

type View = "home" | "missions" | "progress" | "parent";
type DomainId = "reading" | "math" | "logic" | "science" | "world" | "english" | "digital" | "creative";
type Choice = { label: string; correct: boolean };
type Question = { prompt: string; choices: Choice[]; feedback: string };
type Domain = {
  id: DomainId;
  name: string;
  role: string;
  icon: string;
  color: string;
  soft: string;
  tagline: string;
  question: Question;
};
type Attempt = { domain: DomainId; score: number; date: string };
type ProgressState = { xp: number; completed: DomainId[]; attempts: Attempt[]; baselineDate?: string };

const domains: Domain[] = [
  {
    id: "reading", name: "Lectură", role: "Detectiv de sens", icon: "📚", color: "#7057ef", soft: "#eeeaff",
    tagline: "Găsește indicii, idei și perspective.",
    question: {
      prompt: "Mara nu notează măsurarea fiindcă recipientul fusese răsturnat. Ce arată alegerea ei?",
      choices: [
        { label: "Că datele trebuie să fie corecte și explicabile", correct: true },
        { label: "Că nu îi place să lucreze cu numere", correct: false },
        { label: "Că orice măsurare este inutilă", correct: false },
      ],
      feedback: "Exact: o concluzie bună pornește de la date în care putem avea încredere.",
    },
  },
  {
    id: "math", name: "Matematică", role: "Arhitect de numere", icon: "➗", color: "#f05d78", soft: "#ffe9ee",
    tagline: "Modelează lumea cu numere și forme.",
    question: {
      prompt: "O rețetă pentru 4 persoane folosește 300 g de făină. Câtă făină trebuie pentru 6 persoane?",
      choices: [
        { label: "400 g", correct: false }, { label: "450 g", correct: true }, { label: "600 g", correct: false },
      ],
      feedback: "Corect: 300 ÷ 4 = 75 g pentru o persoană, iar 75 × 6 = 450 g.",
    },
  },
  {
    id: "logic", name: "Logică", role: "Strateg de puzzle", icon: "🧩", color: "#1787c9", soft: "#e4f5ff",
    tagline: "Testează reguli și găsește strategii.",
    question: {
      prompt: "Șirul este 3, 7, 15, 31... Care este următorul număr?",
      choices: [
        { label: "47", correct: false }, { label: "62", correct: false }, { label: "63", correct: true },
      ],
      feedback: "Da: fiecare număr se dublează, apoi se adaugă 1.",
    },
  },
  {
    id: "science", name: "Știință", role: "Cercetător curios", icon: "🔬", color: "#08a978", soft: "#e2fbf2",
    tagline: "Întreabă, testează și urmează dovezile.",
    question: {
      prompt: "Vrei să testezi dacă lumina schimbă viteza de creștere a unei plante. Ce trebuie păstrat la fel?",
      choices: [
        { label: "Cantitatea de apă și tipul plantei", correct: true },
        { label: "Numărul de frunze la final", correct: false },
        { label: "Cantitatea de lumină", correct: false },
      ],
      feedback: "Perfect: schimbăm lumina, dar controlăm celelalte condiții importante.",
    },
  },
  {
    id: "world", name: "Lume & cultură", role: "Explorator global", icon: "🌍", color: "#e28b16", soft: "#fff3dc",
    tagline: "Leagă locuri, timpuri, oameni și idei.",
    question: {
      prompt: "Care ordine este corectă, de la cel mai vechi la cel mai recent?",
      choices: [
        { label: "Piramidele → Primul Război Mondial → internetul", correct: true },
        { label: "Internetul → piramidele → Primul Război Mondial", correct: false },
        { label: "Primul Război Mondial → internetul → piramidele", correct: false },
      ],
      feedback: "Corect. Cronologia ne ajută să vedem cauza, schimbarea și contextul.",
    },
  },
  {
    id: "english", name: "Engleză", role: "Mesager internațional", icon: "💬", color: "#385bb9", soft: "#e8eeff",
    tagline: "Înțelege și comunică dincolo de granițe.",
    question: {
      prompt: "Completează: Yesterday I ___ to the park.",
      choices: [
        { label: "go", correct: false }, { label: "went", correct: true }, { label: "gone", correct: false },
      ],
      feedback: "That’s it! «Went» este forma de trecut a verbului «go».",
    },
  },
  {
    id: "digital", name: "Digital & AI", role: "Navigator digital", icon: "🤖", color: "#9b4dcc", soft: "#f7eaff",
    tagline: "Folosește tehnologia atent și inteligent.",
    question: {
      prompt: "Un chatbot îți dă un fapt surprinzător. Care este primul pas bun?",
      choices: [
        { label: "Îl copiez, fiindcă AI nu greșește", correct: false },
        { label: "Îl verific în două surse credibile", correct: true },
        { label: "Îl trimit imediat tuturor", correct: false },
      ],
      feedback: "Corect: AI poate greși. Verificăm autorul, data și surse independente.",
    },
  },
  {
    id: "creative", name: "Creativitate", role: "Inventator de soluții", icon: "💡", color: "#d65e12", soft: "#fff0e4",
    tagline: "Imaginează, testează și îmbunătățește.",
    question: {
      prompt: "Curtea școlii se încălzește vara. Care set conține idei cu adevărat diferite?",
      choices: [
        { label: "Un copac, doi copaci, trei copaci", correct: false },
        { label: "Umbrire, suprafață deschisă la culoare, program în ore răcoroase", correct: true },
        { label: "Un afiș mare, un afiș mic, un afiș verde", correct: false },
      ],
      feedback: "Da: ideile vin din categorii diferite, deci ai mai multe căi de testat.",
    },
  },
];

const defaultProgress: ProgressState = { xp: 120, completed: ["reading", "science"], attempts: [
  { domain: "reading", score: 78, date: "2026-08-08" },
  { domain: "science", score: 84, date: "2026-08-10" },
] };

function levelFromXp(xp: number) { return Math.floor(xp / 100) + 1; }
function scoreLabel(score?: number) {
  if (score === undefined) return "Neexplorat";
  if (score >= 85) return "Avansat";
  if (score >= 70) return "Sigur";
  if (score >= 50) return "În dezvoltare";
  return "De consolidat";
}

export default function Home() {
  const [view, setView] = useState<View>("home");
  const [progress, setProgress] = useState<ProgressState>(defaultProgress);
  const [active, setActive] = useState<Domain | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("nor-quest-progress-v1");
    if (saved) {
      try { setProgress(JSON.parse(saved)); } catch { /* use demo state */ }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("nor-quest-progress-v1", JSON.stringify(progress));
  }, [progress, hydrated]);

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

  function beginMission(domain: Domain) {
    setActive(domain); setSelected(null); setAnswered(false);
  }

  function checkAnswer() {
    if (selected === null || !active) return;
    setAnswered(true);
  }

  function finishMission() {
    if (!active || selected === null) return;
    const correct = active.question.choices[selected].correct;
    const score = correct ? 88 : 58;
    setProgress((old) => ({
      xp: old.xp + 20,
      completed: old.completed.includes(active.id) ? old.completed : [...old.completed, active.id],
      attempts: [...old.attempts, { domain: active.id, score, date: new Date().toISOString().slice(0, 10) }],
      baselineDate: old.baselineDate ?? new Date().toISOString().slice(0, 10),
    }));
    setActive(null); setView("progress");
  }

  function resetDemo() {
    localStorage.removeItem("nor-quest-progress-v1");
    setProgress({ xp: 0, completed: [], attempts: [] });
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
          <button className={view === "progress" ? "active" : ""} onClick={() => setView("progress")}>Progres</button>
        </nav>
        <div className="player-strip" aria-label={`Nivel ${levelFromXp(progress.xp)}, ${progress.xp} XP`}>
          <span className="avatar">NO</span>
          <span><small>NIVEL {levelFromXp(progress.xp)}</small><strong>{progress.xp} XP</strong></span>
        </div>
      </header>

      {view === "home" && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">BUN VENIT ÎNAPOI, EXPLORATORULE</span>
              <h1>Mintea ta are multe<br/><em>superputeri.</em></h1>
              <p>Descoperă ce îți iese deja grozav și antrenează o abilitate nouă, pas cu pas.</p>
              <button className="primary big" onClick={() => beginMission(nextDomain)}>Pornește misiunea de azi <span>→</span></button>
              <span className="time-note">⏱ Aproximativ 8 minute · poți opri oricând</span>
            </div>
            <div className="hero-world" aria-label="Planetă stilizată cu traseul misiunilor">
              <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="planet"><span>🚀</span><b>{explored}/8</b><small>zone explorate</small></div>
              <span className="satellite s1">★</span><span className="satellite s2">✦</span><span className="satellite s3">●</span>
            </div>
          </section>

          <section className="content-section">
            <div className="section-heading"><div><span className="eyebrow">HARTA TA</span><h2>Explorează cele 8 lumi</h2></div><button className="text-button" onClick={() => setView("missions")}>Vezi toate misiunile →</button></div>
            <div className="domain-grid">
              {domains.map((domain) => {
                const score = latestScores.get(domain.id);
                return <button key={domain.id} className="domain-card" style={{"--accent":domain.color,"--soft":domain.soft} as React.CSSProperties} onClick={() => beginMission(domain)}>
                  <span className="domain-icon">{domain.icon}</span>
                  <span className="domain-copy"><small>{domain.role}</small><strong>{domain.name}</strong><span>{domain.tagline}</span></span>
                  <span className="domain-status">{score !== undefined ? `${score}%` : "NOU"}</span>
                </button>;
              })}
            </div>
          </section>

          <section className="weekly-card">
            <div><span className="eyebrow">PROVOCAREA SĂPTĂMÂNII</span><h2>Construiește un adăpost pentru un cub de gheață</h2><p>Ai 30 de minute și materiale din casă. Ce păstrează gheața cel mai mult timp?</p></div>
            <div className="challenge-reward"><b>+40</b><span>XP pentru jurnalul experimentului</span><button onClick={() => beginMission(domains[3])}>Accept misiunea</button></div>
          </section>
        </>
      )}

      {view === "missions" && (
        <section className="page-section">
          <span className="eyebrow">ALEGE-ȚI AVENTURA</span>
          <h1>Misiuni scurte, puteri reale.</h1>
          <p className="lead">Încheie câte una sau două misiuni pe săptămână. XP-ul vine din încercare și reflecție, nu doar din răspunsuri perfecte.</p>
          <div className="mission-list">
            {domains.map((d, index) => <article className="mission-row" key={d.id} style={{"--accent":d.color,"--soft":d.soft} as React.CSSProperties}>
              <span className="mission-number">{String(index + 1).padStart(2,"0")}</span><span className="domain-icon">{d.icon}</span>
              <div><small>{d.role}</small><h3>{d.name}</h3><p>{d.tagline}</p></div>
              <span className="mission-meta">8 min<br/><b>+20 XP</b></span>
              <button onClick={() => beginMission(d)}>{progress.completed.includes(d.id) ? "Reia" : "Începe"}</button>
            </article>)}
          </div>
        </section>
      )}

      {view === "progress" && (
        <section className="page-section">
          <span className="eyebrow">PROFILUL TĂU</span><h1>Nu un scor. O constelație.</h1>
          <p className="lead">Fiecare abilitate crește în ritmul ei. Căutăm direcția următorului pas, nu perfecțiunea.</p>
          <div className="progress-summary">
            <div><small>LUMI EXPLORATE</small><b>{explored}<span>/8</span></b></div>
            <div><small>XP CÂȘTIGAT</small><b>{progress.xp}</b></div>
            <div><small>MEDIE ORIENTATIVĂ</small><b>{average || "—"}<span>{average ? "%" : ""}</span></b></div>
            <div><small>URMĂTORUL PAS</small><strong>{nextDomain.name}</strong></div>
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
            <article className="parent-card"><small>RITM BLÂND</small><h2>1 + 1, nu 8 deodată</h2><p>O zonă principală, una secundară ușoară. Reevaluare cu o formă echivalentă după 12 săptămâni.</p></article>
            <article className="parent-card"><small>URMĂTOAREA EVALUARE</small><h2>{progress.baselineDate ? "în 12 săptămâni" : "după prima rundă"}</h2><p>Mini-verificări la 4 săptămâni; fără repetarea acelorași itemi, fără cronometru ca obiectiv.</p></article>
          </div>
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

      <footer><span>Nor Quest · făcut pentru progres real</span><button onClick={() => setView("parent")}>Zona părintelui 🔒</button></footer>

      {active && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="mission-title">
          <section className="mission-modal" style={{"--accent":active.color,"--soft":active.soft} as React.CSSProperties}>
            <button className="close" onClick={() => setActive(null)} aria-label="Închide">×</button>
            <div className="mission-top"><span className="domain-icon">{active.icon}</span><div><small>MISIUNE RAPIDĂ · {active.role}</small><h2 id="mission-title">{active.name}</h2></div><span className="xp-pill">+20 XP</span></div>
            <div className="mini-progress"><i/><span>1 din 1</span></div>
            <h3 className="question">{active.question.prompt}</h3>
            <div className="choices">
              {active.question.choices.map((choice, i) => <button key={choice.label} disabled={answered} className={`${selected===i ? "selected" : ""} ${answered ? (choice.correct ? "correct" : selected===i ? "wrong" : "") : ""}`} onClick={() => setSelected(i)}><span>{String.fromCharCode(65+i)}</span>{choice.label}</button>)}
            </div>
            {answered ? <div className={`feedback ${active.question.choices[selected!].correct ? "good" : "try"}`}><b>{active.question.choices[selected!].correct ? "Excelent raționat!" : "Bună încercare — iată indiciul."}</b><p>{active.question.feedback}</p></div> : <div className="thinking-tip">💭 Poți explica în minte de ce ai ales răspunsul?</div>}
            <button className="primary modal-action" disabled={selected===null} onClick={answered ? finishMission : checkAnswer}>{answered ? "Încheie misiunea" : "Verifică răspunsul"}</button>
            <small className="reward-rule">Primești XP pentru că termini misiunea, indiferent de răspuns.</small>
          </section>
        </div>
      )}
    </main>
  );
}
