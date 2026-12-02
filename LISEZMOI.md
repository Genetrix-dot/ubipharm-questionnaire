# Questionnaire stratégique UBIPHARM CI · collecte en ligne (Vercel + Neon)

1. Dans ce dossier, en PowerShell : `vercel --prod` (projet : ubipharm-questionnaire).
2. Tableau de bord Vercel > projet > Storage > Create Database > Neon > Connect : la variable DATABASE_URL est ajoutée.
3. Settings > Environment Variables : ajouter CLE_GENETRIX = une clé secrète choisie par GENETRIX (Production).
4. Redéployer : `vercel --prod`.
5. Lien à envoyer au client : https://<projet>.vercel.app
6. Consultation des réponses : ouvrir le lien, onglet « Consolidation », bouton « Charger depuis la base », saisir CLE_GENETRIX.
Les tables `reponses` (une ligne par participant) et `journal` (chaque envoi final) sont créées automatiquement.
