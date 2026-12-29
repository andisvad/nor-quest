# Nor Quest — Academia curiozității

Aplicație educațională în limba română pentru copii de 10–12 ani. Include misiuni pe domenii, explicații pentru răspunsuri, provocări și ranguri bazate pe XP.

## Pornire locală

Aveți nevoie de Node.js 24 și pnpm 11.25.0.

```bash
git clone https://github.com/andisvad/nor-quest.git
cd nor-quest
pnpm install --frozen-lockfile
pnpm dev
```

Deschideți adresa afișată în terminal. Pentru verificări înainte de un pull request:

```bash
pnpm test
pnpm build
```

## Unde lucrăm

- `app/page.tsx` — navigare, misiuni, XP, ranguri și salvarea progresului.
- `app/question-bank-extra.ts` și `app/question-metadata.ts` — întrebări suplimentare, abilități și dificultate.
- `app/logic-clarity.ts` și `app/science-explanations.ts` — explicații extinse.
- `app/globals.css` și `public/` — stiluri și ilustrații.

Progresul și răspunsurile sunt salvate în browser, separat pe fiecare dispozitiv și adresă. Pentru verificări folosiți date fictive. La editarea misiunilor, păstrați ID-urile și ordinea variantelor pentru întrebările deja publicate, ca răspunsurile salvate să rămână asociate corect.

## Lucru în echipă

Porniți de la `main` actualizat și creați un branch pentru fiecare schimbare:

```bash
git switch main
git pull --ff-only
git switch -c feature/nume-scurt
```

După verificările locale, faceți commit, trimiteți branch-ul și deschideți un pull request către `main`. Descrieți ce se schimbă și cum ați verificat. Celălalt colaborator face review înainte de merge.

Publicarea pe ChatGPT Sites sau pe serverul Node.js se face separat de merge. Workflow-ul GitHub verifică sursa și nu publică aplicația.

## Administrare școli și conturi

Directorul administrativ se află la `/admin`. Folosește baza D1, separată de progresul local al jocului. Modelul este școală → clasă pe an școlar → alocări de cadre didactice și înscrieri de elevi.

### Prima utilizare locală

1. Rulează `pnpm db:migrate:local` pentru a aplica migrările D1 locale.
2. Creează fișierul local ignorat de Git `.dev.vars`, cu un token aleatoriu de cel puțin 32 de caractere, sub cheia `NOR_QUEST_SETUP_TOKEN`. De exemplu, pentru un proiect fără acest fișier: `(umask 077; printf 'NOR_QUEST_SETUP_TOKEN=%s\n' "$(openssl rand -hex 32)" > .dev.vars)`. Nu publica tokenul și nu suprascrie un fișier de secrete existent.
3. Pornește aplicația și accesează `/admin`. Alege „Configurează primul administrator”, introdu tokenul și stabilește un nume de utilizator și o parolă proprie.
4. Adaugă școli, clase, conturi și alocări. Parolele temporare generate sunt afișate o singură dată în interfață; titularul trebuie să le schimbe la prima autentificare.

Un profesor poate avea mai multe clase sau materii în școala sa. Fiecare clasă poate avea cel mult un responsabil (învățător/diriginte); un elev are cel mult o clasă în fiecare an școlar. Mutarea în altă clasă din același an se face prin înscriere, fără a șterge istoricul celorlalți ani. Conturile pot fi dezactivate/reactivate, iar resetarea parolei și dezactivarea revocă sesiunile. În versiunea actuală modificările sunt rezervate administratorului; profesorul vede doar clasele alocate, iar elevul numai propriile înscrieri.

Nu introduce date reale ale elevilor într-o publicare de test. Înainte de publicare trebuie configurate baza de date de producție (D1 sau SQLite pe Node.js), migrările și secretul de configurare pe platforma de hosting; trebuie verificată autentificarea pe domeniul HTTPS și revizuite politicile de acces, backup și confidențialitate. Conturile și progresul existent din browser nu sunt încă sincronizate. Nu se migrează automat progresul demo către niciun elev.

## Publicare pe Spațiul.ro (cPanel / Node.js)

Pentru această variantă nu este necesar un serviciu Cloudflare. Aplicația folosește
SQLite persistent, cu migrări aplicate la prima utilizare. Păstrează aplicația, baza
de date și repository-ul în directoare private, în afara document root.

1. Verifică disponibilitatea Node.js 24, pnpm 11.25.0 (sau Corepack), Git și
   Passenger pentru contul de hosting.
2. Clonează repository-ul într-un director privat, de exemplu `~/repositories/nor-quest`.
   Pentru un repository privat, configurează o cheie de deploy GitHub cu acces doar
   de citire. Nu folosi parole sau tokenuri în URL-ul repository-ului.
3. Din directorul repository-ului, rulează `bash scripts/deploy-cpanel.sh`.
   Scriptul instalează dependențele, verifică testele, compilează aplicația pentru Node.js
   și solicită repornirea Passenger. `.cpanel.yml` permite și deploy manual din
   Git Version Control, dacă mediul de execuție cPanel oferă versiunea corectă de Node.js.
4. În Application Manager: nume Nor Quest, domeniu `norquest.svad.studio`, URL de bază
   `/`, cale relativă `repositories/nor-quest`, mediu Production. Startup file: `app.js`
   (implicit Passenger).
5. Configurează variabilele de mediu ale aplicației:
   - `NOR_QUEST_PUBLIC_ORIGIN=https://norquest.svad.studio`
   - `NOR_QUEST_DB_PATH=/home/UTILIZATOR_CPANEL/norquest-data/norquest.sqlite`
     (înlocuiește numele utilizatorului; calea trebuie să fie absolută).
   - `NOR_QUEST_SETUP_TOKEN` — secret nou, generat pe server cu `openssl rand -hex 32`.
     Nu îl trimite în GitHub, loguri sau conversații.
6. Verifică certificatul HTTPS, accesează `/admin`, configurează primul administrator,
   apoi elimină tokenul de configurare din mediul de producție și repornește aplicația.
   Testează doar cu școli și conturi fictive.
7. Pentru actualizări: adu commit-ul revizuit în repository-ul de pe server și rulează
   scriptul de deploy (sau Update from Remote + Deploy HEAD Commit din cPanel).
   Baza SQLite rămâne în directorul privat, independent de repository. Configurează backup
   SQLite consistent (nu copia doar fișierul principal în timp ce WAL este activ).

Pornire manuală după build, în afara Passenger: `pnpm start:node`. Serverul
ascultă implicit pe localhost:3000; poate primi `PORT` și `HOST` din mediu.
Progresul jocului rămâne local în browser, nu în SQLite.
