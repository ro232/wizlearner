# Fișă din poză (prototip)

Profesorul fotografiază o pagină din manual sau caiet, tabla ori caietul unui elev. Un model AI doar **recunoaște**
ce exersează pagina și alege cel mult 3 fișe din catalogul nostru; fișa o desenează, ca întotdeauna, generatoarele
noastre. Pagina: `/din-poza` (neindexată, nu e în meniu). Pe `/generator`, la pasul 1, apare linkul mic
„Din poză (test)” doar cât e pornită funcția.

## Ce setezi în Vercel

| Variabilă | Unde | Ce face |
|---|---|---|
| `ANTHROPIC_API_KEY` | Preview (și Production, când pornești funcția acolo) | Cheia API Anthropic. Doar pe server: nu ajunge în browser și nu apare în loguri. Fără ea, ruta răspunde 503 și pagina spune „nu e configurată încă”. |
| `ANTHROPIC_MODEL` | opțional | Modelul. Implicit `claude-haiku-5-5` (mic, ieftin, citește imagini). Alternative: `claude-haiku-4-5`, `claude-sonnet-5-5` (mai scump, mai atent). |
| `ANTHROPIC_TEST_MODEL` | opțional | Modelul care scrie testul nou când poza e un test („Test reprodus”). Implicit `claude-sonnet-5-5`. |
| `NEXT_PUBLIC_DIN_POZA` | **doar Preview**, cât testezi | `1` pornește pagina și linkul din generator. Altfel pagina arată „În curând” și ruta răspunde 404. Fiind `NEXT_PUBLIC_`, se citește la build: după ce o schimbi, fă redeploy. |
| `DIN_POZA_DAILY_CAP` | opțional | Câte poze pe zi primește o instanță de server, în total (implicit 300). |

## Cum lucrează

1. Browserul micșorează poza la cel mult 1280 px pe latura lungă, JPEG 0,8, desenată din nou pe un canvas (asta
   scoate EXIF: locul, ora, telefonul). Poza rămâne doar în memoria paginii, pentru previzualizare.
2. `POST /api/din-poza` (Node): pornită? aceeași origine? cheie? apoi pozele (1–3): fiecare ≤ 2 MB, împreună ≤ 5 MB, `image/jpeg|png|webp`,
   verificată după primii octeți. Limită: 10 poze/oră și 30/zi pe IP, plus plafonul zilnic al instanței.
3. Un singur apel la Messages API (cu `fetch`, fără dependențe noi), timeout 30 s. Instrucțiunile și lista
   catalogului sunt statice și marcate `cache_control` (prompt caching). Poza merge în mesajul utilizatorului.
4. Răspunsul modelului se citește strict (`src/lib/din-poza/answer.ts`): o descriere scurtă (text simplu), clasa
   (G/P/1/2), coduri de fișe și tipuri de exerciții; codurile și tipurile care nu sunt în listele noastre se aruncă.
   Nimic altceva din răspuns nu se folosește.
5. Pagina arată „Am văzut: …”, fișa recapitulativă (mai jos), fișele întregi pe aceeași temă (rândurile bibliotecii, cu
   Descarcă / Personalizează) și „Nu e ce căutai? Caută în bibliotecă” (`/cauta?q=…`, din descriere).

## Fișa recapitulativă (o singură fișă cu tot ce exersează pagina)

Pe lângă cele 1–3 fișe întregi, modelul enumeră **tipurile de exerciții** de pe pagină, dintr-o listă închisă
(`src/lib/worksheet/mix-sets.ts`, `MIX_TYPES`), fiecare cu parametrii lui: intervalul de numere (`range`: 10, 20, 31,
100, 1000, doar cele care au sens pentru tip) sau litera (`letter`). Serverul le curăță strict (`sanitizeMixTopics`):
un tip necunoscut se aruncă, intervalul se mută la cel mai apropiat pe care îl avem, „Litera” fără literă se aruncă,
fiecare temă o singură dată, cel mult 6.

