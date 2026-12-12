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
| `NEXT_PUBLIC_DIN_POZA` | **doar Preview**, cât testezi | `1` pornește pagina și linkul din generator. Altfel pagina arată „În curând” și ruta răspunde 404. Fiind `NEXT_PUBLIC_`, se citește la build: după ce o schimbi, fă redeploy. |
| `DIN_POZA_DAILY_CAP` | opțional | Câte poze pe zi primește o instanță de server, în total (implicit 300). |

## Cum lucrează

1. Browserul micșorează poza la cel mult 1280 px pe latura lungă, JPEG 0,8, desenată din nou pe un canvas (asta
   scoate EXIF: locul, ora, telefonul). Poza rămâne doar în memoria paginii, pentru previzualizare.
2. `POST /api/din-poza` (Node): pornită? aceeași origine? cheie? apoi poza: ≤ 2 MB, `image/jpeg|png|webp`,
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
