# Plan : Onboarding personnalisé & adaptation du contenu au profil apprenant

## Problème actuel

L'onboarding ne collecte que 4 questions génériques (expérience, objectif, temps, contexte).
Aucune donnée personnelle (âge, métier, centres d'intérêt) n'est stockée ni utilisée.
Les exercices sont identiques pour tous les apprenants, indépendamment de leur profil.

## Architecture cible

```
┌─────────────────────────────────────┐
│         ONBOARDING enrichi          │
│  Étape 1: Qui es-tu ? (identité)    │
│  Étape 2: Pourquoi ? (motivation)   │
│  Étape 3: Diagnostic (existant)     │
│  Étape 4: Résumé personnalisé       │
└──────────────┬──────────────────────┘
               │ learner_persona JSONB
               ▼
┌─────────────────────────────────────┐
│        learner_profiles             │
│  + learner_persona: {               │
│      display_name, age_range,       │
│      profession, industry,          │
│      interests, learning_goal,      │
│      goal_detail, preferred_tone    │
│    }                                │
└──────────────┬──────────────────────┘
               │ injecté dans
               ▼
┌─────────────────────────────────────┐
│     AI Prompts (contextual)         │
│  Évaluation, Simulation, Coach,     │
│  Génération dynamique d'exemples    │
│  → "Martin, 45 ans, marketing,     │
│     veut utiliser ChatGPT au travail│
│     → exemples liés au marketing"   │
└─────────────────────────────────────┘
```

## Étapes d'implémentation

---

### Phase 1 : Modèle de données — `learner_persona`

**Fichier** : `supabase/migrations/008_learner_persona.sql`

```sql
ALTER TABLE learner_profiles
ADD COLUMN IF NOT EXISTS learner_persona JSONB NOT NULL DEFAULT '{}';
```

**Fichier** : `src/types/database.ts`

Ajouter l'interface :
```typescript
interface LearnerPersona {
  display_name?: string        // "Martin"
  age_range?: 'child' | 'teen' | 'young_adult' | 'adult' | 'senior'
  profession?: string          // "Responsable marketing" (texte libre)
  industry?: string            // "Marketing digital" (texte libre)
  interests?: string[]         // ["football", "cuisine", "voyages"]
  learning_goal?: string       // "professional" | "personal" | "academic" | "curiosity"
  goal_detail?: string         // Texte libre : "Automatiser mes tâches de reporting"
  preferred_tone?: 'casual' | 'professional' | 'academic' // Ton des interactions
}
```

Ajouter le champ à `LearnerProfile` :
```typescript
learner_persona: LearnerPersona
```

---

### Phase 2 : Refonte de l'onboarding en multi-étapes

**Fichier** : `src/app/(learner)/onboarding/page.tsx` — réécriture complète

Le nouvel onboarding se décompose en **4 étapes** avec des transitions fluides :

**Étape 1 — "Faisons connaissance"** (nouveau)
- Prénom (texte libre, optionnel)
- Tranche d'âge (boutons : Enfant/Ado/Jeune adulte/Adulte/Senior)
- Profession ou situation (texte libre avec placeholder contextuel : "Étudiant", "Marketing", "Retraité"...)
- Centres d'intérêt (saisie de tags, 3 max, avec suggestions : sport, musique, cuisine, tech, art, voyages, gaming, nature, lecture, business...)

**Étape 2 — "Pourquoi veux-tu apprendre ?"** (nouveau)
- Objectif principal (boutons : Pro / Perso / Études / Curiosité)
- Détail libre : "Décris en une phrase ce que tu aimerais accomplir" (textarea courte)
- Ton préféré (boutons : Décontracté / Professionnel / Académique)

**Étape 3 — Diagnostic** (existant, inchangé)
- Niveau d'expérience
- Priorité d'apprentissage
- Temps disponible
- Contexte d'utilisation

**Étape 4 — Récapitulatif personnalisé** (nouveau)
- Affiche un résumé visuel : "Martin, 45 ans, Marketing — Tu veux maîtriser ChatGPT pour automatiser tes tâches de reporting. On va adapter tes exercices à ton univers pro !"
- Mascotte qui "réagit" au profil
- Bouton "C'est parti !" → sauvegarde + redirection dashboard

**Design** : Chaque étape est une "card" plein écran avec animation slide-left, même style que l'actuel mais enrichi.

---

### Phase 3 : API Onboarding enrichie

**Fichier** : `src/app/api/learner/onboarding/route.ts` — modification

Le POST reçoit maintenant :
```json
{
  "persona": {
    "display_name": "Martin",
    "age_range": "adult",
    "profession": "Responsable marketing",
    "industry": "Marketing digital",
    "interests": ["data", "automatisation", "réseaux sociaux"],
    "learning_goal": "professional",
    "goal_detail": "Automatiser mes tâches de reporting avec ChatGPT",
    "preferred_tone": "professional"
  },
  "diagnostic": {
    "experience": "beginner",
    "goal": "work",
    "time": "10min",
    "context": "work"
  }
}
```

L'API stocke `learner_persona` dans le profil en plus des données diagnostiques existantes.

**Fichier** : `src/app/api/learner/persona/route.ts` — nouveau

- `GET` : retourne la persona de l'apprenant
- `PATCH` : met à jour la persona (pour permettre la modification depuis le profil)

---

### Phase 4 : Injection du contexte apprenant dans les prompts IA

C'est le coeur de la personnalisation. On modifie `buildContextualPrompt` dans `protocols.ts` pour injecter la persona.

**Fichier** : `src/lib/ai/protocols.ts` — modification

Ajouter un paramètre `persona?: LearnerPersona` à `buildContextualPrompt` et générer un bloc de contexte :

```
PROFIL DE L'APPRENANT:
- Prénom : Martin
- Tranche d'âge : Adulte (35-55 ans)
- Profession : Responsable marketing
- Secteur : Marketing digital
- Centres d'intérêt : data, automatisation, réseaux sociaux
- Objectif : Automatiser ses tâches de reporting avec ChatGPT
- Ton préféré : Professionnel

INSTRUCTIONS DE PERSONNALISATION:
- Utilise des exemples concrets liés au marketing et à l'automatisation
- Adapte le vocabulaire au contexte professionnel
- Quand tu donnes un exemple, utilise des scénarios de reporting ou de campagne marketing
- Tutoie l'apprenant et appelle-le par son prénom si naturel
```

Pour un enfant de 10 ans qui aime le foot :
```
PROFIL DE L'APPRENANT:
- Prénom : Lucas
- Tranche d'âge : Enfant (8-12 ans)
- Centres d'intérêt : football, jeux vidéo
- Objectif : S'améliorer en maths à l'école
- Ton préféré : Décontracté

INSTRUCTIONS DE PERSONNALISATION:
- Utilise un langage simple et adapté à un enfant
- Fais des analogies avec le football quand c'est possible
- Rends les exercices ludiques et engageants
- Tutoie Lucas et encourage-le régulièrement
```

---

### Phase 5 : Propagation dans toute la chaîne IA

**5a. Évaluation des réponses**

**Fichier** : `src/lib/assessment/engine.ts` — modification

Ajouter `persona` en paramètre optionnel de `evaluate()`. Le passer dans les appels `ai.evaluate()` pour que l'évaluateur IA adapte son feedback :
- Vocabulaire adapté à l'âge et au ton
- Exemples correctifs en lien avec les intérêts/métier

**5b. Coach / Tuteur socratique**

**Fichier** : `src/app/api/coach/chat/route.ts` — modification

Charger la persona de l'apprenant et l'injecter dans le system prompt du coach. Le tuteur pourra :
- Appeler l'apprenant par son prénom
- Donner des analogies liées à ses centres d'intérêt
- Adapter le registre de langue

**5c. Simulations**

**Fichier** : `src/components/session/simulation-atom.tsx` + `src/app/api/simulation/chat/route.ts` — modification

Le simulateur reçoit la persona pour adapter les scénarios au contexte professionnel de l'apprenant.

**5d. Décision Engine — contexte enrichi**

**Fichier** : `src/lib/engine/decision-engine.ts` — modification mineure

Ajouter `persona` au `DecisionContext` pour que des règles futures puissent en tenir compte (ex: privilégier les cas d'étude liés à l'industrie de l'apprenant).

---

### Phase 6 : Page profil — édition de la persona

**Fichier** : `src/app/(learner)/profile/page.tsx` — modification

Ajouter une section "Mon profil" éditable qui permet de modifier :
- Prénom, profession, centres d'intérêt, objectif
- Toggle ton (décontracté/pro/académique)
- Sauvegarde via `PATCH /api/learner/persona`

---

### Phase 7 : Accueil personnalisé sur le dashboard

**Fichier** : `src/app/(learner)/dashboard/page.tsx` — modification mineure

- Utiliser `display_name` dans le message d'accueil : "Bonjour Martin ! 👋"
- Adapter les recommandations en fonction de `learning_goal` et `goal_detail`

---

## Résumé des fichiers impactés

| Fichier | Action |
|---------|--------|
| `supabase/migrations/008_learner_persona.sql` | CRÉER |
| `src/types/database.ts` | MODIFIER (ajouter LearnerPersona) |
| `src/app/(learner)/onboarding/page.tsx` | RÉÉCRIRE (multi-étapes) |
| `src/app/api/learner/onboarding/route.ts` | MODIFIER (accepter persona) |
| `src/app/api/learner/persona/route.ts` | CRÉER |
| `src/lib/ai/protocols.ts` | MODIFIER (injection persona) |
| `src/lib/assessment/engine.ts` | MODIFIER (persona dans évaluation) |
| `src/app/api/coach/chat/route.ts` | MODIFIER (persona dans system prompt) |
| `src/app/api/simulation/chat/route.ts` | MODIFIER (persona dans simulation) |
| `src/lib/engine/decision-engine.ts` | MODIFIER (persona dans context) |
| `src/lib/learner/model.ts` | MODIFIER (getPersona helper) |
| `src/app/(learner)/profile/page.tsx` | MODIFIER (section persona éditable) |
| `src/app/(learner)/dashboard/page.tsx` | MODIFIER (accueil personnalisé) |

## Ordre d'exécution recommandé

1. **Phase 1** (DB + types) → 2. **Phase 2** (UI onboarding) → 3. **Phase 3** (API) → 4. **Phase 4** (protocols.ts) → 5. **Phase 5** (propagation IA) → 6. **Phase 6** (profil) → 7. **Phase 7** (dashboard)

Chaque phase est testable indépendamment. La valeur est délivrée progressivement : dès la Phase 4, les exercices sont personnalisés.