Tipuri suportate acum:

- Matematică: `vecini`, `sir` (crescător/descrescător), `lipsa` (tabel cu numere lipsă), `pare`, `compara`, `ordoneaza`,
  `interval` (mai mari decât… și mai mici decât…, de la… până la…), `adunari`, `scaderi`, `descompunere` (10, 20),
  `zeciunitati` (20–1000, cu sute la 1000), `axa`, `probleme` (o operație).
- Comunicare: `sunetinitial` (cu litera: „colorează imaginile care încep cu M”), `sunetfinal`, `silabe`, `litera`
  (mare, mică, cuvântul care începe cu ea), `propozitie` (câte cuvinte).
- Explorarea mediului: `anotimpuri`, `animale` (părțile corpului), `plante` (părțile plantei), `vietuitoare` (viu/neviu).

Ce nu e în listă (de ex. ceasul, banii, înmulțirea) nu intră în fișa recapitulativă; rămân fișele întregi propuse.

**Pe pagină:** după „Am văzut”, temele apar ca listă bifată: profesorul debifează, mută ↑ ↓, schimbă intervalul
(„Numerele până la”), litera și clasa, adaugă o temă înrudită (din aceeași materie). Fișa se desenează pe loc. „Descarcă
fișa” și „Personalizează” deschid generatorul pe calea obișnuită: `/generator?item=games:mix:1&clasa=I&mix=vecini.10,litera.M`
(+ `&descarca=1`). Acolo merg Descarcă PDF / Word / Tipărește / Pe tablă / Variante pentru clasă / „Editează pe fișă”,
iar la pasul 2 apare aceeași listă de teme.

**Cum se face fișa** (`src/lib/worksheet/mix-pages.ts`): elementul `mix:1` din „Jocuri”, cu temele în `config.mixTopics`.
Fiecare temă are un adaptor care face O secțiune (titlu + 3–6 itemi) din sarcinile seturilor noi (`P6Task`: mate4,
mate5, științe, p6), desenată și corectată de codul acelor seturi (`p6LayTask`, `p6TaskAnswers`). Numerele și cuvintele
sunt ale noastre (generatoare cu seed din `variantSeed`: „Altă variantă” și „Variante pentru clasă” schimbă tot), iar o
temă are aceeași secțiune oriunde ar sta pe fișă. Așezarea: o pagină cu secțiunile întregi; dacă nu încap, o pagină cu
secțiuni mai scurte; altfel două pagini (împărțite cât mai egal). Textul nu se micșorează ca să încapă. Adunările și
scăderile respectă programa: până la 1000 fără trecere peste ordin, până la 100 fără trecere în afară de clasa a II-a.
Pagina de răspunsuri se face ca la celelalte fișe. Fișa e gratuită și nu are cod de competență (amestecă programe).

Fișa merge și fără poză (o configurație cu `mixTopics`), dar nu e în meniu deocamdată.

## Două sau trei poze, o singură fișă

După prima poză apare „Adaugă încă o poză” (cel mult 3; fiecare micșorată și fără EXIF, ca prima; miniaturi cu ✕, doar
în memoria paginii). La fiecare poză adăugată sau scoasă, pagina trimite TOATE pozele într-o singură cerere (`poza` de
mai multe ori în formular) și serverul face UN singur apel la model, cu câte un bloc de imagine pentru fiecare. Limite:
cel mult 3 poze, 2 MB fiecare, 5 MB împreună (`MAX_PHOTOS`, `MAX_TOTAL_BYTES`), fiecare verificată după primii octeți;
limita pe vizitator numără o cerere, oricâte poze are. Modelul reunește tipurile de exerciții ale paginilor (fiecare o
dată, cel mult 10 pentru mai multe poze); lista bifată arată tot, dar doar primele 6 sunt bifate (fișa are cel mult 6
teme). Intervalul e unul singur pentru toată matematica (cel mai des întâlnit, ca la o poză). E test dacă oricare pagină e
test; tema poveștii vine de la pagina cu text. Logul are în plus numărul de poze (`"photos"`).
**Cost:** fiecare poză adaugă ~1 610 tokeni de intrare (1280 × 960); trei poze ≈ 4 800 tokeni de imagine, adică ≈ 0,0005 $
în plus cu Haiku 5.5. Fiecare poză adăugată retrimite și pozele de dinainte (un apel nou cu toate).

