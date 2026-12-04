# Scénario de démonstration — SunuBot
## Réunion avec le Professeur — Samedi

---

## Démarrage (avant la réunion)
1. Double-cliquer sur `start_demo.bat`
2. Attendre que les 2 fenêtres noires s'ouvrent
3. Vérifier que http://localhost:4000 s'ouvre dans le navigateur

---

## Scénario 1 — Flux complet en Français (5 min)

**Étape 1 — Accueil**
- Montrer la page d'accueil avec les 6 services et les compteurs animés
- Montrer le badge "En ligne" vert
- Montrer que le placeholder de l'input change tout seul

**Étape 2 — Demande en Français**
- Taper dans le chat : `Je veux mon acte de naissance`
- Le bot détecte la langue → répond en Français
- Il propose un formulaire → le remplir avec :
  - Nom : DIOP
  - Prénom : Moussa
  - Date naissance : 1990-01-15
  - Lieu : Thiès
  - Père : Ibrahima DIOP
  - Mère : Fatou FALL
  - Upload CNI : n'importe quel fichier PDF

**Étape 3 — Numéro de suivi**
- Montrer le SubmissionResult avec les 4 étapes
- Numéro DEM-2024-XXX affiché en grand
- Cliquer sur "Télécharger le récépissé PDF"
- Cliquer sur "Suivre ma demande en ligne" → page /suivi

**Étape 4 — Tableau de bord admin**
- Aller sur http://localhost:4000/admin
- Mot de passe : `admin2024`
- Montrer les stats en temps réel
- Trouver la demande de Moussa DIOP
- Cliquer sur "Vérifier" → montrer la modale avec le message WhatsApp
- Cliquer "Valider & Envoyer email"
- Montrer le toast "✅ Demande DEM-2024-XXX validée"

**Étape 5 — Suivi citoyen**
- Retourner sur http://localhost:4000/suivi
- Entrer le numéro DEM-2024-XXX
- Montrer les 4 étapes avec statut mis à jour

---

## Scénario 2 — Démonstration Wolof (2 min)

- Changer la langue en cliquant sur "WO" dans le header
- Taper : `Dama begg sama kart becceg`
- Montrer que le bot répond en Wolof
- Montrer le formulaire en Wolof

---

## Scénario 3 — Architecture technique (3 min)

- Ouvrir http://localhost:4000/status
  → Montrer PostgreSQL ✅, Backend NLP ✅, Mistral ✅
  → Montrer les métriques NLP (latence, langues, intentions)

- Ouvrir http://localhost:4000/api-docs
  → Montrer les 14 endpoints documentés

- Dans l'admin, onglet "NLP / mBERT"
  → Lancer "Tous les tests" → montrer X/10 tests PASS
  → Testeur NLP : taper "Dama begg sama kart becceg"
  → Montrer : langue=wolof, intention=demande_document, confiance=XX%

---

## Points clés à mentionner

1. **Bilinguisme** : détection automatique FR/Wolof sans configuration
2. **MCP** : 4 serveurs connectés (État Civil, DGID, CNSS, Formulaires)
3. **mBERT fine-tuné** : 80% précision sur 8 classes d'intentions
4. **Flux complet** : soumission → vérification → notification → retrait physique
5. **Notifications** : email HTML + WhatsApp avec numéro de suivi
6. **Stack** : Next.js 15 + FastAPI + PostgreSQL 14 + Mistral

---

## En cas de problème

| Problème | Solution |
|---|---|
| Page blanche | Fermer `.next`, relancer `start_demo.bat` |
| Backend hors ligne | Ouvrir `nlp/src/`, `python api.py` |
| PostgreSQL erreur | Vérifier que PostgreSQL 14 tourne (port 5433) |
| Mistral timeout | Mode dégradé automatique → TF-IDF local |
