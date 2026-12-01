# MIS Officer Practice Test

NTS MIS Officer test (5 December 2026) ki tayyari ke liye web quiz. Ek ek sawal aata hai, aap A/B/C/D dabate hain, foran ✅ ya ❌ milta hai, aur ghalat jawab par pen aur page se aasan tareeka likha hota hai (test mein calculator nahi hoga).

## Naya design (mobile friendly)

- Phone par neeche tab bar (Home, Practice, Result, Aur), bade tap wale options, neeche fixed "Agla sawal" button.
- Passage wale sawal mein passage upar, laptop par passage ek taraf aur sawal doosri taraf.
- Home par din ginti, progress, har section ka score ("Kamzor" ka nishan) aur din ka silsila.
- Roshan, andhera aur auto theme. Likhai ka size chhota se bohat bada tak.
- Phone par app ki tarah install ho sakta hai (Android: Install app, iPhone: Share > Add to Home Screen) aur bina internet ke bhi khulta hai.
- Result mein gol chart, section ke hisaab se bars aur ghalat sawalon ka review.

## Naye features (v3)

- **AI tutor**: har sawal ke baad "AI se samjho" dabayein, AI aasan Roman Urdu mein pen aur page ka tareeka batata hai. Phir aap "Aur poochho" se follow-up sawal kar sakte hain.
- **AI se naye sawal**: Practice tab mein section chun kar AI se naye sawal banwayein.
- **AI Coach**: aap ke score dekh kar aaj ka plan aur baaqi dino ka plan.
- **Mock test**: 100 sawal, 90 minute ka timer, jawab aakhir mein, sawalon ki list aur nishan.
- **Aaj ka revision**: ghalat sawal 1, 3, 7, 14 din baad khud wapas aate hain.
- **Rozana goal**, kamzor topics (series, percent, syllogism waghera), har section ka ausat waqt.
- **Yaad rakhne wali cheezein**: squares, cubes, formulas, Excel, grammar ki ek page ki list.

### AI kaise chalayein
App ke andar **Aur** tab mein apni free API key daalein (Google Gemini: aistudio.google.com/apikey, ya Groq: console.groq.com/keys, ya OpenRouter: openrouter.ai/keys). Key sirf aap ke browser mein rehti hai, repo ya backup mein nahi jati. AI ko sirf sawal ka text jata hai.

## Kya kya hai

- 100 sawal ka round: Analytical 28, Passage 20 (2 passage), Basic Maths 18, English 14, IQ 10, MS Excel 10.
- Har sawal ke baad: ✅ / ❌ / ⏭️, sahi jawab, aasan tareeka, website ka note.
- Skip, "Shak hai" ka nishan, ghalat sawal dobara karna, alag alag section ki practice.
- **Result abhi**: pehle sawal se ab tak sab rounds ka total (sahi, ghalat, skip, section ke hisaab se).
- 100 sawal poore hone par round ka result aur overall result.
- Naya round mein purane sawal nahi aate.
- 5 December tak din ginti.
- Progress browser mein save hota hai. "Backup" button se text copy karke kahin rakh lein.

## Kholne ka tareeka

1. Repo download karein (Code > Download ZIP) aur `index.html` double click karein. Internet ki zaroorat nahi (sirf fonts ke liye chahiye, na ho to bhi chalta hai).
2. Ya GitHub Pages: Settings > Pages. **Private repo par Pages ke liye GitHub ka paid plan chahiye.** Free plan par repo public karna parta hai.

## Naye sawal (GitHub Actions)

`.github/workflows/update-questions.yml` har 6 ghante baad chalta hai, TestPointPK ke agle pages parhta hai, sirf achhe sawal rakhta hai, duplicate hata kar `data/questions.json` aur `data/questions.js` update karta hai.

Abhi chalane ke liye: repo ke **Actions** tab > **Update questions** > **Run workflow**. Phir `git pull` karein ya ZIP dobara download karein.

Ye kaam Claude ke tokens use nahi karta, sab GitHub ki machine par hota hai.

## Chat ka purana progress

Pehle Claude ke chat mein 81 sawal ho chuke hain. Home par **Chat wala progress daalo** dabayein, wo Round 1 ban kar aa jayega (53 sahi, 27 ghalat, 1 skip).

## Zaroori baat

- Ye official NTS paper nahi hain. Sawal free websites se liye gaye hain (TestPointPK, studyandexam.com) aur kuch "Model Paper 2" ke sawal maine khud likhe hain.
- Website ke jawab ghalat ho sakte hain. Shak ho to "Shak hai" dabayein aur apne hisaab se bhi check karein.
- Auto-add hue sawal bhi website ke hain, in ki jaanch nahi hui.
- Aasan tareeke topic ke hisaab se chune jaate hain, har sawal ke liye alag nahi likhe. Model Paper 2 ke sawalon ke tareeke alag likhe hue hain.