## Test asemănător (când poza e un test)

Modelul spune și **ce fel de pagină** e: `"format": "test" | "fisa"`, `"poveste"` (are un text scurt despre care sunt
întrebările), `"grila"` (variante A/B/C), `"puncte"`. Se citesc strict (`parseFormat`): e test doar dacă scrie exact
`"test"`. Pentru un test, pagina deschide implicit **„Test grilă (ca în poză)”**; profesorul poate trece pe „Fișă de
exerciții” (aceleași teme, fișa recapitulativă). Fără poză, testul se face din configurație: `mix:1` cu
`config.mixFormat = 'test'` (adresa: `&format=test`, `&poveste=0` fără poveste, `&text=…` povestea scrisă pentru poză).

**Testul** (`src/lib/worksheet/test-pages.ts`): antet cu Nume / Clasa / Data și caseta PUNCTAJ („____ / 10p”, „1p
oficiu”); o poveste scurtă (opțional); 6–10 itemi, fiecare o întrebare cu trei răspunsuri A, B, C de încercuit, exact unul
corect, cu greșelile obișnuite ca variante (cu 1 mai mult sau mai puțin, cu 10, semnul operației inversat, cifrele
inversate, pasul șirului greșit), niciodată două la fel. Punctele: 9 puncte împărțite pe itemi, câte 0,5p–1,5p
(problemele mai mult), scrise „(0,5p)”; plus 1p oficiu = 10p. Pagina de răspunsuri: itemul → litera (și răspunsul),
punctele, „Barem: 1p oficiu”, „Total: 10p”. Totul pe o pagină (cât mai mulți itemi, până la 8, care încap; cel puțin 6);
altfel două. Textul elevului nu se micșorează (4,2 mm întrebările, 4,4 mm răspunsurile, căsuțe de 10 mm de încercuit).
Aceleași teme și reguli de programă ca la fișa recapitulativă: un singur interval pentru toată matematica, adunări și
scăderi fără trecere unde programa nu o are. Fiecare item vine din tema lui, locul lui și varianta fișei: „Altă variantă”
și „Variante pentru clasă” dau alte teste.

**Povestea.** Din biblioteca noastră: 14 povești scurte scrise de noi (`test-data.ts`), pe anotimpuri, cu două numere
(„23 de alune”) puse de cod în intervalul ales; din ea vin o întrebare despre ce se întâmplă și o problemă cu cele două
numere (dacă testul are matematică).

