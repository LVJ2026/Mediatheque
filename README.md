# Mediatheque

Application JavaScript de reservation de ressources pour la mediatheque de l'Education nationale.

## Architecture

- `public/` : interface web statique JavaScript.
- `functions/` : Cloudflare Pages Functions, API JavaScript connectee a Grist.
- Grist : source des inventaires et réservations de jeux, livres/albums, matériel numérique, matériel EPS et matériel scientifique.

## Deploiement Cloudflare Pages

Connecter le depot GitHub avec :

- Root directory : laisser vide (le dossier `public/` est maintenant a la racine du depot)
- Framework preset : `None`
- Build command : `npm run build`
- Build output directory : `public`

Les dossiers `public/` et `functions/` sont directement a la racine pour que Cloudflare les detecte automatiquement.

Dans **Settings > Environment variables**, ajouter pour Production et Preview :

```text
GRIST_API_KEY=ta-cle-api-grist
GRIST_DOC_ID=iSya7D8N4oHCP1GrHQGzRB
GRIST_BASE_URL=https://grist.numerique.gouv.fr
GRIST_INVENTORY_TABLE=Inventaire_des_jeux
GRIST_BOOKS_INVENTORY_TABLE=Inventaire livres albums
GRIST_BOOKS_LOANS_TABLE=Emprunts livres albums
GRIST_PEDAGOGY_INVENTORY_TABLE=Inventaire peda
GRIST_PEDAGOGY_LOANS_TABLE=Emprunts peda
GRIST_DIGITAL_INVENTORY_TABLE=Inventaire Numerique
GRIST_DIGITAL_LOANS_TABLE=Emprunts Numeriques
GRIST_EPS_INVENTORY_TABLE=Inventaire EPS
GRIST_EPS_LOANS_TABLE=Emprunts EPS
GRIST_SCIENCE_INVENTORY_TABLE=Inventaires sciences
GRIST_SCIENCE_LOANS_TABLE=Emprunts sciences
GRIST_LOANS_TABLE=Table1
GRIST_SCHOOLS_TABLE=Ecoles
GRIST_ENABLED=true
MANAGER_PASSWORD=mot-de-passe-gestionnaire
MANAGER_EMAIL1=premiere-adresse-du-gestionnaire
MANAGER_EMAIL2=seconde-adresse-du-gestionnaire
MANAGER_EMAIL3=adresse-du-gestionnaire-eps
```

Les secrets Grist, SMTP et le mot de passe gestionnaire doivent etre saisis dans Cloudflare, jamais dans GitHub. Configurer `MANAGER_EMAIL1` et `MANAGER_EMAIL2` avec les adresses des gestionnaires; chaque adresse renseignée reçoit une notification pour les nouvelles réservations de jeux, de livres/albums et de matériel numérique ou EPS. Les demandes EPS sont également envoyées à `MANAGER_EMAIL3`. Pour les courriels, configurer `SMTP_USER`, `SMTP_PASSWORD` et `SMTP_FROM`; `SMTP_HOST` et `SMTP_PORT` sont facultatifs (par défaut `smtps.ac-nancy-metz.fr` et `465`, TLS implicite). Le serveur doit autoriser SMTP AUTH LOGIN et l’envoi depuis cette adresse. La réservation est conservée dans Grist même si un courriel échoue; le formulaire indique le résultat des envois à l’emprunteur et aux gestionnaires. Le mot de passe gestionnaire permet d’enregistrer dans Grist un retour anticipé ou une annulation, d’imprimer une fiche d’emprunt ou de retour et de gérer les réservations dans le calendrier. Les pré-réservations EPS et numériques disposent chacune de boutons de validation et de suivi des emprunts. La table `Ecoles` fournit les choix du formulaire (par défaut, colonne `Ecole`, `École` ou `Nom`).

## Developpement local

Installer Node.js LTS, puis depuis `worker/` :

```powershell
cd worker
npm install
Copy-Item ..\.env.example ..\.dev.vars
npm run dev
```

Avant de lancer `npm run dev`, renseigner dans `.dev.vars` la clé API Grist, l'identifiant réel du document et `GRIST_ENABLED=true`. L'application ne bascule pas sur des données de démonstration si Grist est désactivé. Le fichier `.dev.vars` à la racine contient les variables locales et ne doit jamais etre committe. Les commandes de développement et de déploiement depuis `worker/` utilisent les fonctions et fichiers statiques à la racine.

## Deploiement manuel

```powershell
cd worker
npm install
npx wrangler login
npm run deploy
```

Depuis la racine du depot, le deploiement direct est :

```powershell
npx wrangler pages deploy public --project-name mediatheque-reservations
```

Ne pas utiliser `npx wrangler deploy` : cette commande concerne les Workers classiques et produit une erreur dans un projet Pages. Pour un deploiement Git Cloudflare Pages, utiliser `npm run build` comme commande de build ; Cloudflare publie ensuite `public/`.

## Dates des calendriers

