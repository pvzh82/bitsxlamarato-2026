# Frontend — Vista Metge (predicció gastrostomia vs VNI)

## Intenció i per què

Entregable del hackathon BitsxLaMarató: eina de suport a la decisió clínica
per a l'ELA. El metge introdueix dades clíniques d'un pacient i veu una
predicció individualitzada de quin esdeveniment (gastrostomia nutricional
o ventilació no invasiva) és més probable que arribi primer, i quan.

Es construeix primer la vista metge. La vista pacient/família (llenguatge
més senzill, mateixes dades) és una fase posterior, només si hi ha temps —
l'arquitectura ha de deixar-la fàcil d'afegir sense refer el que ja hi ha.

La vista metge no és una sola pantalla: el metge arriba a un resum (qui
necessita atenció), passa a una llista de tots els seus pacients, i entra
al detall d'un per veure/editar les seves dades i la predicció.

## Objectius (v1, vista metge)

- El metge introdueix variables clíniques reals d'un pacient (sense
  inventar camps — noms i rangs basats en el diccionari PRO-ACT).
- Veure una predicció: dues corbes d'incidència acumulada al llarg del
  temps — P(gastrostomia primer) vs P(VNI primer) — no un sol número,
  perquè és time-to-event amb risc competitiu.
- Veure quins factors pesen més en la predicció (interpretabilitat —
  requisit de confiança clínica, no decoratiu).
- Dins del detall d'un pacient, canviar una dada d'entrada actualitza el
  dashboard a l'instant, sense canviar de pantalla (layout sidebar fixa,
  decidit amb mockups).
- En arribar, el metge veu un resum (`/home`): salutació i quins pacients
  necessiten atenció abans que ningú.
- Pot veure tots els seus pacients en una llista (`/patients`) i entrar
  al detall de qualsevol.
- L'estructura ha de permetre afegir una vista pacient/família més
  endavant (ruta pròpia, reutilitzant el mateix tipus de dades, amb
  presentació diferent).
- Els pacients que el metge introdueix es guarden (Postgres) i es poden
  tornar a triar en una altra sessió — no es perden en tancar el navegador.

## No-objectius (v1)

