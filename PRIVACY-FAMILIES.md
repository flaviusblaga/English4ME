# Informare pentru familiile invitate

Textul de mai jos e de trimis **fiecărei familii înainte** de a le adăuga adresele.
E scris ca să poată fi copiat ca atare într-un mesaj.

---

## Ce e „English4ME"

O aplicație de învățat engleza pe care am făcut-o pentru copiii mei și pe care o ofer
gratuit, doar pe invitație. Operatorul ei este firma mea, Soulvibes SRL. Nu are reclame,
plăți sau vânzare de date. Politica completă: https://english4me.networth.ro/privacy.html

## Ce date se salvează și unde

**În Google Drive-ul fiecărui copil (privat)**
Progresul, punctajul, nivelul, ultimele mesaje din conversații și un scurt rezumat al lor
se salvează într-un folder ascuns din contul Google **al copilului**. Eu nu am acces la el.

**Cum vezi tu ce a exersat copilul**
Aplicația creează automat un document Google numit **„english4Me — Progress [nume]"**,
îl păstrează în Drive-ul copilului și **ți-l partajează ție**. Primești un email cu
linkul, o singură dată. Documentul se actualizează singur, o dată pe zi, și conține
punctajul, zilele în care a exersat, câte cuvinte știe și ce mai are de exersat.

Documentul circulă doar între contul copilului tău și adresele părinților din familia ta.
Mie nu mi se partajează.

**Pe serverul aplicației**
Aici se păstrează ce îi trebuie aplicației ca să funcționeze:
- numele familiei, numele și adresele de email ale membrilor;
- recompensele, clasa copilului și data de început;
- lecțiile pe care un părinte a cerut să fie reluate;
- câte cereri a făcut fiecare persoană către personaje și cât au costat.

**Copia conversațiilor, doar dacă o ceri**
E **oprită** la început. Dacă îmi ceri să o pornesc, conversațiile și progresul copilului
se copiază și pe serverul aplicației, ca să le poți citi direct în aplicație. Cât timp e
oprită, pe server nu ajunge nicio copie a lor.

**Ce NU se salvează:** parole (autentificarea e făcută integral de Google, eu nu văd nicio
parolă), date de plată, adresa de acasă, numere de telefon.

## Cine poate vedea ce

- Tu vezi **doar copiii din familia ta**.
- Alte familii **nu văd nimic** despre voi, iar voi nu vedeți nimic despre ele.
- Copiii nu văd progresul altor copii, nici măcar al fraților.
- Documentul de progres al copilului tău e partajat exclusiv cu adresele părinților din
  familia ta.
- Administratorii aplicației suntem doi: eu și celălalt părinte din familia mea. Vedem
  numele și adresele familiei tale și clasa copilului. Putem schimba clasa și putem
  reseta lecții, de exemplu dacă ne ceri ajutorul.
- Cât timp copia conversațiilor e **oprită**, administratorii **nu văd** progresul și
  conversațiile copilului tău. Dacă îmi ceri să o **pornesc**, le pot vedea și ei, nu doar tu.

## Conversațiile trec prin Anthropic

Personajele sunt animate de Claude, un serviciu al companiei Anthropic. Mesajele
copilului se trimit acolo ca să primească răspuns. Se aplică politica lor de
confidențialitate. Eu plătesc pentru utilizare; vouă nu vi se cere nimic.

## La prima conectare

Google va afișa un avertisment: *„Google hasn't verified this app"*. E normal —
aplicația e privată și nu a trecut prin procesul de verificare Google, care e gândit
pentru aplicații publice. Apăsați **Advanced** → **Go to English4ME**.

## Dacă vrei să te retragi

Spune-mi și șterg de pe server adresele, setările și, dacă ai cerut-o, copia conversațiilor.
Documentul de progres e în Drive-ul copilului: îl puteți șterge oricând, ca pe orice alt fișier.

## Dacă NU vrei nici documentul de progres

Se poate. Aplicația merge identic pentru copil, doar că nu se mai generează raportul.
Spune-mi și îl dezactivez pentru familia ta.

---

# Note tehnice (pentru administrator, nu de trimis)

## Adăugarea unei familii noi

1. trimiți familiei acest document;
2. adaugi fiecare adresă ca **Test user** în Google Cloud Console (fără asta nu se
   pot conecta deloc, iar mesajul de eroare al Google nu explică de ce);
3. adaugi familia din aplicație: **Admin → Families**. Nu e nevoie de publicare.

**Nicio adresă reală nu se scrie în acest repo**: el e public și e servit ca site.
Familiile invitate stau în Cloudflare KV, iar familia administratorului și conturile de
administrator în `families.home.js`, lângă sursa Worker-ului (care nu e în repo).
Aplicația primește de la server, după conectare, doar familia contului conectat
(`GET /me/family`). Verificarea de acces e pe server, pe baza emailului validat de Google.

## Ștergerea unei familii

Butonul de ștergere din Admin scoate familia din listă, deci accesul se oprește imediat.
Restul înregistrărilor ei din KV (`usage:`, `daily:`, `progress:`, `rewards:`, `school:`,
`resets:`) **nu** se șterg odată cu ea: se șterg manual din panoul Cloudflare, altfel
promisiunea de mai sus nu e respectată. Nefolosite, expiră singure după cel mult 400 de zile.

## Recompensele

Fiecare familie își setează singură ce câștigă copiii, din aplicație:
**Parent view → ⚙️ Recompensele familiei**. Poate fi orice — minute pe tabletă,
puncte spre o bicicletă, lei. Se salvează per familie în Cloudflare KV, deci
ajunge și pe telefoanele copiilor, nu doar pe cel al părintelui.

Doar un **adult** din familie poate schimba setarea; copiii doar o citesc
(verificat pe server). Dacă o familie nu setează nimic, se folosesc valorile din
`DEFAULT_REWARDS`.

## Comutatoare per familie

Se schimbă din **Admin → Families → Edit**.

**`driveReport`** — raportul Google Doc.
- `true` — aplicația copilului creează documentul în Drive-ul LUI și îl partajează cu
  adulții familiei. Nu se stochează nimic la administrator.
- `false` / absent — nu se generează nimic.

**`progressMirror`** — copia din Cloudflare KV. Oprită implicit; se pornește doar la cererea
familiei.
- `true` — se stochează conversațiile și progresul pe server; le pot citi din aplicație
  părinții din familie **și administratorii** (`canReadProgressOf` permite intenționat
  administratorilor orice familie, pentru Control Panel).
- `false` — nu se scrie nimic. `handleProgressSync` răspunde `{ ok: true, stored: false }`,
  deci aplicația copilului merge normal, fără erori.

**Pentru familii din afara gospodăriei administratorului**, combinația corectă este
`driveReport: true` + `progressMirror: false` — părintele își vede copilul, iar
administratorul nu găzduiește progresul sau conversațiile nimănui.

`progressMirror` e verificat **pe server**, la fiecare cerere, pe baza emailului validat
la Google — nu poate fi ocolit din browser. Pentru `driveReport`, serverul trimite aplicației
copilului adresele părinților lui doar dacă raportul e pornit; partajarea o face Google.
