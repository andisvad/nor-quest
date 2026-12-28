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

Workflow-ul GitHub verifică sursa. Publicarea aplicației se face separat.

## Publicare pe norquest.svad.studio

În cPanel, `Git Version Control` urmărește branch-ul `main` în `repositories/nor-quest`. După merge, deschide `Manage → Pull or Deploy`, apasă `Update from Remote`, apoi `Deploy HEAD Commit`. Fișierul `.cpanel.yml` instalează dependențele, rulează testele, construiește aplicația pentru Node.js și cere repornirea Passenger.

În Application Manager, domeniul este `norquest.svad.studio`, calea aplicației este `repositories/nor-quest`, mediul este Production, iar Passenger pornește `app.js`. Serverul trebuie să pună la dispoziție Node.js 22.13 sau mai nou. Build-ul pentru ChatGPT Sites rămâne disponibil prin `pnpm build`.
