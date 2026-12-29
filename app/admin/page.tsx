"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { classLabel, type Account, type Credential, type Directory, type SchoolClass, type Session } from "../school-types";
import "./admin.css";

type Payload = Record<string, unknown>;
type Submit = (payload: Payload) => Promise<boolean>;
const roleLabels = { admin: "Administrator", teacher: "Cadru didactic", student: "Elev" };

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="school-field"><span>{label}</span>{children}</label>; }
function Form({ action, submit, children, extra = {}, label, busy }: { action: string; submit: Submit; children: ReactNode; extra?: Payload; label: string; busy: boolean }) {
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await submit({ ...Object.fromEntries(new FormData(form)), ...extra, action })) form.reset();
  }
  return <form className="school-form" onSubmit={onSubmit}>{children}<button className="school-btn primary-action" disabled={busy} type="submit">{label}</button></form>;
}
function Empty({ children }: { children: ReactNode }) { return <p className="school-empty">{children}</p>; }
function schoolYear() { const now = new Date(); const year = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear()-1; return `${year}-${year+1}`; }
function AccountFields() { return <><Field label="Nume afișat"><input name="displayName" required maxLength={120} autoComplete="off" /></Field><Field label="Nume de utilizator"><input name="username" required minLength={3} maxLength={40} pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,39}" autoComplete="off" placeholder="prenume.nume" /></Field></>; }
function AccountRow({ account, busy, submit }: { account: Account; busy: boolean; submit?: Submit }) {
  return <div className="school-account-row"><div className="account-avatar" aria-hidden="true">{account.displayName.slice(0,1).toUpperCase()}</div><div className="account-info"><strong>{account.displayName}</strong>{account.username && <small>{account.username}</small>}</div><span className={`account-status ${account.active ? "" : "inactive"}`}>{account.active ? "Activ" : "Inactiv"}</span>{submit && <details className="account-actions"><summary>Gestionează</summary><div className="account-menu"><Form action="renameAccount" submit={submit} extra={{id:account.id}} label="Salvează numele" busy={busy}><Field label="Nume afișat"><input name="displayName" defaultValue={account.displayName} required maxLength={120}/></Field></Form><button disabled={busy} className="school-btn secondary-action" onClick={()=>{if(confirm("Generezi o parolă temporară nouă? Sesiunile curente vor fi închise.")) void submit({action:"resetPassword",id:account.id});}}>Resetează parola</button><button disabled={busy} className="school-btn secondary-action" onClick={()=>{if(confirm(account.active ? "Dezactivezi acest cont? Sesiunile vor fi închise." : "Reactivezi acest cont?")) void submit({action:"setAccountActive",id:account.id,active:!account.active});}}>{account.active ? "Dezactivează contul" : "Reactivează contul"}</button></div></details>}</div>;
}
function ClassList({ classes, selected, select }: { classes: SchoolClass[]; selected?: string; select: (id:string)=>void }) {
  return <div className="school-list">{classes.length ? classes.map(c=><button key={c.id} className={`school-list-item ${selected===c.id?"selected":""}`} onClick={()=>select(c.id)}><strong>{classLabel(c)}</strong><small>{c.schoolYear}</small></button>) : <Empty>Nu există clase încă.</Empty>}</div>;
}
function AdminDirectory({ data, submit, busy }: { data: Directory; submit: Submit; busy: boolean }) {
  const [schoolId,setSchoolId] = useState("");
  const [classId,setClassId] = useState("");
  const [tab,setTab] = useState<"class"|"teachers"|"students">("class");
  const [kind,setKind] = useState("owner");
  const school = data.schools.find(s=>s.id===schoolId) ?? data.schools[0];
  const classes = data.classes.filter(c=>c.schoolId===school?.id);
  const selectedClass = classes.find(c=>c.id===classId) ?? classes[0];
  const teachers = data.accounts.filter(a=>a.schoolId===school?.id && a.role==="teacher");
  const students = data.accounts.filter(a=>a.schoolId===school?.id && a.role==="student");
  const assignments = data.assignments.filter(a=>a.classId===selectedClass?.id);
  const enrolled = students.filter(s=>data.enrollments.some(e=>e.studentId===s.id && e.classId===selectedClass?.id));
  const owner = assignments.find(a=>a.kind==="owner");
  return <div className="school-admin-grid">
    <aside className="school-sidebar">
      <section className="school-panel"><div className="school-section-heading"><h2>Școli</h2><span>{data.schools.length}</span></div>
        <div className="school-list">{data.schools.map(s=><button className={`school-list-item ${school?.id===s.id?"selected":""}`} key={s.id} onClick={()=>{setSchoolId(s.id);setClassId("");setTab("class");}}><strong>{s.name}</strong>{s.city&&<small>{s.city}</small>}</button>)}</div>
        <details className="school-disclosure" open={!data.schools.length}><summary>+ Școală nouă</summary><Form action="saveSchool" submit={submit} label="Creează școala" busy={busy}><Field label="Denumire"><input name="name" required maxLength={120} placeholder="Școala Gimnazială..." /></Field><Field label="Localitate"><input name="city" maxLength={80}/></Field></Form></details>
      </section>
      {school&&<section className="school-panel"><div className="school-section-heading"><h2>Clase</h2><span>{classes.length}</span></div><ClassList classes={classes} selected={selectedClass?.id} select={id=>{setClassId(id);setTab("class");}}/><details className="school-disclosure" open={!classes.length}><summary>+ Clasă nouă</summary><Form action="createClass" submit={submit} label="Creează clasa" extra={{schoolId:school.id}} busy={busy}><Field label="An școlar"><input name="schoolYear" defaultValue={schoolYear()} pattern="20[0-9]{2}-20[0-9]{2}" required /></Field><div className="school-form-inline"><Field label="Nivel"><select name="grade">{Array.from({length:13},(_,i)=><option value={i} key={i}>{i===0?"Pregătitoare":i}</option>)}</select></Field><Field label="Secție"><input name="section" required defaultValue="A" maxLength={12}/></Field></div></Form></details></section>}
    </aside>
    <main className="school-main">
      {!school ? <section className="school-panel school-welcome"><h2>Începe cu o școală</h2><p>Adaugă o școală, creează clasele și apoi conturile cadrelor didactice și ale elevilor.</p></section> : <>
        <section className="school-overview"><div><p>{school.city || "Școală"}</p><h2>{school.name}</h2></div><div className="school-stats"><div><strong>{classes.length}</strong><small>Clase</small></div><div><strong>{teachers.length}</strong><small>Cadre didactice</small></div><div><strong>{students.length}</strong><small>Elevi</small></div></div></section>
        <details className="school-disclosure edit-school"><summary>Editează școala</summary><Form key={school.id} action="saveSchool" extra={{id:school.id}} submit={submit} label="Salvează" busy={busy}><Field label="Denumire"><input name="name" defaultValue={school.name} required maxLength={120}/></Field><Field label="Localitate"><input name="city" defaultValue={school.city} maxLength={80}/></Field></Form></details>
        <nav className="school-tabs" aria-label="Administrare școală">{([["class","Clasă"],["teachers","Cadre didactice"],["students","Elevi"]] as const).map(([k,label])=><button key={k} className={tab===k?"selected":""} onClick={()=>setTab(k)}>{label}</button>)}</nav>
        {tab==="class" && (!selectedClass ? <section className="school-panel"><Empty>Creează o clasă pentru a-i aloca profesori și elevi.</Empty></section>:<>
          <section className="school-panel"><div className="school-section-heading"><div><h2>{classLabel(selectedClass)}</h2><p>{selectedClass.schoolYear}</p></div><span>{enrolled.length} elevi</span></div><h3>Cadre didactice alocate</h3>
            {assignments.length ? assignments.map(a=>{const teacher=teachers.find(t=>t.id===a.teacherId);return <div className="school-assignment" key={a.id}><div><strong>{teacher?.displayName??"Cont indisponibil"}</strong><small>{a.kind==="owner"?"Responsabilul clasei":a.subject}{teacher&&!teacher.active?" · Inactiv":""}</small></div><button className="school-btn secondary-action" disabled={busy} onClick={()=>{if(confirm("Elimini această alocare din clasă? Contul rămâne activ."))void submit({action:"removeAssignment",id:a.id});}}>Elimină</button></div>}) : <Empty>Nu există cadre didactice alocate.</Empty>}
            <details className="school-disclosure"><summary>+ Alocă un cadru didactic</summary>{teachers.some(t=>t.active)?<Form action="assignTeacher" submit={submit} label="Alocă profesorul" extra={{classId:selectedClass.id,kind:owner?"subject":kind}} busy={busy}><Field label="Cadru didactic"><select name="teacherId" required>{teachers.filter(t=>t.active).map(t=><option key={t.id} value={t.id}>{t.displayName}</option>)}</select></Field><Field label="Rol în clasă"><select value={owner?"subject":kind} onChange={e=>setKind(e.target.value)}>{!owner&&<option value="owner">Învățător / diriginte (responsabil)</option>}<option value="subject">Profesor de materie</option></select></Field>{(owner||kind==="subject")&&<Field label="Materia"><input name="subject" required placeholder="Matematică" maxLength={80}/></Field>}</Form>:<p className="school-empty">Creează întâi un cont de cadru didactic în fila Cadre didactice.</p>}</details>
          </section>
          <section className="school-panel"><div className="school-section-heading"><h2>Elevii clasei</h2><span>{enrolled.length}</span></div>{enrolled.length?enrolled.map(a=><AccountRow key={a.id} account={a} busy={busy} submit={submit}/>):<Empty>Clasa nu are elevi înscriși.</Empty>}
            <details className="school-disclosure"><summary>+ Cont de elev nou</summary><Form action="createAccount" submit={submit} label="Creează și înscrie elevul" busy={busy} extra={{role:"student",schoolId:school.id,classId:selectedClass.id}}><AccountFields/></Form></details>
            <details className="school-disclosure"><summary>Înscrie sau mută un elev existent</summary>{students.some(s=>s.active&&!enrolled.some(e=>e.id===s.id))?<Form action="enrollStudent" submit={submit} label="Înscrie în această clasă" busy={busy} extra={{classId:selectedClass.id}}><Field label="Elev"><select name="studentId" required>{students.filter(s=>s.active&&!enrolled.some(e=>e.id===s.id)).map(s=><option key={s.id} value={s.id}>{s.displayName} ({s.username})</option>)}</select></Field><p className="school-help">Dacă elevul are deja o clasă în {selectedClass.schoolYear}, aceasta va fi înlocuită.</p></Form>:<Empty>Nu există alți elevi activi în școală.</Empty>}</details>
          </section></>)}
        {tab==="teachers"&&<section className="school-panel"><div className="school-section-heading"><h2>Cadre didactice</h2><span>{teachers.length}</span></div>{teachers.length?teachers.map(a=><AccountRow key={a.id} account={a} busy={busy} submit={submit}/>):<Empty>Nu există conturi de cadre didactice.</Empty>}<details className="school-disclosure" open={!teachers.length}><summary>+ Cont nou</summary><Form action="createAccount" submit={submit} label="Creează contul" busy={busy} extra={{role:"teacher",schoolId:school.id}}><AccountFields/></Form></details></section>}
        {tab==="students"&&<section className="school-panel"><div className="school-section-heading"><h2>Elevii școlii</h2><span>{students.length}</span></div>{students.length?students.map(a=><div key={a.id}><AccountRow account={a} busy={busy} submit={submit}/><p className="school-enrollment-note">{data.enrollments.filter(e=>e.studentId===a.id).map(e=>{const c=classes.find(c=>c.id===e.classId);return c?`${classLabel(c)} · ${c.schoolYear}`:"";}).filter(Boolean).join(" / ")||"Neînscris"}</p></div>):<Empty>Nu există conturi de elevi.</Empty>}<p className="school-help">Pentru un elev nou, deschide clasa lui și creează contul acolo.</p></section>}
      </>}
    </main>
  </div>;
}
function SchoolPortal({ account, data }: { account: Account; data: Directory }) {
  const [classId,setClassId] = useState("");
  const selectedClass = data.classes.find(c=>c.id===classId)??data.classes[0];
  const assignments = data.assignments.filter(a=>a.classId===selectedClass?.id);
  const students = data.accounts.filter(a=>data.enrollments.some(e=>e.studentId===a.id&&e.classId===selectedClass?.id));
  return <div className="school-admin-grid"><aside className="school-sidebar"><section className="school-panel"><h2>{data.schools[0]?.name??"Școala mea"}</h2><ClassList classes={data.classes} selected={selectedClass?.id} select={setClassId}/></section></aside><main className="school-main"><section className="school-panel"><h2>{selectedClass?classLabel(selectedClass):"Nicio clasă alocată"}</h2>{selectedClass&&<p>{selectedClass.schoolYear}</p>}{account.role==="teacher"&&selectedClass&&<><p>{assignments.map(a=>a.kind==="owner"?"Responsabilul clasei":a.subject).join(" · ")}</p><h3>Elevii clasei</h3>{students.length?students.map(a=><AccountRow key={a.id} account={a} busy={false}/>):<Empty>Nu există elevi în clasă.</Empty>}</>}{account.role==="student"&&<p>Contul tău este pregătit. Progresul misiunilor va fi conectat într-o etapă următoare; nu este încă salvat în acest cont.</p>}</section></main></div>;
}
export default function Administration() {
  const [session,setSession] = useState<Session|null>(null);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [busy,setBusy] = useState(false);
  const [credential,setCredential] = useState<Credential|null>(null);
  const [showSetup,setShowSetup] = useState(false);
  async function refresh() {
    const response = await fetch("/api/school",{cache:"no-store"});
    const result = await response.json() as Session & { error?: string };
    if(!response.ok) throw new Error(result.error||"Nu s-a putut încărca administrarea.");
    setSession(result);
  }
  useEffect(()=>{void refresh().catch(e=>setError(e.message));},[]);
  const submit: Submit = async payload=>{
    if(busy) return false;
    setBusy(true);setError("");setSuccess("");
    try {
      const response=await fetch("/api/school",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json() as {error?:string;credential?:Credential};
      if(!response.ok) throw new Error(result.error||"Operațiunea nu a reușit.");
      if(result.credential) setCredential(result.credential);
      if(payload.action==="logout"){setCredential(null);setShowSetup(false);}
      await refresh();
      setSuccess(payload.action==="login"||payload.action==="logout"?"":"Modificarea a fost salvată.");
      return true;
    } catch(e){setError(e instanceof Error?e.message:"Nu s-a putut conecta la server.");return false;}
    finally{setBusy(false);}
  };
  return <div className="school-admin"><header className="school-header"><a className="brand" href="/"><span className="brand-mark">N</span><span><strong>NOR QUEST</strong><small>Academia curiozității</small></span></a><span className="school-header-label">{session?.account?roleLabels[session.account.role]:"Acces cont"}</span>{session?.account&&<button className="school-btn secondary-action" disabled={busy} onClick={()=>void submit({action:"logout"})}>Ieși din cont</button>}</header>
    <div className="school-container"><div className="school-title"><h1>{session?.account?.role==="admin"?"Administrare":session?.account?.role==="teacher"?"Clasele mele":session?.account?.role==="student"?"Contul meu":"Intră în cont"}</h1>{session?.account&&<p>{session.account.displayName}</p>}</div>
      {error&&<div className="school-notice error" role="alert">{error}</div>}{success&&<div className="school-notice success" role="status">{success}</div>}
      {credential&&<section className="school-credential" role="status"><h2>Date de acces temporare</h2><p>Transmite-le în mod privat titularului contului. Parola nu va mai fi afișată după închidere și trebuie schimbată la prima conectare.</p><div><strong>Utilizator:</strong> <code>{credential.username}</code></div><div><strong>Parolă:</strong> <code>{credential.password}</code></div><button className="school-btn primary-action" onClick={async()=>{try{await navigator.clipboard.writeText(`Utilizator: ${credential.username}\nParolă: ${credential.password}`);setSuccess("Datele de acces au fost copiate.");}catch{setError("Selectează și copiază manual datele de acces.");}}}>Copiază datele</button><button className="school-btn secondary-action" onClick={()=>setCredential(null)}>Închide</button></section>}
      {!session&&!error&&<p>Se încarcă…</p>}
      {session&&!session.account&&<section className="school-panel school-auth-panel">{showSetup&&session.setupAvailable?<><h2>Primul administrator</h2><Form action="setup" submit={submit} busy={busy} label="Creează administratorul"><Field label="Cod de configurare"><input name="setupToken" type="password" required autoComplete="off"/></Field><AccountFields/><Field label="Parolă (minimum 14 caractere)"><input name="password" type="password" minLength={14} maxLength={128} required autoComplete="new-password"/></Field></Form><button className="school-btn secondary-action" onClick={()=>setShowSetup(false)}>Înapoi la autentificare</button></>:<><h2>Autentificare</h2><Form action="login" submit={submit} busy={busy} label="Intră în cont"><Field label="Utilizator"><input name="username" required autoComplete="username"/></Field><Field label="Parolă"><input name="password" type="password" required autoComplete="current-password"/></Field></Form>{session.setupAvailable&&<button className="school-btn secondary-action" onClick={()=>setShowSetup(true)}>Configurează primul administrator</button>}</>}</section>}
      {session?.account?.mustChangePassword ? <section className="school-panel school-auth-panel"><h2>Alege parola ta</h2><p>Schimbă parola temporară pentru a continua.</p><Form action="changePassword" submit={submit} busy={busy} label="Salvează parola"><Field label="Parola temporară"><input name="oldPassword" type="password" required autoComplete="current-password"/></Field><Field label="Parola nouă (minimum 12 caractere)"><input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password"/></Field></Form></section> : session?.account&&session.data ? session.account.role==="admin"?<AdminDirectory data={session.data} submit={submit} busy={busy}/>:<SchoolPortal account={session.account} data={session.data}/> : null}
    </div>
  </div>;
}
