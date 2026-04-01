-- Seed: ChatGPT Basics - Compétences et atomes d'apprentissage
-- Ce script crée le graphe de compétences et les atomes initiaux

-- On récupère l'ID de l'admin
DO $$
DECLARE
  admin_id UUID;
  macro_id UUID;
  comp_llm_id UUID;
  comp_prompt_id UUID;
  comp_context_id UUID;
  comp_iterate_id UUID;
  comp_format_id UUID;
  comp_tasks_id UUID;
BEGIN
  SELECT id INTO admin_id FROM auth.users WHERE email = 'fmorand@me.com';

  IF admin_id IS NULL THEN
    RAISE EXCEPTION 'Admin user not found';
  END IF;

  -- ============================================================
  -- COMPÉTENCES
  -- ============================================================

  -- Macro compétence racine
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), NULL, 'Utiliser ChatGPT efficacement', 'Maîtriser les bases d''utilisation de ChatGPT pour être autonome et efficace', 'macro', '{}', ARRAY[1,10], ARRAY['chatgpt','ia','débutant'], 0, admin_id)
  RETURNING id INTO macro_id;

  -- Sous-compétence 1: Comprendre les LLM
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Comprendre ce qu''est un LLM', 'Savoir ce qu''est un modèle de langage, ses capacités et ses limites', 'sub', '{}', ARRAY[1,3], ARRAY['llm','fondamentaux'], 0, admin_id)
  RETURNING id INTO comp_llm_id;

  -- Sous-compétence 2: Rédiger un prompt
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Rédiger un prompt clair', 'Formuler des instructions précises et efficaces', 'sub', ARRAY[comp_llm_id]::UUID[], ARRAY[2,6], ARRAY['prompt','rédaction'], 1, admin_id)
  RETURNING id INTO comp_prompt_id;

  -- Sous-compétence 3: Donner du contexte
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Donner du contexte au modèle', 'Fournir les informations nécessaires pour obtenir une réponse pertinente', 'sub', ARRAY[comp_prompt_id]::UUID[], ARRAY[3,7], ARRAY['contexte','prompt avancé'], 2, admin_id)
  RETURNING id INTO comp_context_id;

  -- Sous-compétence 4: Itérer sur une réponse
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Itérer sur une réponse', 'Affiner et améliorer les résultats par des échanges successifs', 'sub', ARRAY[comp_prompt_id]::UUID[], ARRAY[4,8], ARRAY['itération','conversation'], 3, admin_id)
  RETURNING id INTO comp_iterate_id;

  -- Sous-compétence 5: Choisir le bon format
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Choisir le bon format de sortie', 'Demander le format de réponse adapté (liste, tableau, code, etc.)', 'sub', ARRAY[comp_prompt_id]::UUID[], ARRAY[3,7], ARRAY['format','sortie'], 4, admin_id)
  RETURNING id INTO comp_format_id;

  -- Sous-compétence 6: Tâches concrètes
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Utiliser ChatGPT pour des tâches concrètes', 'Email, synthèse, brainstorm, analyse, rédaction...', 'sub', ARRAY[comp_prompt_id, comp_context_id]::UUID[], ARRAY[4,9], ARRAY['tâches','pratique','application'], 5, admin_id)
  RETURNING id INTO comp_tasks_id;

  -- ============================================================
  -- ATOMES D'APPRENTISSAGE
  -- ============================================================

  -- === Compétence 1: Comprendre les LLM ===

  -- Atome 1: Notion - Qu'est-ce qu'un LLM
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_llm_id, 'notion', '{
    "explanation": "Un LLM (Large Language Model) est un programme informatique entraîné sur d''énormes quantités de texte. Il prédit le mot suivant le plus probable dans une phrase. ChatGPT est un LLM conversationnel : il génère du texte qui ressemble à ce qu''un humain écrirait, mais il ne \"comprend\" pas vraiment — il fait de la prédiction statistique très sophistiquée.",
    "example": "Quand vous demandez \"Quelle est la capitale de la France ?\", ChatGPT ne \"sait\" pas la réponse. Il a vu des millions de fois le pattern \"capitale de la France → Paris\" dans ses données d''entraînement et prédit que \"Paris\" est la suite la plus probable.",
    "counter_example": "ChatGPT n''est PAS un moteur de recherche. Il ne va pas chercher l''information en temps réel sur internet (sauf avec la fonctionnalité de navigation web). Il génère sa réponse à partir de ses données d''entraînement.",
    "key_takeaway": "ChatGPT prédit du texte probable, il ne pense pas. C''est un outil puissant mais qui peut se tromper avec assurance."
  }', 2, 180, 'text', ARRAY['fondamentaux'], 'low', '{}', admin_id, 'published');

  -- Atome 2: Question QCM - Limites des LLM
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_llm_id, 'question', '{
    "type": "mcq",
    "question": "ChatGPT vous donne une réponse très détaillée et confiante sur un sujet technique. Quelle attitude adopter ?",
    "options": [
      {"text": "Faire confiance car la réponse est détaillée", "correct": false, "feedback": "Attention ! Le niveau de détail n''est pas un indicateur de fiabilité. ChatGPT peut générer des informations fausses avec beaucoup d''assurance (hallucination)."},
      {"text": "Vérifier les informations clés auprès de sources fiables", "correct": true, "feedback": "Exact ! ChatGPT peut ''halluciner'' (inventer des faits plausibles). Toujours vérifier les informations critiques."},
      {"text": "Ignorer la réponse car l''IA n''est pas fiable", "correct": false, "feedback": "Ce serait dommage ! ChatGPT est souvent pertinent, mais il faut garder un esprit critique et vérifier."},
      {"text": "Reposer la même question pour voir si la réponse change", "correct": false, "feedback": "Reposer la question peut donner une réponse différente, mais pas forcément plus fiable. Mieux vaut vérifier avec des sources externes."}
    ]
  }', 3, 90, 'text', ARRAY['limites','hallucination'], 'medium', '{}', admin_id, 'published');

  -- Atome 3: Rappel - LLM
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_llm_id, 'recall', '{
    "prompt": "Comment fonctionne fondamentalement un LLM comme ChatGPT ?",
    "expected_answer": "Un LLM prédit le mot suivant le plus probable dans une séquence de texte. Il est entraîné sur de grandes quantités de données textuelles et fait de la prédiction statistique.",
    "hints": ["Pensez au mécanisme de base : que fait-il avec les mots ?", "C''est lié à de la statistique, pas à de la compréhension"]
  }', 1, 60, 'text', ARRAY['fondamentaux'], 'low', '{}', admin_id, 'published');

  -- === Compétence 2: Rédiger un prompt clair ===

  -- Atome 4: Notion - Structure d'un bon prompt
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_prompt_id, 'notion', '{
    "explanation": "Un bon prompt suit une structure simple : Rôle + Tâche + Contraintes. Le Rôle définit qui est ChatGPT (expert, professeur, rédacteur...). La Tâche précise ce que vous voulez obtenir. Les Contraintes cadrent le format, le ton, la longueur, etc.",
    "example": "\"Tu es un rédacteur marketing senior. Rédige un email de relance pour un client qui n''a pas répondu depuis 2 semaines. Ton professionnel mais chaleureux, maximum 5 phrases.\"",
    "counter_example": "\"Écris un email\" → Trop vague ! ChatGPT ne sait pas pour qui, pourquoi, quel ton, quelle longueur. Le résultat sera générique.",
    "key_takeaway": "Structure : Rôle + Tâche + Contraintes = prompt efficace."
  }', 3, 180, 'text', ARRAY['prompt','structure'], 'medium', '{}', admin_id, 'published');

  -- Atome 5: Question QCM - Identifier un bon prompt
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_prompt_id, 'question', '{
    "type": "mcq",
    "question": "Quel prompt est le plus susceptible de donner un bon résultat ?",
    "options": [
      {"text": "Fais-moi un résumé", "correct": false, "feedback": "Trop vague : résumé de quoi ? Quelle longueur ? Quel public ?"},
      {"text": "Tu es un assistant pédagogique. Résume ce texte en 3 points clés pour un étudiant de licence. Utilise un langage simple.", "correct": true, "feedback": "Parfait ! Ce prompt a un rôle (assistant pédagogique), une tâche (résumer en 3 points), un public (étudiant) et une contrainte (langage simple)."},
      {"text": "Résume ce texte en utilisant des mots compliqués pour impressionner mon prof", "correct": false, "feedback": "La tâche est claire mais la contrainte (mots compliqués) va probablement dégrader la qualité plutôt que l''améliorer."},
      {"text": "Je voudrais que tu fasses un résumé s''il te plaît merci beaucoup", "correct": false, "feedback": "La politesse ne nuit pas mais ne remplace pas la précision. Il manque toutes les informations essentielles (quoi, pour qui, format)."}
    ]
  }', 4, 90, 'text', ARRAY['prompt','bonnes pratiques'], 'medium', '{}', admin_id, 'published');

  -- Atome 6: Défi réel - Écrire son premier prompt structuré
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_prompt_id, 'real_challenge', '{
    "mission": "Rédigez un prompt structuré (Rôle + Tâche + Contraintes) pour une tâche de votre quotidien professionnel.",
    "instructions": "1. Identifiez une tâche que vous faites régulièrement (email, compte-rendu, analyse...)\n2. Définissez un rôle pour ChatGPT\n3. Décrivez précisément la tâche\n4. Ajoutez au moins 2 contraintes (ton, longueur, format, public...)\n5. Testez votre prompt dans ChatGPT et observez le résultat",
    "expected_outcome": "Un prompt de 2-4 phrases qui produit un résultat directement utilisable dans votre contexte professionnel.",
    "reflection_questions": ["Le résultat est-il utilisable tel quel ?", "Que changeriez-vous dans votre prompt pour améliorer le résultat ?", "Quel rôle a été le plus utile ?"]
  }', 5, 300, 'text', ARRAY['prompt','pratique'], 'high', '{}', admin_id, 'published');

  -- === Compétence 3: Donner du contexte ===

  -- Atome 7: Notion - L'importance du contexte
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_context_id, 'notion', '{
    "explanation": "ChatGPT ne connaît rien de votre situation spécifique. Plus vous lui donnez de contexte, plus sa réponse sera pertinente. Le contexte inclut : qui vous êtes, pour qui vous travaillez, quel est le problème exact, quelles tentatives précédentes, quel résultat attendu.",
    "example": "\"Je suis responsable formation dans une PME de 50 personnes. Je dois convaincre mon directeur d''investir dans un outil de e-learning. Il est sceptique sur le ROI. Aide-moi à préparer 3 arguments chiffrés.\"",
    "counter_example": "\"Donne-moi des arguments pour le e-learning\" → Sans contexte, ChatGPT donnera des arguments génériques qui ne convaincront personne.",
    "key_takeaway": "Le contexte est le carburant de la pertinence. Plus vous en donnez, meilleur est le résultat."
  }', 4, 180, 'text', ARRAY['contexte','pertinence'], 'medium', '{}', admin_id, 'published');

  -- Atome 8: Cas pratique - Ajouter du contexte
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_context_id, 'case_study', '{
    "scenario": "Vous êtes community manager pour une marque de cosmétiques bio. Votre manager vous demande de rédiger un post LinkedIn pour annoncer le lancement d''un nouveau sérum anti-âge. Vous savez que votre audience est composée à 70% de femmes de 35-55 ans, professionnelles urbaines.",
    "context": "La marque se positionne sur la transparence des ingrédients et le respect de l''environnement. Le sérum contient de l''acide hyaluronique bio et coûte 45€.",
    "questions": [
      {"question": "Rédigez le prompt que vous donneriez à ChatGPT en incluant tout le contexte nécessaire.", "rubric": "Le prompt doit inclure : le rôle, le canal (LinkedIn), la cible, le positionnement de la marque, les détails produit, et des contraintes de format."},
      {"question": "Quel élément de contexte serait le plus impactant à ajouter pour améliorer encore le résultat ?", "rubric": "Exemples de posts LinkedIn performants de la marque, tone of voice guidelines, ou données sur ce qui engage le plus cette audience."}
    ]
  }', 5, 300, 'text', ARRAY['contexte','cas pratique'], 'high', '{}', admin_id, 'published');

  -- Atome 9: Question ouverte - Contexte
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_context_id, 'question', '{
    "type": "open",
    "question": "Vous voulez demander à ChatGPT de rédiger un email de candidature. Listez les 5 éléments de contexte les plus importants à fournir.",
    "rubric": "L''apprenant doit identifier des éléments comme : le poste visé, l''entreprise, son expérience pertinente, le ton souhaité, ce qui le différencie.",
    "expected_elements": ["Le poste et l''entreprise visés", "L''expérience et compétences pertinentes du candidat", "Le ton souhaité (formel, dynamique...)", "Des éléments différenciants", "Le format attendu (longueur, structure)"]
  }', 4, 120, 'text', ARRAY['contexte'], 'medium', '{}', admin_id, 'published');

  -- === Compétence 4: Itérer sur une réponse ===

  -- Atome 10: Notion - L'art de l'itération
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_iterate_id, 'notion', '{
    "explanation": "La première réponse de ChatGPT est rarement parfaite — et c''est normal ! L''itération consiste à affiner progressivement le résultat en donnant des retours précis. C''est comme diriger un collaborateur : plus vos retours sont spécifiques, plus le résultat s''améliore.",
    "example": "1er prompt : \"Rédige un email de relance\"\nRéponse trop formelle → \"Rends le ton plus décontracté, comme si on parlait à un collègue\"\nTrop long → \"Raccourcis à 3 phrases maximum\"\nManque un CTA → \"Ajoute une question directe à la fin pour inciter à répondre\"",
    "counter_example": "\"C''est pas bon, refais\" → Ce feedback ne dit rien à ChatGPT sur ce qui ne va pas ni ce que vous voulez. Il va juste produire une variante aléatoire.",
    "key_takeaway": "Itérer = donner des retours précis sur ce qui manque ou ce qui doit changer. Jamais juste \"refais\"."
  }', 5, 180, 'text', ARRAY['itération','feedback'], 'medium', '{}', admin_id, 'published');

  -- Atome 11: Simulation - Conversation itérative
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_iterate_id, 'simulation', '{
    "system_prompt": "Tu simules ChatGPT. L''apprenant va te donner un premier prompt, puis itérer. À chaque tour, génère une réponse volontairement imparfaite (mais réaliste) pour que l''apprenant s''entraîne à donner des feedbacks précis. Commence par une réponse trop générique, puis améliore progressivement selon les retours. Après 3-4 tours, évalue la qualité des feedbacks de l''apprenant.",
    "context": "L''apprenant doit rédiger un post LinkedIn professionnel. Le but est qu''il apprenne à itérer efficacement.",
    "role_description": "Tu es ChatGPT et tu réponds aux prompts de l''apprenant. Tu fais exprès de ne pas être parfait au premier essai.",
    "evaluation_criteria": ["Précision des retours (pas juste ''c''est pas bien'')", "Identification claire de ce qui doit changer", "Progression de la qualité à chaque itération", "Capacité à formuler des contraintes claires"],
    "max_turns": 8
  }', 6, 600, 'interactive', ARRAY['itération','simulation'], 'high', '{}', admin_id, 'published');

  -- Atome 12: Rappel - Itération
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_iterate_id, 'recall', '{
    "prompt": "Quel est le principe clé pour itérer efficacement avec ChatGPT ?",
    "expected_answer": "Donner des retours précis et spécifiques sur ce qui doit changer (ton, longueur, contenu, format), plutôt que des feedbacks vagues comme ''refais'' ou ''c''est pas bon''.",
    "hints": ["Pensez à comment vous donneriez un feedback à un collègue", "La clé est dans la précision du retour"]
  }', 3, 60, 'text', ARRAY['itération'], 'low', '{}', admin_id, 'published');

  -- === Compétence 5: Format de sortie ===

  -- Atome 13: Notion - Formats de sortie
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_format_id, 'notion', '{
    "explanation": "ChatGPT peut formater ses réponses de multiples façons. En précisant le format souhaité, vous gagnez du temps et obtenez un résultat directement exploitable. Formats courants : liste à puces, tableau, code, markdown, JSON, email formaté, plan structuré, dialogue, FAQ...",
    "example": "\"Présente les avantages et inconvénients du télétravail sous forme de tableau à 2 colonnes avec des emojis pour chaque point\" → Résultat structuré et visuel immédiatement.",
    "counter_example": "\"Parle-moi du télétravail\" → Vous obtiendrez un long paragraphe qu''il faudra reformater vous-même.",
    "key_takeaway": "Préciser le format de sortie = résultat directement exploitable sans reformatage."
  }', 3, 150, 'text', ARRAY['format','productivité'], 'low', '{}', admin_id, 'published');

  -- Atome 14: Question QCM - Format
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_format_id, 'question', '{
    "type": "mcq",
    "question": "Vous devez comparer 5 outils de gestion de projet pour votre équipe. Quel format de sortie demanderiez-vous à ChatGPT ?",
    "options": [
      {"text": "Un paragraphe détaillé pour chaque outil", "correct": false, "feedback": "Cela rendrait la comparaison difficile. Il faudrait lire tout le texte pour comparer les outils entre eux."},
      {"text": "Un tableau comparatif avec les critères en colonnes", "correct": true, "feedback": "Un tableau est idéal pour comparer ! Les critères en colonnes permettent de voir d''un coup d''œil les forces de chaque outil."},
      {"text": "Une liste numérotée du meilleur au moins bon", "correct": false, "feedback": "Un classement est subjectif et ne montre pas les critères de comparaison. Un tableau serait plus utile pour prendre une décision."},
      {"text": "Un résumé en une phrase pour chaque outil", "correct": false, "feedback": "Trop condensé pour comparer efficacement. Vous perdriez les nuances importantes pour chaque critère."}
    ]
  }', 4, 90, 'text', ARRAY['format','comparaison'], 'medium', '{}', admin_id, 'published');

  -- === Compétence 6: Tâches concrètes ===

  -- Atome 15: Cas pratique - Email professionnel
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_tasks_id, 'case_study', '{
    "scenario": "Votre collègue a fait une présentation avec plusieurs erreurs factuelles devant un client important. Vous devez lui en parler par email de manière constructive, sans le blesser mais en étant clair sur la nécessité de vérifier ses données.",
    "context": "C''est un collègue avec qui vous avez de bons rapports. Le client n''a pas remarqué les erreurs mais pourrait les découvrir plus tard.",
    "questions": [
      {"question": "Rédigez le prompt complet que vous donneriez à ChatGPT pour cette situation.", "rubric": "Le prompt doit inclure le contexte relationnel, le ton souhaité, l''objectif (feedback constructif), et des contraintes (pas accusateur, orienté solution)."},
      {"question": "Si le premier résultat est trop agressif, quel feedback d''itération donneriez-vous ?", "rubric": "L''apprenant doit formuler un retour précis sur le ton, proposer des ajustements comme ''plus empathique'', ''commence par un point positif'', ''termine par une proposition d''aide''."}
    ]
  }', 6, 360, 'text', ARRAY['email','communication','tâche concrète'], 'high', '{}', admin_id, 'published');

  -- Atome 16: Question décision argumentée - Brainstorm
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_tasks_id, 'question', '{
    "type": "argued_decision",
    "question": "Votre manager vous demande de trouver des idées pour améliorer l''onboarding des nouveaux employés. Vous hésitez entre demander à ChatGPT : (A) une liste de 20 idées d''un coup, ou (B) commencer par 5 idées puis approfondir les plus pertinentes. Quelle approche choisissez-vous et pourquoi ?",
    "rubric": "L''approche B est généralement meilleure car elle permet d''itérer et d''approfondir. L''apprenant doit argumenter en mentionnant la qualité vs quantité et l''importance de l''itération.",
    "expected_elements": ["L''approche itérative (B) produit des idées plus approfondies", "20 idées d''un coup risquent d''être superficielles", "On peut demander d''approfondir les meilleures", "L''itération permet d''adapter à son contexte spécifique"]
  }', 7, 180, 'text', ARRAY['brainstorm','stratégie'], 'high', '{}', admin_id, 'published');

  -- Atome 17: Défi réel - Synthèse
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_tasks_id, 'real_challenge', '{
    "mission": "Utilisez ChatGPT pour synthétiser un document professionnel que vous avez sous la main (article, rapport, email long, documentation...).",
    "instructions": "1. Choisissez un document de votre quotidien professionnel\n2. Collez-le dans ChatGPT avec un prompt structuré (rôle + tâche + contraintes)\n3. Demandez un format de sortie précis (3 points clés, tableau, action items...)\n4. Itérez au moins une fois pour affiner le résultat\n5. Comparez avec ce que vous auriez fait manuellement",
    "expected_outcome": "Une synthèse exploitable de votre document, produite en moins de 2 minutes, avec un format directement utilisable.",
    "reflection_questions": ["Le résultat est-il fidèle au document original ?", "Combien de temps avez-vous gagné ?", "Quels éléments importants ChatGPT a-t-il manqués ou mal interprétés ?"]
  }', 5, 600, 'text', ARRAY['synthèse','productivité','tâche concrète'], 'high', '{}', admin_id, 'published');

  -- Atome 18: Rappel - Tâches concrètes
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_tasks_id, 'recall', '{
    "prompt": "Quelle est la structure recommandée pour un prompt efficace ?",
    "expected_answer": "Rôle + Tâche + Contraintes. On définit qui est ChatGPT, ce qu''on veut obtenir, et on cadre le résultat (format, ton, longueur, public...).",
    "hints": ["3 éléments clés", "R + T + C"]
  }', 2, 60, 'text', ARRAY['prompt','rappel'], 'low', '{}', admin_id, 'published');

  RAISE NOTICE 'Seed completed: 1 macro + 6 sous-compétences + 18 atomes créés';
END $$;
