# Lifebar: răspunsuri pentru formularele din Play Console

Toate sunt în Play Console → **Policy and programs → App content** (în română: „Conținutul aplicației”).
Textele din blocurile gri le copiezi așa cum sunt, în engleză.

## Privacy policy

```
https://mihnar.github.io/lifebar/privacy.html
```

Pagina e completată (operator Mihnar, contact mihnea.webdev@gmail.com, server în Frankfurt).

## App access

Alege **„All or some functionality in my app is restricted”** și adaugă un cont de test pe care îl faci tu în aplicație (un email separat, confirmat). Instrucțiuni:

```
Lifebar works without an account: tap "Continue without an account".
The leaderboard and sharing meditation spots need an account. Use the test account below:
tap "I have an account", enter the email and password, then open Leaderboard or Spots.
Steps come from Health Connect on Android; you can also type steps by hand on Home.
```

## Ads

**Yes, my app contains ads.**

## Content rating

- **Category:** All other app types
- **Violence, sex, bad language, gambling:** No
- **Drugs, alcohol, tobacco:** No. Singura mențiune e activitatea „Alcohol-free day”, care încurajează să nu bei.
- **Users can interact or exchange content:** Yes (nume în clasament, locuri cu poze și text)
- **Shares the user's current location:** No (linkul Google Maps îl pune omul de mână)
- **Digital purchases:** No

## Target audience and content

- **Age groups:** 16–17 și 18 and over (pagina de cont cere minimum 16 ani)
- **Appeals to children:** No

## Data safety

**Does your app collect or share any of the required user data types?** Yes
**Is all of the user data collected by your app encrypted in transit?** Yes
**Which of the following methods of account creation does your app support?** Username and password (email și parolă)
**Delete account URL:**

```
https://mihnar.github.io/lifebar/delete-account.html
```

**Do you provide a way for users to request that some or all of their data is deleted, without requiring them to delete their account?** Yes (în Profile, „Delete all progress” șterge nivelurile, punctele și jurnalul, iar fiecare loc publicat se poate șterge separat; linkul e opțional, îl poți lăsa gol)

### Date colectate de Lifebar (serverul Supabase)

Pentru toate: **Collected: Yes · Shared: No · Processed ephemerally: No**

| Tip de date în formular | Ce e în Lifebar | Obligatoriu? | Scop |
|---|---|---|---|
| Personal info → Email address | emailul contului | Optional | Account management |
| Personal info → Name | numele de jucător | Optional | App functionality |
| Personal info → User IDs | ID-ul contului | Optional | App functionality, Account management |
| Health and fitness → Health info | greutate și înălțime | Optional | App functionality |
| Health and fitness → Fitness info | pași, activități, niveluri | Optional | App functionality |
| Photos and videos → Photos | pozele locurilor | Optional | App functionality |
| App activity → Other user-generated content | numele și descrierea locurilor | Optional | App functionality |

„Optional” înseamnă că aplicația merge și fără cont, iar fără cont nimic din tabel nu pleacă de pe telefon.

### Date colectate de Google AdMob (reclamele)

Pentru toate: **Collected: Yes · Shared: Yes · Processed ephemerally: No · Required** (reclamele nu pot fi oprite)

| Tip de date | Scop (bifezi la Collected și la Shared) |
|---|---|
| Location → Approximate location | Advertising or marketing, Analytics, Fraud prevention, security, and compliance |
| App activity → App interactions | Advertising or marketing, Analytics, Fraud prevention, security, and compliance |
| App info and performance → Crash logs | Analytics, Fraud prevention, security, and compliance |
| App info and performance → Diagnostics | Analytics, Fraud prevention, security, and compliance |
| Device or other IDs | Advertising or marketing, Analytics, Fraud prevention, security, and compliance |

Lista vine din ghidul Google pentru AdMob: https://developers.google.com/admob/android/privacy/play-data-disclosure. Uită-te o dată acolo înainte să trimiți, în caz că Google a schimbat ceva.

## Advertising ID

**Yes**, aplicația folosește advertising ID. Scopuri: **Advertising or marketing**, **Analytics**, **Fraud prevention, security, and compliance**.

## Health apps

**Features:** bifează **Activity and fitness** (sau „Fitness tracking”, după cum se numește în listă). Nimic medical.

**Health Connect → data types:** doar **Steps (read)**. Nu scrie, nu citește nimic altceva și nu citește în fundal.

Justificarea pentru Steps:

```
Lifebar reads the user's daily step count (today and yesterday) from Health Connect. Steps are shown on the home screen, count toward the daily "steps" mission and award Stamina points. Step data is stored only in the user's private progress, is never used for advertising and is never sold or shared with third parties. Users can withdraw access at any time in Health Connect.
```

Dacă formularul cere un link către locul unde se vede funcția: pagina principală a aplicației, cardul „Steps today”, și ghidul „Steps, straight from your phone” din Profile.

## Restul întrebărilor

- **Government apps:** No
- **Financial features:** My app doesn't provide any financial features
- **News apps:** No
- **Photo and video permissions:** dacă apare, aplicația nu cere acces la galerie; folosește alegerea de poze a sistemului.
