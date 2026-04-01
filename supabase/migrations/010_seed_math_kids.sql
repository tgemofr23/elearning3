-- Seed: Maths pour enfants (6-8 ans) - Additions & Soustractions
-- Contenu ludique avec émojis, personnages enfants, scénarios amusants

DO $$
DECLARE
  admin_id UUID;
  macro_id UUID;
  comp_nombres_id UUID;
  comp_addition_id UUID;
  comp_soustraction_id UUID;
  comp_melange_id UUID;
BEGIN
  SELECT id INTO admin_id FROM auth.users WHERE email = 'fmorand@me.com';

  IF admin_id IS NULL THEN
    RAISE EXCEPTION 'Admin user not found';
  END IF;

  -- ============================================================
  -- COMPÉTENCES
  -- ============================================================

  -- Macro compétence racine (= formation "Maths")
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by, metadata)
  VALUES (gen_random_uuid(), NULL, 'Les maths en s''amusant : Addition & Soustraction', 'Apprends à additionner et soustraire en t''amusant avec des exercices rigolos !', 'macro', '{}', ARRAY[1,4], ARRAY['maths','addition','soustraction','enfants'], 1, admin_id, '{"course_emoji": "🧮", "course_color": "#69e094", "short_title": "Maths", "target_audience": "child"}')
  RETURNING id INTO macro_id;

  -- Sous-compétence 1: Les nombres jusqu'à 20
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Comprendre les nombres jusqu''à 20', 'Savoir compter, reconnaître et ordonner les nombres de 1 à 20', 'sub', '{}', ARRAY[1,2], ARRAY['nombres','compter'], 0, admin_id)
  RETURNING id INTO comp_nombres_id;

  -- Sous-compétence 2: Additionner
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Additionner des petits nombres', 'Faire des additions avec des nombres jusqu''à 20', 'sub', ARRAY[comp_nombres_id]::UUID[], ARRAY[1,3], ARRAY['addition','calcul'], 1, admin_id)
  RETURNING id INTO comp_addition_id;

  -- Sous-compétence 3: Soustraire
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Soustraire des petits nombres', 'Faire des soustractions avec des nombres jusqu''à 20', 'sub', ARRAY[comp_nombres_id]::UUID[], ARRAY[1,3], ARRAY['soustraction','calcul'], 2, admin_id)
  RETURNING id INTO comp_soustraction_id;

  -- Sous-compétence 4: Mélanger + et −
  INSERT INTO competencies (id, parent_id, title, description, level_in_tree, prerequisite_ids, difficulty_range, tags, order_index, created_by)
  VALUES (gen_random_uuid(), macro_id, 'Mélanger additions et soustractions', 'Savoir choisir la bonne opération et résoudre des petits problèmes', 'sub', ARRAY[comp_addition_id, comp_soustraction_id]::UUID[], ARRAY[2,4], ARRAY['opérations','problèmes'], 3, admin_id)
  RETURNING id INTO comp_melange_id;

  -- ============================================================
  -- ATOMES D'APPRENTISSAGE
  -- ============================================================

  -- === Compétence 1: Les nombres jusqu'à 20 ===

  -- Atome 1: Notion — Compter avec des émojis
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_nombres_id, 'notion', '{
    "explanation": "Les nombres servent à compter des choses ! Regarde :\n\n🍎 = 1 pomme\n🍎🍎 = 2 pommes\n🍎🍎🍎 = 3 pommes\n\nChaque nombre a un ami juste après lui :\n1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10\n\nEt ça continue ! 11, 12, 13... jusqu''à 20 et même plus loin !",
    "example": "Si tu as 🌟🌟🌟🌟🌟 étoiles, tu en as 5 ! Si tu en ajoutes encore 🌟🌟🌟🌟🌟, tu arrives à 10 étoiles au total !",
    "key_takeaway": "Chaque nombre dit combien il y a de choses. Pour compter, on avance d''un en un !"
  }', 1, 60, 'text', ARRAY['nombres','compter'], 'low', '{}', admin_id, 'published');

  -- Atome 2: MCQ — Combien de pommes ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_nombres_id, 'question', '{
    "type": "mcq",
    "question": "Combien y a-t-il de pommes ? 🍎🍎🍎🍎🍎🍎🍎",
    "options": [
      {"text": "5", "correct": false, "feedback": "Pas tout à fait ! Recompte doucement en pointant chaque pomme 🍎 avec ton doigt."},
      {"text": "7", "correct": true, "feedback": "Bravo ! 🎉 Il y a bien 7 pommes ! Tu sais super bien compter !"},
      {"text": "6", "correct": false, "feedback": "Presque ! Tu as dû en oublier une. Recompte une par une : 🍎1, 🍎2, 🍎3..."},
      {"text": "8", "correct": false, "feedback": "Oups, tu en as compté une de trop ! Recompte doucement 😊"}
    ]
  }', 1, 45, 'text', ARRAY['nombres','compter'], 'low', '{}', admin_id, 'published');

  -- Atome 3: Recall — Quel nombre vient après ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_nombres_id, 'recall', '{
    "prompt": "Quel nombre vient juste après 7 ? 🤔",
    "expected_answer": "8",
    "hints": ["Compte sur tes doigts : 1, 2, 3, 4, 5, 6, 7... et après ?", "C''est entre 7 et 9 !"]
  }', 1, 30, 'text', ARRAY['nombres','suite'], 'low', '{}', admin_id, 'published');

  -- Atome 4: MCQ — Ranger les nombres
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_nombres_id, 'question', '{
    "type": "mcq",
    "question": "Quel est le plus grand nombre ? 🏆",
    "options": [
      {"text": "9", "correct": false, "feedback": "9 c''est grand, mais il y en a un encore plus grand dans la liste !"},
      {"text": "15", "correct": true, "feedback": "Oui ! 🏆 15 est le plus grand ! 15 > 12 > 9 > 3. Super !"},
      {"text": "12", "correct": false, "feedback": "12 c''est beaucoup, mais regarde bien... il y a un nombre encore plus grand !"},
      {"text": "3", "correct": false, "feedback": "3 est le plus petit de la liste ! Le plus GRAND est celui qui a le plus de choses."}
    ]
  }', 1, 45, 'text', ARRAY['nombres','comparer'], 'low', '{}', admin_id, 'published');

  -- Atome 5: Case study — Les bonbons de Tom
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_nombres_id, 'case_study', '{
    "scenario": "Tom a reçu des bonbons pour son anniversaire 🎂🍬 ! Il veut les compter pour savoir combien il en a. Il les met en ligne sur la table : 🍬🍬🍬🍬🍬🍬🍬🍬🍬🍬🍬🍬",
    "context": "Tom a 7 ans et adore les bonbons. Il veut partager avec sa sœur Emma, mais d''abord il doit savoir combien il en a !",
    "questions": [
      {"question": "Combien de bonbons Tom a-t-il reçu ? Compte-les bien !", "rubric": "La bonne réponse est 12 bonbons. L''enfant doit compter les émojis un par un."},
      {"question": "Si Tom range ses bonbons en 2 groupes égaux (un pour lui et un pour Emma), combien chacun aura-t-il ?", "rubric": "12 divisé en 2 groupes = 6 chacun. L''enfant peut compter en faisant 2 tas."}
    ]
  }', 2, 90, 'text', ARRAY['nombres','compter','partage'], 'low', '{}', admin_id, 'published');

  -- === Compétence 2: Additionner ===

  -- Atome 6: Notion — C'est quoi additionner ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_addition_id, 'notion', '{
    "explanation": "Additionner, c''est mettre ensemble ! Le signe + veut dire \"et encore\" :\n\n🍌🍌🍌 + 🍌🍌 = 🍌🍌🍌🍌🍌\n3 bananes + 2 bananes = 5 bananes !\n\nTu peux utiliser tes doigts pour t''aider :\n✋ Lève 3 doigts, puis encore 2 doigts → compte tous les doigts levés = 5 !",
    "example": "Imagine que tu as 4 billes 🔵🔵🔵🔵 et que ton ami t''en donne 3 de plus 🔵🔵🔵.\nMaintenant tu as 🔵🔵🔵🔵🔵🔵🔵 = 7 billes au total ! C''est magique ? Non, c''est une addition ! 4 + 3 = 7",
    "key_takeaway": "Additionner = mettre ensemble et compter le total. Le signe + veut dire \"et encore\"."
  }', 1, 60, 'text', ARRAY['addition','découverte'], 'low', '{}', admin_id, 'published');

  -- Atome 7: MCQ — 2 + 3 = ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_addition_id, 'question', '{
    "type": "mcq",
    "question": "Combien font 2 + 3 ? 🧮\n\n🐱🐱 + 🐱🐱🐱 = ?",
    "options": [
      {"text": "4", "correct": false, "feedback": "Pas tout à fait ! Essaie de compter tous les chats : 🐱🐱🐱🐱🐱. Combien en vois-tu ?"},
      {"text": "5", "correct": true, "feedback": "Bravo champion ! 🎉 2 chats + 3 chats = 5 chats ! Tu es un pro du calcul !"},
      {"text": "6", "correct": false, "feedback": "Oups, un chat de trop ! 😸 Recompte : 🐱🐱 et 🐱🐱🐱 ça fait..."},
      {"text": "3", "correct": false, "feedback": "Tu n''as compté qu''un seul groupe ! N''oublie pas de mettre ENSEMBLE les 2 groupes de chats 🐱"}
    ]
  }', 1, 45, 'text', ARRAY['addition','simple'], 'low', '{}', admin_id, 'published');

  -- Atome 8: Case study — Lucas et ses billes
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_addition_id, 'case_study', '{
    "scenario": "Lucas joue aux billes dans la cour de récré 🏫. Il a 3 billes dans sa poche 🔵🔵🔵. Sa copine Emma lui en donne 4 de plus ! 🔵🔵🔵🔵",
    "context": "Lucas et Emma sont en CE1. Ils adorent jouer aux billes pendant la récré.",
    "questions": [
      {"question": "Combien de billes Lucas a-t-il maintenant au total ?", "rubric": "3 + 4 = 7 billes. L''enfant doit comprendre qu''on additionne les billes de Lucas et celles données par Emma."},
      {"question": "Si après la récré, le copain Tom donne encore 2 billes à Lucas, combien en aura-t-il ?", "rubric": "7 + 2 = 9 billes. L''enfant enchaîne deux additions."}
    ]
  }', 2, 90, 'text', ARRAY['addition','problème'], 'low', '{}', admin_id, 'published');

  -- Atome 9: Recall — 5 + 3 ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_addition_id, 'recall', '{
    "prompt": "Combien font 5 + 3 ? ✋🤟 Utilise tes doigts si tu veux !",
    "expected_answer": "8",
    "hints": ["Lève 5 doigts sur une main ✋, puis 3 doigts sur l''autre 🤟", "C''est entre 7 et 9 !"]
  }', 1, 30, 'text', ARRAY['addition','calcul mental'], 'low', '{}', admin_id, 'published');

  -- Atome 10: MCQ — 7 + 6 = ? (plus difficile)
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_addition_id, 'question', '{
    "type": "mcq",
    "question": "Combien font 7 + 6 ? 🤔\n\nAstuce : tu peux décomposer ! 7 + 6 = 7 + 3 + 3 = 10 + 3 = ?",
    "options": [
      {"text": "12", "correct": false, "feedback": "Presque ! Tu as oublié 1. Essaie la méthode : 7 + 3 = 10, puis 10 + 3 = ?"},
      {"text": "13", "correct": true, "feedback": "Excellent ! 🌟 7 + 6 = 13 ! Tu as peut-être utilisé l''astuce de passer par 10, c''est super malin !"},
      {"text": "14", "correct": false, "feedback": "Un peu trop ! Essaie avec tes doigts ou la méthode : 7 + 3 = 10, puis 10 + 3 = ?"},
      {"text": "11", "correct": false, "feedback": "Pas assez ! Vérifie en comptant : 7... 8, 9, 10, 11, 12, 13. Combien de nombres as-tu ajouté ?"}
    ]
  }', 3, 60, 'text', ARRAY['addition','passage dizaine'], 'medium', '{}', admin_id, 'published');

  -- === Compétence 3: Soustraire ===

  -- Atome 11: Notion — C'est quoi soustraire ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_soustraction_id, 'notion', '{
    "explanation": "Soustraire, c''est enlever ! Le signe − veut dire \"on enlève\" :\n\n🍪🍪🍪🍪🍪 − 🍪🍪 = 🍪🍪🍪\n5 cookies − 2 cookies mangés = 3 cookies restants !\n\nPour t''aider, tu peux lever des doigts et en baisser :\n✋ Lève 5 doigts, baisse-en 2 → il reste 3 doigts levés !",
    "example": "Tu as 8 bonbons 🍬🍬🍬🍬🍬🍬🍬🍬. Tu en manges 3 🍬🍬🍬.\nIl te reste 🍬🍬🍬🍬🍬 = 5 bonbons ! 8 − 3 = 5",
    "key_takeaway": "Soustraire = enlever et compter ce qui reste. Le signe − veut dire \"on enlève\"."
  }', 1, 60, 'text', ARRAY['soustraction','découverte'], 'low', '{}', admin_id, 'published');

  -- Atome 12: MCQ — 8 − 3 = ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_soustraction_id, 'question', '{
    "type": "mcq",
    "question": "Combien font 8 − 3 ? 🧮\n\n🐸🐸🐸🐸🐸🐸🐸🐸 moins 🐸🐸🐸 = ?",
    "options": [
      {"text": "4", "correct": false, "feedback": "Presque ! Recompte les grenouilles qui restent après en avoir enlevé 3 🐸."},
      {"text": "5", "correct": true, "feedback": "Super ! 🎊 8 − 3 = 5 ! Il reste 5 grenouilles. Tu es un champion du calcul !"},
      {"text": "6", "correct": false, "feedback": "Tu en as enlevé seulement 2 au lieu de 3 ! Enlève bien 3 grenouilles de 8."},
      {"text": "3", "correct": false, "feedback": "Tu as enlevé un peu trop ! 8 − 3, c''est enlever 3 de 8. Compte ce qui reste."}
    ]
  }', 1, 45, 'text', ARRAY['soustraction','simple'], 'low', '{}', admin_id, 'published');

  -- Atome 13: Case study — Les crayons de Lina
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_soustraction_id, 'case_study', '{
    "scenario": "Lina a une trousse avec 9 crayons de couleur 🖍️. Son copain Tom lui demande d''en prêter 4 pour son dessin. Lina est gentille et accepte !",
    "context": "Lina et Tom sont en classe. Tom a oublié ses crayons et doit finir son dessin de dinosaure 🦕.",
    "questions": [
      {"question": "Combien de crayons reste-t-il à Lina dans sa trousse ?", "rubric": "9 − 4 = 5 crayons. L''enfant doit comprendre que prêter = enlever temporairement."},
      {"question": "Tom rend 2 crayons à Lina à la fin du cours. Combien Lina a-t-elle maintenant ?", "rubric": "5 + 2 = 7 crayons. L''enfant enchaîne soustraction puis addition."}
    ]
  }', 2, 90, 'text', ARRAY['soustraction','problème'], 'low', '{}', admin_id, 'published');

  -- Atome 14: Recall — 10 − 6 ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_soustraction_id, 'recall', '{
    "prompt": "Combien font 10 − 6 ? 🤔 Utilise tes doigts : lève 10 doigts et baisse-en 6 !",
    "expected_answer": "4",
    "hints": ["✋✋ Lève tes 10 doigts et baisse-en 6 un par un", "C''est moins que 5 mais plus que 3"]
  }', 2, 30, 'text', ARRAY['soustraction','calcul mental'], 'low', '{}', admin_id, 'published');

  -- Atome 15: MCQ — 15 − 8 = ? (plus difficile)
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_soustraction_id, 'question', '{
    "type": "mcq",
    "question": "Combien font 15 − 8 ? 🧮\n\nAstuce : 15 − 8 = 15 − 5 − 3 = 10 − 3 = ?",
    "options": [
      {"text": "6", "correct": false, "feedback": "Presque ! Essaie la méthode : 15 − 5 = 10, puis 10 − 3 = ?"},
      {"text": "7", "correct": true, "feedback": "Parfait ! 🏆 15 − 8 = 7 ! L''astuce de passer par 10 marche super bien !"},
      {"text": "8", "correct": false, "feedback": "Un peu trop ! Essaie : compte à rebours depuis 15 : 14, 13, 12, 11, 10, 9, 8, 7. Tu as reculé de 8."},
      {"text": "5", "correct": false, "feedback": "Tu as enlevé un peu trop. Essaie la méthode : 15 − 5 = 10, puis 10 − 3 = ?"}
    ]
  }', 3, 60, 'text', ARRAY['soustraction','passage dizaine'], 'medium', '{}', admin_id, 'published');

  -- === Compétence 4: Mélanger + et − ===

  -- Atome 16: Notion — Comment reconnaître + et − ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_melange_id, 'notion', '{
    "explanation": "Dans un problème, certains mots t''aident à savoir s''il faut additionner (+) ou soustraire (−) :\n\n➕ ADDITION (on ajoute) :\n\"en tout\", \"au total\", \"de plus\", \"encore\", \"reçoit\", \"gagne\", \"ajoute\"\n\n➖ SOUSTRACTION (on enlève) :\n\"il reste\", \"de moins\", \"part\", \"perd\", \"mange\", \"donne\", \"enlève\"",
    "example": "\"Lucas a 5 billes et en GAGNE 3\" → c''est un +, il faut AJOUTER !\n\"Lina a 8 crayons et en PRÊTE 2\" → c''est un −, il faut ENLEVER !",
    "key_takeaway": "Les mots magiques te disent l''opération : gagner/recevoir/ajouter = ➕ | perdre/donner/enlever = ➖"
  }', 2, 60, 'text', ARRAY['opérations','reconnaissance'], 'low', '{}', admin_id, 'published');

  -- Atome 17: MCQ — Quel signe manque ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_melange_id, 'question', '{
    "type": "mcq",
    "question": "Quel signe faut-il mettre ? 🤔\n\n6 ⬜ 2 = 8",
    "options": [
      {"text": "➕ (plus)", "correct": true, "feedback": "Bravo ! 🎉 6 + 2 = 8 ! On ajoute 2 pour arriver à 8. Le signe + c''est quand le résultat est PLUS GRAND !"},
      {"text": "➖ (moins)", "correct": false, "feedback": "Si on enlevait 2 à 6, on aurait 4, pas 8 ! Regarde : le résultat (8) est PLUS GRAND que 6, donc on a ajouté !"},
      {"text": "Je ne sais pas", "correct": false, "feedback": "Pas de panique ! 😊 Compare : 6 et 8. Comme 8 est plus grand que 6, on a ajouté quelque chose. C''est donc un +"}
    ]
  }', 2, 45, 'text', ARRAY['opérations','signe'], 'low', '{}', admin_id, 'published');

  -- Atome 18: Case study — La fête d'anniversaire
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_melange_id, 'case_study', '{
    "scenario": "C''est l''anniversaire de Zoé ! 🎂🎈 Elle a préparé 12 cupcakes pour ses amis. 5 amis arrivent et mangent chacun un cupcake. Puis la maman de Zoé apporte 3 cupcakes en plus !",
    "context": "Zoé fête ses 7 ans. Tous ses copains de classe sont invités !",
    "questions": [
      {"question": "Après que les 5 amis ont mangé, combien reste-t-il de cupcakes ?", "rubric": "12 − 5 = 7 cupcakes restants."},
      {"question": "Quand la maman apporte les 3 cupcakes en plus, combien y en a-t-il au total ?", "rubric": "7 + 3 = 10 cupcakes au total. L''enfant enchaîne soustraction puis addition."}
    ]
  }', 3, 90, 'text', ARRAY['opérations','problème combiné'], 'medium', '{}', admin_id, 'published');

  -- Atome 19: Recall — 10 + 5 − 3 ?
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_melange_id, 'recall', '{
    "prompt": "Combien font 10 + 5 − 3 ? 🧮 Fais-le étape par étape !",
    "expected_answer": "12. D''abord 10 + 5 = 15, puis 15 − 3 = 12.",
    "hints": ["Fais d''abord 10 + 5, puis enlève 3 au résultat", "La première étape donne 15..."]
  }', 3, 45, 'text', ARRAY['opérations','multi-étapes'], 'medium', '{}', admin_id, 'published');

  -- Atome 20: MCQ — Problème multi-étapes
  INSERT INTO learning_atoms (competency_id, type, content, difficulty, duration_seconds, format, context_tags, cognitive_load, prerequisites, created_by, status)
  VALUES (comp_melange_id, 'question', '{
    "type": "mcq",
    "question": "Hugo a 8 cartes Pokémon. Il en échange 3 contre des cartes de Tom, puis sa sœur lui en offre 5. Combien Hugo a-t-il de cartes maintenant ? 🃏",
    "options": [
      {"text": "10", "correct": true, "feedback": "Génial ! 🌟 8 − 3 = 5, puis 5 + 5 = 10 cartes ! Tu gères les calculs en plusieurs étapes comme un pro !"},
      {"text": "8", "correct": false, "feedback": "Hmm, c''est le nombre de départ ! Il s''est passé des choses : il a échangé 3 cartes (−3) puis en a reçu 5 (+5)."},
      {"text": "16", "correct": false, "feedback": "Tu as tout additionné ! Attention : échanger 3 cartes, c''est les DONNER (−3), pas les ajouter."},
      {"text": "6", "correct": false, "feedback": "Vérifie tes calculs étape par étape : 8 − 3 = 5, puis 5 + 5 = ?"}
    ]
  }', 4, 60, 'text', ARRAY['opérations','multi-étapes'], 'medium', '{}', admin_id, 'published');

  RAISE NOTICE 'Seed completed: 1 macro + 4 sous-compétences + 20 atomes maths enfants créés';
END $$;