Les calendriers affichent les week-ends, les jours fériés nationaux et les vacances de la zone B à titre indicatif, sans modifier les réservations. Une bande colorée conserve l'indication de disponibilité. Les vacances proviennent du [calendrier officiel](https://data.education.gouv.fr/explore/assets/fr-en-calendrier-scolaire/) et couvrent les années scolaires 2025-2026 à 2027-2028 ; seule la date de début des vacances d'été 2028 est publiée dans cette source. La date de départ correspond à la fin des cours et la reprise est exclue.

Pour ajouter une année, compléter `schoolHolidaysZoneB` dans `public/calendar-days.js` et `worker/public/calendar-days.js` à partir du calendrier officiel, avec les dates de début et de reprise, puis actualiser les limites `schoolCalendarStart` et `schoolCalendarEnd`. Les mois non couverts sont signalés dans l'interface.

## Rappels de retour

Le Worker `mediatheque-rappels-emprunts` s'exécute chaque jour à 08:00 UTC (09:00 en hiver, 10:00 en été, heure de Paris) et envoie un rappel trois jours avant la fin prévue pour les jeux, livres/albums et matériel EPS. Après un envoi réussi, il enregistre la date dans `Rappel_Envoye` pour éviter les doublons. Si un emprunt n'est pas rendu à la date prévue, le Worker envoie une alerte aux gestionnaires, avec les détails de la réservation, sa date de retour prévue et le lien de l'interface; `Retard_Notification_Envoyee` évite les alertes répétées. Les confirmations partent à la création; si un envoi échoue, le Worker les retente chaque jour jusqu'à ce qu'il puisse enregistrer `Confirmation_Envoyee`. Ajouter ces colonnes comme colonnes Date aux tables d'emprunts concernées.

