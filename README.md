# Lifebar

Aplicație web instalabilă pe telefon (PWA): trei inele, Health, Stamina și Focus, care cresc din sport, mâncat sănătos, meditație și ordine. Are conturi, clasament comun și locuri de meditație cu poze, văzute de toți.

- **Site:** GitHub Pages, gratuit, fără domeniu: `https://mihnar.github.io/lifebar/`
- **Conturi, clasament, locuri, poze:** Supabase, plan gratuit

## Fișiere

| Fișier | Ce face |
| --- | --- |
| `index.html` | ecranele și stilul |
| `app.js` | logica: puncte, niveluri, conturi, clasament, locuri |
| `config.js` | adresa și cheia publică Supabase |
| `sw.js`, `manifest.webmanifest`, `icons/` | instalarea pe telefon și pornirea fără internet |
| `privacy.html` | politica de confidențialitate (completează câmpurile galbene) |
| `terms.html`, `delete-account.html` | regulile comunității și pașii de ștergere a contului (cerute de Google Play) |
| `google-play/` | textele, imaginile și pașii pentru publicarea în Google Play |
| `supabase/schema.sql` | tabelele și regulile de acces din baza de date |

## Pasul 1: Supabase (cam 5 minute)

1. Intră pe https://supabase.com, fă-ți cont și apasă **New project**. Alege regiunea **Frankfurt (eu-central-1)**, ca datele să rămână în UE. Parola bazei de date păstreaz-o pentru tine.
2. Mergi la **SQL Editor → New query**, lipește tot conținutul din `supabase/schema.sql` și apasă **Run**.
3. Mergi la **Authentication → Sign In / Providers → Email**:
   - Ca oamenii să poată intra imediat, oprește **Confirm email**. Serverul de email inclus în Supabase trimite doar câteva emailuri pe oră.
   - Mai târziu, când ai mulți utilizatori, pornește-l din nou și leagă un serviciu de email (de exemplu Resend, are plan gratuit) din **Authentication → Emails → SMTP Settings**.
4. Mergi la **Authentication → URL Configuration**:
   - **Site URL:** `https://mihnar.github.io/lifebar/`
   - La **Redirect URLs** adaugă același link.
5. Mergi la **Project Settings → API** și copiază **Project URL** și cheia **anon public** în `config.js`.
   - Cheia **service_role** nu se pune niciodată în site și nu se trimite nimănui.

## Pasul 2: GitHub Pages

1. Pui fișierele într-un repo public numit `lifebar`.
2. În **Settings → Pages**, la **Source** alegi **Deploy from a branch**, apoi `main` și `/ (root)`.
3. După un minut site-ul e live la `https://mihnar.github.io/lifebar/`.

La fiecare schimbare urcată pe GitHub, site-ul se actualizează singur. Mărește numărul din `CACHE` în `sw.js` (de exemplu `lifebar-v2`), ca telefoanele să ia varianta nouă.

## Pasul 3: reclame (mai târziu)

1. Cumpără un domeniu, cam 10–15 € pe an. AdSense aprobă de obicei doar site-uri pe domeniu propriu, nu pe adrese gratuite gen `github.io`.
2. Când apar reclamele, mută site-ul pe **Cloudflare Pages**: e gratuit, permite folosire comercială și se leagă direct la același repo GitHub. Planul gratuit GitHub Pages nu e gândit pentru site-uri comerciale.
3. Leagă domeniul în Cloudflare Pages și schimbă **Site URL** din Supabase pe domeniul nou.
4. Cere aprobarea în Google AdSense și pune scriptul primit în `index.html`, unde e comentariul despre reclame.
5. Pentru utilizatorii din UE ai nevoie de un banner de consimțământ certificat de Google. AdSense are unul inclus, în **Privacy & messaging**.
6. Datele despre sănătate (greutate, activitate) nu se trimit niciodată rețelelor de reclame.

## Moderare

- Locurile raportate apar în Supabase, în **Table Editor → reports**.
- Cine raportează un loc nu mai vede locurile acelei persoane (le poate reafișa din pagina Spots).
- Cererile de ștergere primite pe email le rezolvi din **Authentication → Users** (ștergi utilizatorul), apoi pozele lui din **Storage → spots**.
- Ca să ștergi un loc, deschide **Table Editor → spots**, șterge rândul, apoi șterge poza din **Storage → spots**.

## Limite cunoscute

- Pașii se scriu de mână. Citirea automată din Apple Health și Health Connect cere o aplicație în magazine (următorul pas: împachetare cu Capacitor).
- Punctele se calculează pe telefon, deci cine se pricepe la programare poate trișa în clasament. Pentru început e acceptabil; mai târziu, calculul se poate muta pe server.
- Clasamentul săptămânal se calculează din primii 200 de jucători după punctele totale.
