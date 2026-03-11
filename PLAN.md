# Plan de construction — Adaptive Learning Platform (MVP)

## Contexte

Construction from scratch d'une webapp d'e-learning adaptatif qui remplace le parcours lineaire par une boucle adaptative continue. Chaque interaction sert a diagnostiquer, enseigner, faire pratiquer, remedier et prouver la maitrise. L'objectif est de creer un "Learning Operating System" avec un coach IA contraint pedagogiquement, une UX mobile-first et un backoffice de creation de contenu.

**Premier contenu** : Bases d'utilisation de ChatGPT.

---

## Decisions techniques validees

| Choix | Decision |
|-------|----------|
| Frontend | Next.js 14+ (App Router) |
| UI | shadcn/ui + Tailwind CSS |
| Backend/DB | Supabase (PostgreSQL + Auth + Realtime + Storage) |
| Auth | Email/password + OAuth (Google) via Supabase Auth |
| LLM | OpenAI (GPT-4o) en priorite, abstraction multi-provider pour Claude plus tard |
| Audio | Texte + STT (Whisper) + TTS (OpenAI TTS) — les deux modes disponibles |
| Algo SR | FSRS (Free Spaced Repetition Scheduler) + moteur de regles |
| i18n | Architecture prete (next-intl), contenu FR uniquement au MVP |
| Paiement | Architecture preparee (tables, hooks), pas d'implementation Stripe au MVP |
| Multi-tenant | Single tenant (admin unique) |
| Modes | Sprint (3-5 min, mobile) + Practice (10-15 min, tous devices) |
| Analytics | Stockage complet des events bruts, dashboard minimal, export CSV |
| Deploiement | Vercel (recommande, a confirmer) |
| Gamification | Intrinsic (progression, controle, utilite) + extrinsic legere (streaks, niveaux, defis, micro-recompenses) + sociale (binome, feed pedagogique) |

---

## Architecture des 8 briques

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                    │
│  Mobile-first Learner App  │  Desktop Backoffice Admin  │
└───────────────┬─────────────────────────┬───────────────┘
                │                         │
┌───────────────▼─────────────────────────▼───────────────┐
│              API LAYER (Next.js API Routes)              │
│         + Supabase Edge Functions si besoin              │
└───┬───┬───┬───┬───┬───┬───┬───┬─────────────────────────┘
    │   │   │   │   │   │   │   │
    ▼   ▼   ▼   ▼   ▼   ▼   ▼   ▼
  ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐
  │B1││B2││B3││B4││B5││B6││B7││B8│
  └──┘└──┘└──┘└──┘└──┘└──┘└──┘└──┘

B1: Competency Graph     B5: AI Tutor Layer
B2: Learner Model        B6: Assessment Engine
B3: Decision Engine      B7: Engagement Engine
B4: Content Atoms        B8: Analytics
```

---

## Phase 0 — Fondations (Semaine 1)

### 0.1 Setup projet
- `npx create-next-app@latest` avec App Router, TypeScript, Tailwind, ESLint
- Installer shadcn/ui (`npx shadcn@latest init`)
- Configurer Supabase (projet + `@supabase/supabase-js` + `@supabase/ssr`)
- Configurer next-intl (architecture i18n prete, FR par defaut)
- Structure de dossiers :

```
src/
  app/
    (learner)/          # Routes apprenant (mobile-first)
      dashboard/
      session/
      coach/
      competencies/
      profile/
    (admin)/            # Routes backoffice (desktop)
      admin/
        content/
        competencies/
        learners/
        analytics/
    api/                # API Routes
      ai/
      assessment/
      learning/
    layout.tsx
  lib/
    supabase/           # Client, server, middleware
    ai/                 # Abstraction LLM (OpenAI d'abord)
    fsrs/               # Algorithme FSRS
    engine/             # Decision engine (regles)
  components/
    ui/                 # shadcn/ui
    learner/            # Composants apprenant
    admin/              # Composants backoffice
    shared/             # Composants partages
  types/                # Types TypeScript
  hooks/                # Custom hooks
  i18n/                 # Fichiers de traduction
```

### 0.2 Schema de base de donnees Supabase

```sql
-- BRIQUE 1: Competency Graph
competencies (
  id, parent_id, title, description, level_in_tree,
  prerequisite_ids[], difficulty_range, tags[], created_by
)

-- BRIQUE 2: Learner Model
learner_profiles (
  id, user_id, current_competency_levels JSONB,
  error_patterns JSONB, preferred_formats[],
  retention_profile JSONB, avg_session_duration,
  dominant_device, motivation_score, created_at, updated_at
)