**Povestea scrisă pentru poză** (`src/lib/din-poza/story.ts`): când testul din poză are un text, primul apel întoarce și
`text_theme` — doar o DESCRIERE scurtă (anotimp, loc, felul personajelor, ce se întâmplă, ce se numără), nu textul. Apoi un
al doilea apel mic (doar text, fără poză, același model, fără „thinking”, cel mult 600 de tokeni, 15 s) cere o poveste NOUĂ,
4–7 propoziții, cu alte nume și întâmplări, în care pune exact numerele date de noi (`storyNumbers`: intervalul, cel mult
100, și regula de trecere peste ordin a clasei; adunare sau scădere după temă). Răspunsul `{title, text, question}` se
verifică strict (`cleanTestText`): lungimi, doar litere românești și semne simple, fiecare număr al nostru exact o dată,
nicio altă cifră (nici rezultatul), întrebarea fără cifre și cu „?”. Orice abatere, eroare sau timeout → povestea din
bibliotecă. Răspunsul problemei îl calculează codul nostru. Povestea stă doar în configurația fișei (`config.testText`,
curățată din nou la fiecare deschidere), deci Descarcă / Word / Variante / editorul merg. **Variante pentru clasă**:
povestea și numerele ei rămân aceleași (problema ei rămâne primul item); ceilalți itemi și ordinea variantelor se schimbă.
Dacă profesorul schimbă intervalul și povestea nu mai încape în el (sau în regula clasei), fișa ia o poveste din bibliotecă.
Profesorul poate schimba cuvintele poveștii (o casetă de text; numerele trebuie să rămână) sau alege „din biblioteca
noastră” / „fără poveste”. Logul celui de-al doilea apel (`"ev":"din-poza-text"`): tokenii, durata, lungimea răspunsului
și dacă povestea a fost primită — niciodată textul sau tema. Cost: ~300 de tokeni intrare + ~200 ieșire, sub 0,0002 $.

## Test reprodus (când poza e un test grilă)

Fluxul de mai sus doar ALEGE teme din catalog, așa că ratează nivelul și tipurile unui test de concurs. Când primul apel
spune `"format": "test"`, ruta face în paralel cu povestea un al doilea apel (`src/lib/din-poza/repro.ts`) către
`ANTHROPIC_TEST_MODEL` (implicit `claude-sonnet-5-5`, fără „thinking”, `max_tokens` 8000, 75 s, instrucțiunile în cache).
Modelul vede poza (o singură dată în acest apel) și întoarce DOAR JSON:

```
{ subject, level, sections: [{ title: "Standard" | "Excelență" | null, points }], optionsCount: 3 | 4,
  letterStyle: "upper" | "lower", total, oficiu, story: {title, text} | null,
  items: [{ section, type, question, options, correct, points, math? }], source: ["primele cuvinte ale fiecărei cerințe"] }
```

`math` (verificat în cod, `src/lib/din-poza/expr.ts`, fără `eval`: doar cifre, + − × :, paranteze, o necunoscută):
`{expr}`, `{expr, solve: "x"}`, `{kind: "compare", left, right}`, `{kind: "days", day, known, ask, plus}`,
`{kind: "count", from, to, filter, inclusive}`, `{kind: "neighbors", n}`, `{kind: "parity", want}`,
`{kind: "symbols", equations: ["■+■=12", "■+▲=10"], ask: "▲"}`.

**Ce verifică codul** (`src/lib/worksheet/repro-test.ts`): materia dintr-o listă închisă, clasa, secțiunile și punctele,
3 sau 4 variante (comparația are cele trei semne), variante diferite, text simplu (fără marcaje), fără personaje de marcă;
pentru fiecare item cu `math`: răspunsul marcat = rezultatul calculat, exact o variantă corectă, numerele întrebării sunt
în calcul, toate numerele în domeniul clasei (CP 31, I 100, II 1000, III 10 000, IV 1 000 000). Item picat → scos.
**Materia exact ca în poză:** la „Matematică” se scot itemii fără calcul; „Matematică și explorarea mediului” rămâne doar
dacă cerințele din poză (`source`) au itemi de mediu și a rămas măcar unul, altfel devine „Matematică”.
**Domeniul pozei:** modelul întoarce `maxNumber` (cel mai mare număr din poză); un item cu numere peste
max(maxNumber × 1,2; maxNumber + 5) e scos (niciodată peste limita clasei). **Intervale:** la `count` întrebarea trebuie să
spună capetele ca în calcul („de la 21 la 30” = inclusiv, „mai mari decât 21 și mai mici decât 30” = exclusiv); orice
„Câte … între …” fără capete e scos. **Anti-copiere:** `source` (nu se afișează, nu se păstrează, nu se loghează) — un item cu Jaccard pe 3-grame de cuvinte
> 0,5 față de o cerință e scos; o poveste care conține o cerință copiată anulează testul. **Itemii fără calcul** (română,
mediu) trec printr-un al treilea apel scurt, doar text („care variante sunt corecte?”); dacă nu se potrivește cu răspunsul
marcat, itemul e scos; dacă apelul eșuează, rămâne, marcat. Pe pagina de răspunsuri itemii neverificați în cod au „*” și
nota „Verificați răspunsurile înainte de notare.”