- Vista pacient/família (fase posterior).
- Integració amb backend/model real — el backend encara no té endpoint
  ni model entrenat (`main.py` buit a hora d'escriure això). Es construeix
  contra una capa de dades simulada (mock), amb el mateix contracte que
  tindrà l'API real, substituïble després sense tocar la resta.
- Vista longitudinal multi-visita (gràfic d'evolució ALSFRS-R/FVC al
  llarg de visites). Es descarta per ara perquè l'entrada és d'una sola
  visita; es pot afegir en una fase posterior sense canviar l'estructura
  base.
- Autenticació — es deixa per al final del hackathon, versió senzilla. No
  bloqueja res d'aquest doc. Mentrestant el nom del metge és fix,
  hardcoded ("Bob") — no és login, és només perquè `/home` no quedi buit.
- Alertes basades en tendència longitudinal (ex. "FVC ha baixat molt
  des de l'última visita") — necessita diverses visites per pacient,
  que ja hem descartat per v1. Les alertes v1 només ordenen per temps
  previst fins al proper esdeveniment (surt directe de la predicció,
  cap llindar clínic inventat).
- Mostrar pacients reals de PRO-ACT a la UI, ni en demo — són dades
  d'assaig clínic, no s'exposen (regla fixa, vegeu anti-objectius).
- Test automatitzats (Vitest/RTL): no s'afegeix llibreria de test nova per v1;
  verificació manual al navegador (dev server), seguint la convenció ja
  existent del projecte per canvis de frontend. Es pot revisar si sobra temps.

## Anti-objectius

- L'app no s'ha de presentar com a diagnòstic autònom — és suport a la
  decisió, sempre amb llenguatge que ho deixi clar.
- No inventar llindars clínics (ex. "FVC < X% = gastrostomia recomanada").
  La predicció surt del model (o, de moment, de la simulació), mai d'una
  regla clínica inventada al frontend.
- No commitejar cap dada de pacient real al repo (regla fixa del projecte).
- No mostrar mai pacients reals de PRO-ACT a la interfície — els pacients
  que es veuen a l'app són introduïts a mà pel metge (demo/sintètics),
  guardats en Postgres propi del projecte, mai dades del dataset d'assaig.

## Abast d'aquest doc

Aquest doc cobreix el frontend. La part de backend que fa falta
(taula Postgres de pacients + endpoints `/patients`) és una tasca petita
i separada — esquema mínim, sense migracions complexes ni lògica extra.
No necessita el seu propi doc de disseny; es planifica com una tasca
més dins el pla d'implementació, en paral·lel, sense bloquejar el
frontend (que ja treballa contra el mateix contracte en mock).

## Restriccions

- Stack ja fixat: React 19 + TypeScript + Vite + Recharts. Dependències
  noves permeses: `react-router-dom`, `tailwindcss` (estil). Cap altra
  sense necessitat real (CLAUDE.md del projecte).
- Noms de camps clínics han de correspondre a columnes reals de PRO-ACT
  (`Q3_Swallowing`, `Q10_Respiratory`, `ALSFRS_R_Total`, `pct_of_Normal_*`
  per FVC/SVC, etc. — vegeu `backend/src/backend/ml/data/columns`).

## Enfocaments considerats (how)

| Decisió | Opció triada | Alternativa descartada | Per què |
|---|---|---|---|
| Capa de dades | Mòdul `api/` amb funcions tipades que ara retornen dades simulades amb la forma exacta de la futura resposta real; es substitueix el cos per `fetch` quan el backend tingui endpoint | Esperar que el backend defineixi l'API abans de tocar UI | Backend no té res encara; esperar bloqueja tot el frontend |
| Routing | `react-router-dom`, 4 rutes reals (`/home`, `/patients`, `/patients/:id`, `/patients/new`) + stub `/family-view` | Sense router, canvi de vista amb estat local | Hi ha navegació real entre resum, llista i detall — no es pot fer amb un sol component; link directe a un pacient concret també cal |
| Fetching/estat | `useState` + `fetch` natiu | TanStack Query o similar | Escala actual no ho justifica; CLAUDE.md demana no afegir dependències innecessàries |
| Disposició pantalla | **A — sidebar fixa** (formulari esquerra, dashboard dreta) — triat amb mockup, confirmat pel usuari | B (wizard pas a pas) / C (pestanyes Dades-Predicció-Evolució) | A dona feedback immediat en canviar una dada i manté dades+resultat junts (confiança clínica); B obliga a anar i tornar; C separa dades del resultat que generen |
| Persistència pacients | **Postgres**, backend exposa `/patients` (CRUD mínim) | (1) Sense persistència, només sessió — descartat, usuari vol recuperar pacients entre sessions. (2) Mostrar pacients reals de PRO-ACT — descartat, dades d'assaig clínic, no s'exposen | Pacients demo/sintètics introduïts pel metge, no dades restringides; Postgres ja previst a CLAUDE.md com a opció |

## Decidit (how, ja triat)

- Rutes: `/` redirigeix a `/home` (substitueix el landing page per defecte
  de Vite). `/home` (resum + alertes), `/patients` (llista), `/patients/:id`
  (detall d'un pacient), `/patients/new` (crear pacient). `/family-view`
  existeix al router com a stub ("properament") per la fase 2 — nom
  diferent de `/patients/:id` a propòsit, per no confondre "vista que veu
  el metge d'un pacient" amb "vista que veuria el pacient/família".
- Layout de `/patients/:id`: sidebar fixa esquerra (formulari pacient) +
  àrea principal dreta (corbes de risc + llista de factors) — la decisió
  de layout A (sense wizard, sense pestanyes) aplica aquí; navegar entre
  `/home` → `/patients` → `/patients/:id` és un nivell diferent (moure's
  entre pacients, no entre dades i resultat d'un mateix pacient).
- `/home`: salutació amb nom del metge (hardcoded "Bob" per v1, no login)
  + llista d'alertes. `PredictionResponse` no dona un sol número de
  "temps fins l'esdeveniment" — cal derivar-lo: per cada pacient, mirar
  a quin `timesMonths[i]` `cifGastrostomy` o `cifNiv` arriba primer a 0.5
  (el que arribi abans), i aquest és el seu "temps fins proper
  esdeveniment". No és un llindar clínic nou — és només llegir on la
  predicció pròpia del model ja diu ">50% probable", per poder-ho
  ordenar. Pacients on cap corba arriba a 0.5 dins l'horitzó de temps
  mostrat queden fora de la llista (no "alerta" si no hi ha res a prop).
  Ordenats amb el més proper primer. Si cap pacient hi entra, estat buit
  ("cap alerta ara mateix"). Clic en una alerta porta a `/patients/:id`.
- `/patients`: llista de `Patient[]` (de `listPatients()`), cada fila
  clicable → `/patients/:id`. Botó "Nou pacient" → `/patients/new`.
- `/patients/new`: el mateix dashboard que `/patients/:id` (formulari +
  corbes + factors en viu, mateix component, sense `id` encara) —
  consistent amb l'objectiu de feedback instantani, no només un
  formulari sord. En desar, crida `createPatient()` i navega a
  `/patients/:id` del pacient creat.
- Model de dades (tipus TypeScript, definit per cobrir el contracte amb
  el futur backend):

  ```ts
  interface PatientInput {
    age: number;                 // Age, Demographics
    siteOfOnset: 'bulbar' | 'limb' | 'bulbar_i_limb'; // Site_of_Onset___Bulbar / ___Limb, ALSHISTORY
    monthsSinceOnset: number;    // derivat d'Onset_Delta, ALSHISTORY
    alsfrs: {
      q3Swallowing: number;   // 0-4, ALSFRS-R — NO Q5b (és el marcador de l'esdeveniment, no un input)
      q10Respiratory: number; // 0-4, ALSFRS-R
      // altres subscores Q1,Q2,Q4,Q6-Q9 — mateix patró, afegits quan calgui
    };
    fvcPercent: number; // mitjana dels pct_of_Normal_Trial_1/2/3 no nuls (F_PROACT_FVC), un sol input al formulari
    svcPercent: number; // idem, F_PROACT_SVC
    riluzoleUse: boolean;
  }

  interface PredictionResponse {
    timesMonths: number[];
    cifGastrostomy: number[]; // incidència acumulada 0-1
    cifNiv: number[];
    drivers: { feature: string; contribution: number }[];
    // contribution > 0 → empeny cap a gastrostomia primer
    // contribution < 0 → empeny cap a VNI primer
  }
  ```

- Persistència de pacients (tipus afegit, backend encara no existeix —
  mateix patró de mock swappable que la predicció):

  ```ts
  interface Patient extends PatientInput {
    id: string;
    createdAt: string; // ISO date
  }
  ```

  `api/patients.ts`: `listPatients(): Promise<Patient[]>`,
  `getPatient(id): Promise<Patient | undefined>` (cal perquè
  `/patients/:id` ha de funcionar com a link directe, sense haver
  passat per la llista abans), `createPatient(input): Promise<Patient>`,
  `updatePatient(id, input): Promise<Patient>` — mock ara (array en
  memòria dins el mòdul), substituït per `fetch` a `/patients` quan el
  backend tingui Postgres + endpoints (tasca de backend, no bloqueja
  aquest pla de frontend — es treballa en paral·lel amb el mateix
  contracte). Backend: FastAPI (ja al stack) exposa els endpoints;
  per parlar amb Postgres, `psycopg` pla (ja instal·lat) amb SQL directe,
  sense ORM — SQLAlchemy és tema d'aprenentatge del roadmap, no cal aquí
  per un esquema d'una sola taula.

- A `/patients/:id`, canviar un valor del formulari actualitza el
  dashboard a l'instant (previsualització, en memòria local del
  component) però **no es desa sol**. Botó "Desar" crida
  `updatePatient(id, input)`; si surts de la pàgina sense desar, els
  valors tornen als que hi havia a Postgres la próxima vegada que entris.

- Pàgines: `pages/HomeView.tsx` (`/home`), `pages/PatientListView.tsx`
  (`/patients`). `components/PatientDashboard.tsx` (sidebar amb
  `PatientForm` + àrea de corbes/factors) només l'usa
  `pages/PatientDetailView.tsx` (`/patients/:id`, pacient existent, amb
  predicció en viu). **`pages/NewPatientView.tsx` (`/patients/new`) NO
  usa `PatientDashboard`** — és només `PatientForm` + botó "Desar", sense
  gràfic ni factors (decisió revertida: mostrar una predicció en viu
  sobre dades d'exemple durant la creació confonia més que ajudava).
  En desar, crida `createPatient(input)` i navega a `/patients` (la
  llista, no al detall) — el metge veu el pacient nou a la llista i hi
  entra quan vulgui per veure el dashboard complet.
- Components: `components/PatientForm.tsx`, `components/AlertList.tsx`
  (per `/home`), `components/PatientRow.tsx` (fila clicable per
  `/patients`), `components/RiskCurveChart.tsx` (Recharts, dues línies
  — blau gastrostomia / taronja VNI, paleta validada amb l'skill
  `dataviz`), `components/DriverList.tsx`.
- `api/prediction.ts` (`getPrediction(input): Promise<PredictionResponse>`,
  mock ara), `api/patients.ts` (vegeu a dalt).

- Llenguatge visual (actualitzat — supera la primera ronda de mockups):
  - Accent de marca: **verd/emerald** (no violeta→blau com es va triar
    inicialment — canvi deliberat, confirmat amb mockups de referència).
  - Tipografia: **DM Sans** (text) + **Space Grotesk** (títols/display),
    via Google Fonts — decisió explícita de sortir de "sans de sistema
    neutre" cap a una identitat visual pròpia.
  - Tema: **fosc per defecte** (no claro + fosc via `prefers-color-scheme`
    com es va decidir originalment — decisió revertida explícitament).
  - Icones funcionals, estil línia, un sol color (no decoratives, no
    il·lustracions): pulmó (llegenda VNI), estómac/sonda (llegenda
    gastrostomia), icona `i` (info, no `?`) per tooltips dels camps
    ALSFRS-R.
  - Avís visible prop del dashboard: predicció basada en model encara en
    desenvolupament/simulat — obligatori, no opcional (anti-objectiu).
  - Redacció de la predicció sempre en to d'estimació/tendència
    ("en 8 mesos, risc de gastrostomia supera el de VNI"), mai afirmació
    categòrica ("gastrostomia probable") — evita implicar més certesa
    de la que hi ha.

## Deixat al constructor (decisions menors, sense impacte en l'arquitectura)

- Fórmula exacta de la simulació mock (ha de respondre de forma visible i
  raonable als inputs, però és clarament fake — mai presentar-se com a
  model clínic validat).
- Detalls d'estil CSS (espaiat, colors concrets dins la paleta existent).
- Quins subscores ALSFRS-R concrets s'inclouen al formulari v1 (es pot
  començar amb un subconjunt rellevant i ampliar).