-- BRIQUE 4: Content Atoms
learning_atoms (
  id, competency_id, type ENUM(notion, example, counter_example,
    question, case_study, simulation, recall, video_capsule,
    real_challenge, conversation),
  content JSONB, difficulty, duration_seconds, format,
  context_tags[], cognitive_load, prerequisites[],
  created_by, status, created_at
)

-- BRIQUE 5: AI Tutor
ai_conversations (
  id, user_id, atom_id, competency_id, session_id,
  messages JSONB, mode, pedagogical_protocol,
  outcome, created_at
)

-- BRIQUE 6: Assessment
assessment_results (
  id, user_id, atom_id, competency_id,
  response JSONB, score, time_spent_seconds,
  error_type, feedback_given, mastery_delta,
  created_at
)

-- FSRS
fsrs_cards (
  id, user_id, competency_id, atom_id,
  stability, difficulty, due_date,
  last_review, reps, lapses, state,
  created_at, updated_at
)

-- BRIQUE 7: Engagement
user_streaks (id, user_id, current_streak, longest_streak, last_activity_date)
user_achievements (id, user_id, achievement_type, data JSONB, earned_at)
weekly_challenges (id, user_id, challenge JSONB, progress, target, week_start)

-- BRIQUE 8: Analytics (events bruts)
learning_events (
  id, user_id, event_type, payload JSONB,
  device, session_id, created_at
)

-- Sessions
learning_sessions (
  id, user_id, mode ENUM(sprint, practice),
  device, started_at, ended_at,
  atoms_completed, competencies_touched[]
)