**Ordinea variantelor** e a noastră: seed nou la fiecare poză; literele corecte cât mai egal distribuite, niciodată trei la
rând aceeași. „Altă variantă” / „Variante pentru clasă” amestecă itemii în fiecare secțiune și variantele.
**Afișare** (`test-pages.ts`, același renderer): „Test — <materia din poză>, clasa X”, titlurile secțiunilor, punctele
pe item, PUNCTAJ „/ total” (oficiul doar dacă e în poză), 3 sau 4 variante, litere mari sau mici. Egalitățile cu desene
se desenează cu forme (■ ▲ ●; fontul nu le are). Testul stă în `config.reproTest` și se verifică din nou la fiecare
deschidere; spre generator merge prin `localStorage` (prea lung pentru adresă: `&repro=1`), restul ca până acum
(Descarcă / Word / „Editează pe fișă” / „Variante pentru clasă”). Profesorul poate alege „Din temele noastre”.

**Un item pentru fiecare cerință.** `source` are exact cerințele vizibile (cel mult 30 de cuvinte fiecare), iar fiecare item
are `sourceIndex`: se păstrează primul item bun al fiecărei cerințe, în ordinea și secțiunea ei; ceilalți sunt „în plus”
(fără tipuri dublate). Un item fără `sourceIndex` (când ceilalți au) e scos. **Reparare:** pentru fiecare cerință rămasă
fără item, încă UN apel scurt, doar text, fără poză (`REPAIR_PROMPT`, în paralel, 900 tokeni, 25 s), cu cerința (ca date,
doar pentru tip) și motivul respingerii; itemul nou trece prin aceleași verificări; dacă pică iar, rămâne scos. Logul are
`missing`, `repaired`, `requirements`. **Calculul scrie pașii cu numerele întrebării** („vecinul mai mare al lui 23” →
`x+x=23+1`); un număr al întrebării e în calcul și când apar ambii lui vecini („suma vecinilor lui 14” → `13+15`).
`neighbors` e doar pentru „Vecinii lui N sunt…”; dacă modelul îl folosește la o sumă/diferență de vecini cu câte un număr pe
variantă, codul calculează suma (2N) sau diferența (2) în loc să respingă. **Punctajul:** totalul e mereu suma reală; dacă
lipsesc itemi, sub PUNCTAJ apare „(9 din 10 itemi ai probei)”, iar pe pagina de răspunsuri câți au fost refăcuți și câți
lipsesc.

**Rezervă:** eroare, timeout, JSON invalid sau < 5 itemi valizi → testul din temele noastre și rândul „Nu am reușit să
refacem testul din poză, așa că l-am făcut din temele noastre.” Logul (`"ev":"din-poza-repro"`): tokenii, durata, câți itemi
scriși / păstrați / scoși pe motive, câți verificați de model; niciodată textul.

**Cost (tokeni):** apelul de test ≈ 1 600 tokeni de imagine + ~2 000 instrucțiuni (în cache după primul) + ~100 intrare;
ieșire ≈ 2 500–4 000 (15 itemi + `source`). Verificarea: ~400–700 intrare, ~30 ieșire. Ruta are acum `maxDuration` 130 s.

**Testul din temele noastre** (rezerva) are acum literele corecte echilibrate, nu repetă un tip cât timp mai are alt tip
din aceeași materie, distractori plauzibili (la „ce lipsește” niciodată mai mari decât suma), alt seed la fiecare poză
(`&v=`) și titlul după materiile efectiv prezente („Test — Matematică, clasa I”).

