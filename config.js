// Setările serverului (Supabase). Le găsești în Supabase: Project Settings → API.
// Cheia "anon public" e făcută să stea în site, e în regulă să fie publică.
// NU pune aici niciodată cheia "service_role": aceea dă acces total la bază.
// Cât timp câmpurile sunt goale, aplicația merge doar local, în browser.
window.LIFEBAR_CONFIG = {
  siteUrl: 'https://mihnar.github.io/lifebar/',   // adresa site-ului; aplicația Android trimite linkurile din emailuri aici
  supabaseUrl: 'https://psxiunibxbxacslkxkfh.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzeGl1bmlieGJ4YWNzbGt4a2ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDgyNjcsImV4cCI6MjExMjgyNDI2N30.bZCDfXa-q-9jN8vInpfgNFDCH9b1RhWmOox70NrLk2c',
  // Reclamele din aplicația Android (Google AdMob): ID-urile unităților de reclamă din contul tău AdMob (Apps → Ad units).
  // Cât timp sunt goale, „keep it 3 days” folosește reclamele de test ale Google și nu apar reclame pe tot ecranul.
  // ID-ul aplicației AdMob (ca-app-pub-…~…) se pune în android/app/src/main/res/values/strings.xml, la admob_app_id.
  admob: { rewarded: '', interstitial: '' },
  // După ce aplicația e publică în Google Play, pune aici linkul ei; site-ul trimite atunci oamenii în magazin, nu la lifebar.apk:
  // https://play.google.com/store/apps/details?id=io.github.mihnar.lifebar
  playUrl: ''
};