-- Paiement (architecture preparee)
subscriptions (
  id, user_id, plan, status,
  stripe_customer_id, stripe_subscription_id,
  current_period_start, current_period_end
)
```

### 0.3 Auth
- Supabase Auth avec email/password + Google OAuth
- Middleware Next.js pour proteger les routes
- Role-based : `admin` (backoffice) et `learner` (app)
- RLS (Row Level Security) sur toutes les tables

---

## Phase 1 — Brique 1 & 4 : Graphe de competences + Atomes de contenu (Semaine 2)

### Backoffice admin (desktop)

**1.1 CRUD Competences**
- Arborescence de competences (macro > sous-competences)
- Editeur : titre, description, prerequis, niveau de difficulte, tags
- Visualisation du graphe (arbre ou liste indentee pour le MVP)
- Drag & drop pour reorganiser

**1.2 CRUD Atomes d'apprentissage**
- Formulaire de creation par type d'atome :
  - Question (QCM, reponse ouverte, decision argumentee)
  - Cas pratique (scenario + question)
  - Simulation conversationnelle (prompt systeme + contexte)
  - Notion (texte + exemple)
  - Rappel (version courte d'une notion)
  - Defi reel (mission terrain)
- Champs de metadata : competence liee, difficulte, duree, format, contexte, charge cognitive
- Preview de l'atome tel que l'apprenant le verra
- Statut : brouillon / publie

---

## Phase 2 — Brique 2 & 3 : Modele apprenant + Moteur de decision (Semaine 3)

### 2.1 Diagnostic initial (hybride)
- Phase 1 : 3-4 questions structurees rapides (auto-positionnement, contexte d'usage, objectifs)
- Phase 2 : 2-3 echanges avec le coach IA qui pose des questions adaptatives selon les premieres reponses
- Le coach evalue le niveau en temps reel et affine le profil
- Detection du device et contexte
- Creation du profil apprenant
- Donne le ton de la plateforme des le premier contact

### 2.2 Learner Model
- Profil vivant mis a jour apres chaque interaction
- Maitrise par competence (0-100%)
- Patterns d'erreurs detectes
- Formats preferes (inferes par performance)
- Profil de retention (parametres FSRS)
- Estimation de fatigue / disponibilite

### 2.3 FSRS Implementation
- Port de l'algorithme FSRS (ts-fsrs ou implementation custom)
- Parametres par apprenant (stability, difficulty, retrievability)
- Scheduling : quand revoir chaque competence/atome
- Integration avec le modele apprenant

### 2.4 Decision Engine (moteur de regles)
- Input : etat apprenant + objectif + temps dispo + device + historique
- Regles :
  - Si competence fragile + mobile → Sprint recall
  - Si competence en cours + desktop → Practice simulation
  - Si FSRS due → priorite au rappel espace
  - Si streak d'erreurs → remediation (exemples, reformulation)
  - Si maitrise stable → interleaving (melanger competences)
  - Si nouveau → worked examples puis fading
- Output : prochaine activite optimale (atome + difficulte + format)

---

## Phase 3 — Brique 5 : Coach IA (Semaine 4)

### 3.1 Abstraction LLM
- Interface `AIProvider` avec methodes `chat()`, `evaluate()`, `generateVariant()`
- Implementation OpenAI (GPT-4o)
- Placeholder pour Claude
- Gestion du streaming

### 3.2 Protocoles pedagogiques
- System prompts contraints par role :
  - **Tuteur socratique** : guide par questions, ne donne pas la reponse, dose l'aide
  - **Simulateur** : joue un role (client, manager...), adapte le niveau, varie les reactions
  - **Correcteur qualitatif** : evalue reponse ouverte, feedback specifique et actionnable
  - **Compagnon metacognitif** : aide l'apprenant a comprendre comment il apprend
- Regles strictes :
  - Ne jamais donner la solution trop tot
  - Limiter la longueur des reponses
  - Signaler l'incertitude
  - Provoquer l'effort utile (productive failure)

### 3.3 Audio (STT + TTS)
- STT : OpenAI Whisper API pour transcrire l'audio apprenant
- TTS : OpenAI TTS API pour faire parler le coach
- Toggle texte/audio dans l'interface
- Streaming audio pour TTS (reponse progressive)
- UX mobile : bouton enregistrer, visualisation waveform, lecture auto

### 3.4 Interface Coach
- Chat conversationnel (texte + audio)
- Contexte pedagogique injecte automatiquement (competence, niveau, historique)
- Indicateurs visuels : "le coach reflechit", type de feedback
- Historique des conversations

---

## Phase 4 — Brique 6 : Assessment Engine (Semaine 5)

### 4.1 Types d'evaluation
- QCM intelligent (distracteurs bases sur les erreurs frequentes)
- Reponse ouverte evaluee par LLM (avec rubric)
- Decision argumentee (scenario + justification)
- Simulation conversationnelle scoree
- Oral evalue (STT + LLM)

### 4.2 Feedback
- Specifique et immediat (pas juste "incorrect")
- Explique ou ca coince, pourquoi, quelle action ensuite
- Adapte au niveau de l'apprenant
- Differencie : erreur de comprehension, erreur d'application, oubli, misconception

### 4.3 Preuve de maitrise
- Seuil de maitrise par competence (configurable en backoffice)
- Plusieurs preuves necessaires (pas un seul quiz)
- Performance maintenue dans le temps (via FSRS)
- Transfert : reussir sur un nouveau contexte

---

## Phase 5 — UX Apprenant : Sprint & Practice (Semaine 6-7)

### 5.1 Ecran d'accueil mobile — "Ce qui te fera progresser maintenant"
- Session recommandee (Sprint ou Practice selon contexte)
- Rappel espace en attente
- Defi du jour
- Progression de maitrise (barre par competence)
- Streak actuel
- Quick actions : "J'ai 3 min" / "J'ai 10 min"

### 5.2 Mode Sprint (3-5 min, mobile-first)
- Flow continu sans navigation :
  1. Mini-defi contextualise (question, decision, correction)
  2. Reponse (texte, audio, choix argumente)
  3. Feedback IA immediat
  4. Rappel d'une notion vue precedemment (spaced repetition)
  5. Mission ultra-courte reelle (optionnel)
- Transition fluide entre atomes
- Indicateur de progression dans la session
- Fin de session : resume + XP gagnes + prochaine revision

### 5.3 Mode Practice (10-15 min, tous devices)
- Simulation conversationnelle avec le coach IA
- Cas pratique guide (scenario + etapes)
- Exercice avec documents (desktop)
- Debrief metacognitif en fin de session
- Correction detaillee avec pistes d'amelioration

### 5.4 Carte de competences
- Visualisation des forces / fragilites
- Preuves de maitrise par competence
- Competences en consolidation vs maitrisees
- Navigation vers les competences a travailler

### 5.5 Studio personnel
- Traces d'apprentissage (historique)
- Erreurs recurrentes identifiees
- Recommandations du systeme
- Objectifs personnels

---

## Phase 6 — Brique 7 : Engagement Engine (Semaine 8)

### 6.1 Motivation intrinseque
- Progression visible par competence (barres, pourcentages)
- Sentiment de controle (choix de mode, de duree, de competence)
- Feedback d'utilite ("cette competence t'a aide a...")
- Contextualisation metier

### 6.2 Motivation extrinseque legere
- Streak intelligent (recompense la pratique utile, pas l'ouverture vide)
- Niveaux de maitrise (debutant → competent → expert par competence)
- Defis hebdomadaires (objectif personnalise)
- Micro-recompenses visuelles sobres (animations legeres a chaque progression)
- XP lies a l'effort et la qualite, pas au volume

### 6.3 Motivation sociale (V2 — hors MVP strict)
- Binome d'apprentissage
- Comparaison a soi-meme d'abord
- Defis d'equipe
- Feed pedagogique

### 6.4 Notifications
- Rappels intelligents bases sur FSRS (timing optimal)
- Pas de notifications agressives
- "Ton rappel de [competence] est pret" plutot que "Tu n'as pas ouvert l'app!"

---

## Phase 7 — Brique 8 : Analytics + Polish (Semaine 9)

### 7.1 Stockage events
- Tous les events d'apprentissage en table `learning_events`
- Payload JSONB flexible pour chaque type d'event
- Indexation par user, type, date

### 7.2 Dashboard admin minimal
- Nombre d'apprenants actifs
- Repartition par competence
- Taux de maitrise moyen
- Erreurs les plus frequentes
- Export CSV des donnees brutes

### 7.3 Polish global
- PWA (service worker, manifest) pour experience mobile native-like
- Offline partiel (cache des atomes charges)
- Performance (optimistic updates, skeleton loading)
- Accessibilite (contraste, taille texte, navigation clavier)
- Tests E2E sur les parcours critiques

---

## Fichiers critiques a creer

| Fichier | Role |
|---------|------|
| `src/lib/ai/provider.ts` | Abstraction LLM multi-provider |
| `src/lib/ai/openai.ts` | Implementation OpenAI |
| `src/lib/ai/protocols.ts` | System prompts pedagogiques |
| `src/lib/fsrs/index.ts` | Algorithme FSRS |
| `src/lib/engine/decision.ts` | Moteur de decision pedagogique |
| `src/lib/engine/rules.ts` | Regles du moteur de decision |
| `src/lib/supabase/client.ts` | Client Supabase (browser) |
| `src/lib/supabase/server.ts` | Client Supabase (server) |
| `src/lib/supabase/middleware.ts` | Auth middleware |
| `src/app/(learner)/dashboard/page.tsx` | Home apprenant |
| `src/app/(learner)/session/[mode]/page.tsx` | Session Sprint/Practice |
| `src/app/(learner)/coach/page.tsx` | Interface coach IA |
| `src/app/(admin)/admin/content/page.tsx` | CRUD atomes |
| `src/app/(admin)/admin/competencies/page.tsx` | CRUD competences |
| `supabase/migrations/001_initial_schema.sql` | Schema DB complet |

---

## Verification et tests

### Contenu pre-seed "ChatGPT Basics"
- Graphe de competences pre-charge :
  - Macro : "Utiliser ChatGPT efficacement"
    - Comprendre ce qu'est un LLM (et ses limites)
    - Rediger un prompt clair
    - Donner du contexte au modele
    - Iterer sur une reponse
    - Choisir le bon format de sortie
    - Utiliser ChatGPT pour des taches concretes (email, synthese, brainstorm...)
- 15-20 atomes d'apprentissage pre-crees (questions, cas, simulations)
- Editables et completables via le backoffice

### Tests fonctionnels
- Verifier le contenu pre-seed via le backoffice, l'editer
- Creer 10-15 atomes d'apprentissage varies (questions, cas, simulations)
- S'inscrire comme apprenant, passer le diagnostic
- Lancer un Sprint mobile (verifier le flow complet)
- Lancer une Practice avec simulation IA
- Verifier que le FSRS programme correctement les revisions
- Verifier que le moteur de decision adapte les recommandations
- Tester audio (STT + TTS) sur mobile

### Tests techniques
- RLS Supabase : un apprenant ne voit que ses donnees
- Performance : chargement < 2s sur mobile 3G
- Responsive : tester sur iPhone SE, iPhone 14, iPad, desktop
- Streaming LLM : reponse progressive sans lag perceptible
- Audio : enregistrement + playback sans coupure

### Outils de test
- Vitest pour les tests unitaires (FSRS, engine, AI provider)
- Playwright pour les tests E2E
- Lighthouse pour la performance et l'accessibilite
- Preview MCP pour verification visuelle en cours de dev
