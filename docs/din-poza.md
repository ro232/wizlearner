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
   (G/P/1/2) și coduri; codurile care nu sunt în listă se aruncă. Nimic altceva din răspuns nu se folosește.
5. Pagina arată „Am văzut: …”, fișele (rândurile bibliotecii, cu Descarcă / Personalizează) și „Nu e ce căutai?
   Caută în bibliotecă” (`/cauta?q=…`, din descriere).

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
- răspunsul: ~100–200 tokeni (plafon 400).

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