Les secrets du Worker de rappels sont distincts de ceux de Pages. Depuis `worker/`, les créer avec `npx wrangler secret put` pour chacun de ces noms : `GRIST_API_KEY`, `GRIST_DOC_ID`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `MANAGER_EMAIL1` et `MANAGER_EMAIL2`. Déployer ensuite avec `npm run deploy:reminders`. Les paramètres non secrets (tables, URL de l'interface et serveur SMTP) sont dans `wrangler.reminders.toml`; adapter `MANAGER_INTERFACE_URL` si l'application utilise un domaine personnalisé.

## Colonnes Grist attendues

Inventaire : `Titre`, `Categorie`, `sous_categorie`, `Edition`, `Armoire`. La recherche par titre et les filtres par catégorie et sous-catégorie s'appliquent à l'inventaire chargé ; les jeux sélectionnés restent sélectionnés lorsqu'ils sont masqués par un filtre.

Emprunts jeux (`Table1`) : `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Fin`, `Jeu`, `Retour`, `Date_Annulation`, `Confirmation_Demandee`, `Confirmation_Envoyee`, `Rappel_Envoye` et `Retard_Notification_Envoyee`. Ajouter les quatre marqueurs comme colonnes Date pour les confirmations, rappels et alertes de retard.

Emprunts livres/albums (`Emprunts livres albums`) : ajouter les colonnes emprunteur/dates `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Fin`, `Retour`, `Date_Annulation`, `Confirmation_Demandee`, `Rappel_Envoye`, `Confirmation_Envoyee` et `Retard_Notification_Envoyee`, en plus de `Titre`, `Auteur`, `Lieu` et `Quantite`. Les quatre marqueurs sont des colonnes Date. La quantité de la ligne est celle demandée pour cette série.

Inventaire livres/albums (`Inventaire livres albums`) : `Titre`, `Auteur`, `Lieu`, `Quantite`, `Qte_empruntee` (affiché « Qté empruntée ») et `Reste`. `Quantite` est le stock total. `Qte_empruntee` contient le nombre total d’exemplaires actuellement empruntés et est recalculé depuis les emprunts actifs après réservation, retour ou annulation. `Reste` est la disponibilité affichée dans l’application, généralement calculée par Grist comme `Quantite - Qte_empruntee`. Une réservation de plusieurs séries crée une ligne par série, avec le même emprunteur et la même période.

La fiche d'une série utilise aussi les colonnes Grist `Cycle_principal`, `C1`, `C2`, `C3`, `Genre_litteraire`, `Categorie_Thematique` et `Mots_cles_pistes`. Les gestionnaires connectés peuvent modifier ces champs depuis le bouton « Fiche » ; les menus proposent uniquement les valeurs déjà présentes dans leur colonne. Les colonnes manquantes ou les valeurs de type incompatible sont signalées sans être modifiées. Les mots-clés sont saisis librement, séparés par des virgules ou des points-virgules. Les recherches par titre, auteur et mots-clés proposent les valeurs du catalogue sans distinction de casse ni d'accents ; la saisie libre reste possible. La recherche de mots-clés combine tous les mots saisis. Les cases de cycle filtrent les séries dont au moins une des colonnes `C1`, `C2` ou `C3` sélectionnées est renseignée ; ce filtre se combine aux trois recherches. Les quatre colonnes de cycle sont aussi affichées en lecture seule dans la liste.

Livres pédagogiques (`Inventaire peda`) : l’inventaire contient `Titre`, `Auteur` et `Edition` (ou `Édition`); chaque ligne représente un livre réservable individuellement. La table `Emprunts peda` contient `Titre` (référence vers l’inventaire), `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Retour_prevu`, `Validee`, `Retour`, `Date_Annulation`, `Demande_Envoyee` et `Confirmation_Envoyee` (colonnes de date pour les dates de suivi). Chaque demande est une pré-réservation qui bloque la disponibilité du livre pour la période demandée jusqu’à validation, retour ou annulation. Un courriel de demande est envoyé au demandeur et aux gestionnaires; la validation envoie une confirmation avec les modalités de récupération. Les noms de tables peuvent être remplacés avec `GRIST_PEDAGOGY_INVENTORY_TABLE` et `GRIST_PEDAGOGY_LOANS_TABLE`.

Les rappels de retour des jeux lisent `Table1`; la confirmation des livres/albums part dès la création de la réservation, et les courriels des livres/albums sont envoyés par le Worker depuis `Emprunts livres albums`.

Matériel numérique : une réservation crée une ligne par équipement dans `Emprunts Numeriques`; les lignes partagent les mêmes coordonnées et dates, ce qui constitue une fiche unique. Une nouvelle demande est une pré-réservation (`Validee = FALSE`) et réserve le stock pour éviter les doubles réservations. La disponibilité est calculée selon la période choisie et la date de retour prévue; un emprunt en cours n’empêche donc pas de réserver pour une période ultérieure, après son retour. Un courriel d’accusé de réception est envoyé à la création; la validation du gestionnaire envoie un courriel distinct de confirmation. La date d’envoi de chaque courriel est enregistrée dans `Demande_Envoyee` et `Confirmation_Envoyee`. Le Worker envoie un rappel trois jours avant le retour, uniquement pour les emprunts validés, et enregistre la date dans `Rappel_Envoye`. Déployer le Worker (`npm run deploy:reminders`) après chaque modification de ses rappels.

Inventaire numérique (`Inventaire Numerique`) : `Equipement`, `Marque`, `Type`, `Quantite` (ou `Quantité`), `Qte_empruntee` et `Reste`. `Quantite` est le stock total. L’application recalcule `Qte_empruntee` depuis les pré-réservations et emprunts actifs; `Reste` doit être une colonne calculée par Grist (par exemple `Quantite - Qte_empruntee`). La sélection est conservée lorsqu'un filtre masque l'équipement.

Emprunts numériques (`Emprunts Numeriques`) : `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Retour_prevu`, `Equipement` (référence vers l’inventaire), `Quantite`, `Validee` (case à cocher), `Retour`, `Date_Annulation`, `Demande_Envoyee`, `Confirmation_Envoyee` et `Rappel_Envoye`. Ajouter les colonnes de suivi des courriels comme colonnes Date. Le Worker lit `Date_Retour_prevu` pour calculer le rappel à trois jours. Une fiche avec plusieurs équipements est enregistrée sur plusieurs lignes, une par équipement.

Inventaire EPS (`Inventaire EPS`) : `Matériel`, `Quantite_EPS` et `Quantite _restante`. La page publique affiche respectivement `Quantite_EPS` comme quantité totale et `Quantite _restante` comme stock restant. La validation serveur calcule aussi la disponibilité sur toute la période à partir des réservations actives et refuse toute quantité supérieure au stock disponible. Les demandes EPS sont limitées à un seul type de matériel par fiche.

Emprunts EPS (`Emprunts EPS`) : `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Retour_prevu`, `Materiel` (référence vers l’inventaire), `Quantite`, `Validee` (case à cocher), `Retour`, `Date_Annulation`, `Demande_Envoyee`, `Confirmation_Envoyee` et `Rappel_Envoye`. Les colonnes de suivi des courriels sont de type Date. La validation envoie une confirmation avec les modalités de récupération; l’annulation informe l’emprunteur qu’il doit contacter la circonscription.

Sciences (`Inventaires sciences` et `Emprunts sciences`) : chaque ligne d’inventaire est un matériel sélectionnable individuellement, sans colonne de quantité. Les colonnes `Domaine` et `Sous_categorie` sont affichées dans la liste ; leurs en-têtes permettent de filtrer et trier les matériels, en combinaison avec la recherche par nom. Les gestionnaires connectés peuvent les modifier depuis la fiche du matériel, en choisissant parmi les valeurs déjà présentes dans leur colonne. Les emprunts utilisent `Materiel` (référence vers l’inventaire), `Nom`, `Prenom`, `Mail_professionnel`, `Ecole`, `Date_Emprunt`, `Date_Retour_prevu`, `Retour` et `Date_Annulation`. Un matériel est indisponible sur toute période qui chevauche un emprunt actif. Les gestionnaires disposent d’un tableau des réservations, d’une action de retour ou d’annulation et d’un rappel par courriel à partir de la date de retour prévue. Les tables peuvent être configurées avec `GRIST_SCIENCE_INVENTORY_TABLE` et `GRIST_SCIENCE_LOANS_TABLE`.

Une reservation groupant plusieurs jeux cree une ligne Grist par jeu, pour la meme periode.