**Poza nu se salvează și nu se loghează.** Logul are, pe cerere, doar: modelul, tokenii (intrare, ieșire, cache
scris/citit), durata și numărul de fișe găsite. **Prompt injection:** instrucțiunile spun că textul din poză e date,
nu instrucțiuni; oricum, din răspuns se folosesc doar coduri validate față de lista noastră.

**Limitele sunt în memorie**: fiecare instanță serverless numără separat și uită la cold start, deci limita reală
poate fi de câteva ori mai mare. Pentru lansare publică: un contor comun (Supabase/Upstash).

**Înainte de lansarea publică:** o frază în Politica de confidențialitate (poza ajunge, pentru câteva secunde, la
Anthropic ca procesator; nu o păstrăm) și verificarea setării de retenție a datelor din contul Anthropic.

## Cost estimat pe poză

Măsurat în teste (`src/lib/__tests__/din-poza.test.ts`), cu estimarea prudentă de ~3 caractere/token:

- lista catalogului, comprimată: ~24 300 caractere → **~8 100 tokeni**; instrucțiunile: ~500 tokeni;
  împreună **~8 600 tokeni** statici (catalogul complet, cu id-uri și titluri, ar fi ~71 000 caractere: de ~3 ori mai mult);
- poza 1280 × 960: ⌈1280/28⌉ × ⌈960/28⌉ = 46 × 35 = **1 610 tokeni**;
- lista de tipuri pentru fișa recapitulativă: ~600 tokeni în plus, tot în partea din cache;
- răspunsul: ~150–300 tokeni (plafon 1200).

**Presupunere de preț** (prețul public la 12 decembrie 2026, pentru prompturi sub 100 000 de tokeni; verifică
pe pagina de prețuri Anthropic):

| Model | intrare | ieșire | cache scris (5 min) | cache citit |
|---|---|---|---|---|
| Claude Haiku 5.5 (`claude-haiku-5-5`) | 0,10 $/MTok | 0,50 $/MTok | 0,125 $/MTok | 0,01 $/MTok |
| Claude Haiku 4.5 (comparație) | 1 $/MTok | 5 $/MTok | 1,25 $/MTok | 0,10 $/MTok |

Calculul, Haiku 5.5:

- prima poză (scrie cache-ul): (8 600 × 0,125 + 1 650 × 0,10 + 200 × 0,50) / 1 000 000 = (1 075 + 165 + 100) / 10⁶
  → **≈ 0,0013 $** (≈ 0,006 lei);
- poze următoare în 5 minute (citește cache-ul): (8 600 × 0,01 + 1 650 × 0,10 + 200 × 0,50) / 10⁶ = (86 + 165 + 100) / 10⁶
  → **≈ 0,00035 $**;
- fără cache: ((8 600 + 1 650) × 0,10 + 200 × 0,50) / 10⁶ → **≈ 0,0011 $**.

Deci **sub 0,002 $ pe poză** (≈ 1 000 de poze ≈ 1–1,5 $). Cu Haiku 4.5 ar fi de ~10 ori mai mult (≈ 0,011–0,014 $).
Plafonul: 300 poze/zi/instanță ≈ 0,40 $/zi în cel mai rău caz. Cifrele reale apar în logurile Vercel
(`{"ev":"din-poza","model":…,"in":…,"out":…,"cacheWrite":…,"cacheRead":…,"ms":…,"matches":…}`).

De ce un singur apel, nu două (întâi capitolele, apoi fișele): poza ar trebui trimisă de două ori (+1 610 tokeni
plini) sau al doilea apel n-ar mai vedea poza; lista întreagă intră în cache (minimul pentru Haiku 5.5 e 512 tokeni),
deci un apel cu lista completă e și mai ieftin, și mai sigur.
