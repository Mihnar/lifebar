# Lifebar în Google Play: pașii

Ce e în folderul acesta:

- `store-listing.md`: numele, descrierile și unde pui fiecare imagine
- `forms.md`: răspunsurile pentru formularele din „App content”
- `icon-512.png`, `feature-graphic.png`, `screenshots/`: imaginile pentru magazin

Durata totală e de aproximativ 3–4 săptămâni, din cauza testului obligatoriu de 14 zile.

## 1. Înainte să începi

1. **Paginile legale** (`privacy.html`, `terms.html`, `delete-account.html`) sunt completate: operator Mihnar, contact mihnea.webdev@gmail.com, server în Frankfurt. Emailul acesta apare și ca adresă de contact în Google Play.
2. **Emailurile de confirmare (Supabase):** serverul de email inclus trimite doar câteva emailuri pe oră, iar la 12+ testeri care își fac cont unii nu vor primi emailul de confirmare. Alege una:
   - Supabase → **Authentication → Sign In / Providers → Email** → oprește **Confirm email**; sau
   - Supabase → **Authentication → Emails → SMTP Settings**, cu un serviciu de email propriu.
3. **Cont de test pentru Google:** fă în aplicație un cont cu un email separat. Emailul și parola le pui la „App access” (vezi `forms.md`).

## 2. Creezi aplicația

Play Console → **Create app**:

- App name: `Lifebar: Health Stamina Focus`
- Default language: English (United States)
- App or game: **App** · Free or paid: **Free**
- Bifezi declarațiile și apeși **Create app**.

## 3. Completezi „Set up your app”

În **Dashboard** apare lista „Set up your app”. Fiecare punct are răspunsul în `forms.md`, iar pagina din magazin e în `store-listing.md`.

## 4. Testul închis (obligatoriu, 14 zile)

1. **Test and release → Testing → Closed testing → Create track** (sau folosește „Alpha”).
2. **Testers:** fă o listă de emailuri (conturi Google) cu **cel puțin 12 oameni**. Pune 15–20, ca să rămână 12 chiar dacă unii renunță.
3. **Countries/regions:** alege țările (cel puțin România).
4. **Create new release → Upload** fișierul `.aab` (vezi secțiunea 7).
   - La prima urcare, Google te întreabă de **Play App Signing**: alege varianta recomandată, în care Google păstrează cheia de semnare. Cheia ta din `android-signing` devine „upload key”. Păstreaz-o în continuare.
5. **Release name** se completează singur. La „Release notes” scrie, de exemplu, `First test version.`
6. **Next → Save → Send for review.** Prima verificare durează de obicei câteva zile.
7. După aprobare, în **Testers** apare linkul **„Join on Android” / opt-in**. Îl trimiți testerilor. Ei apasă **Become a tester**, apoi instalează din Google Play.

**Important pentru test:**

- Cele 14 zile se numără de când **12 testeri** sunt înscriși **în același timp**. Dacă cineva iese și scazi sub 12, numărătoarea poate porni din nou.
- Cine are aplicația instalată de pe site (`lifebar.apk`) trebuie s-o **dezinstaleze o dată** înainte s-o ia din Google Play, pentru că Google o semnează cu altă cheie. Progresul rămâne dacă sunt logați cu contul.
- Google se uită dacă testerii chiar folosesc aplicația. Roagă-i s-o deschidă des și să-ți scrie ce nu merge.
- Când repari ceva, urci un `.aab` nou în același „Closed testing”. Testerii primesc actualizarea din Google Play.

## 5. Ceri acces la „Production”

După 14 zile, în **Dashboard** se activează **Apply for production**. Răspunzi la câteva întrebări despre test: cum ai găsit testerii, ce feedback ai primit, ce ai schimbat. Google răspunde de obicei în cel mult 7 zile.

## 6. Publici

1. **Test and release → Production → Create new release.** Alege același `.aab` din testul închis (din „Library”) sau unul mai nou.
2. **Countries/regions:** alege țările.
3. **Send for review.** După aprobare, aplicația apare în Google Play.
4. Trimite-i lui Claude linkul din Google Play (`https://play.google.com/store/apps/details?id=io.github.mihnar.lifebar`). El îl pune în `config.js`, la `playUrl`, iar site-ul trimite apoi oamenii în Google Play în loc de `lifebar.apk`.

## 7. De unde iei fișierul `.aab`

La fiecare urcare pe GitHub, se construiește automat:

1. Deschide **github.com/Mihnar/lifebar → Actions**.
2. Intră în ultima rulare verde.
3. Jos, la **Artifacts**, descarcă **lifebar-google-play-N** (N e numărul rulării).
4. Dezarhivează zip-ul. Înăuntru e `lifebar-N.aab`. Pe acela îl urci în Play Console.

Numărul versiunii e numărul rulării, deci fiecare rulare nouă are o versiune mai mare. Google nu acceptă de două ori același număr, așa că urci mereu un `.aab` dintr-o rulare mai nouă decât ultimul urcat. Fișierele rămân pe GitHub 90 de zile.

## 8. Reclamele (AdMob)

Până acum aplicația folosește reclamele de test ale Google. Ca să câștigi bani:

1. Fă cont la **admob.google.com** (cu același cont Google, ca să fie ușor de legat).
2. **Apps → Add app → Android**, apoi leagă-l de aplicația din Google Play când e publică.
3. **Ad units:** creează una **Rewarded** și una **Interstitial**.
4. **Privacy & messaging → GDPR:** creează mesajul de consimțământ pentru UE și publică-l.
5. Trimite-i lui Claude: **App ID** (`ca-app-pub-…~…`) și cele **două ID-uri de unități** (`ca-app-pub-…/…`).
6. **app-ads.txt:** AdMob îl cere la adresa principală a site-ului (`https://mihnar.github.io/app-ads.txt`). Asta înseamnă un repository nou, `Mihnar.github.io`, cu un singur fișier. Claude îl pregătește când ai ID-ul de publisher.

**Statutul de comerciant (trader):** cu reclame, Google te poate considera comerciant. Pentru un cont personal, adresa și telefonul tău devin atunci publice în pagina aplicației. Gândește-te la PFA sau SRL înainte să pornești reclamele reale.
