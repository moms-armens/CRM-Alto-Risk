# Suivi Commercial Alto Risk

Application web de suivi commercial (CRM) pour le secteur Sud-Est — **Morgan Armenier**.
Responsive : utilisable indifféremment sur PC, tablette et mobile.

## Comment ouvrir l'application

### Le plus simple : le fichier unique (recommandé)

Téléchargez **`Suivi-Commercial-Alto-Risk.html`** et double-cliquez dessus. Ce
fichier contient l'application entière (page, styles et code réunis) : il
fonctionne seul, sans installation, sans connexion internet et sans autre fichier
à côté de lui.

Depuis GitHub, sur la page du fichier, utilisez le bouton de téléchargement
(icône de flèche vers le bas, ou clic droit → « Enregistrer la cible du lien
sous… » sur le lien *Raw*). Rangez ensuite le fichier dans un dossier stable —
par exemple `Documents\Alto Risk` — car les données sont liées à son emplacement.

### Ouvrir le code source

`index.html` ne fonctionne **que** s'il reste accompagné des dossiers `css/` et
`js/`. Téléchargé seul, il affiche une page vide. Récupérez donc le dossier
complet (**Code → Download ZIP** sur GitHub), décompressez l'archive, puis
double-cliquez sur `index.html`.

### Régénérer le fichier unique

Après toute modification du code source, reconstruisez le fichier unique :

```
node outils/construire-fichier-unique.js
```

## Fonctionnalités de cette première version

### Page d'accueil — « Mes actions du jour »
Tableau de bord alimenté automatiquement par la prochaine action de chaque fiche,
réparti en trois catégories visuelles :

| Catégorie | Couleur | Contenu |
|---|---|---|
| En retard | rouge | échéance antérieure à aujourd'hui |
| Aujourd'hui | orange | échéance du jour |
| À venir cette semaine | bleu | échéance de demain jusqu'au dimanche courant |

Sont également affichés quatre indicateurs (clients, prospects, actions en retard,
actions du jour), le nombre d'actions planifiées au-delà de la semaine et le nombre
de fiches sans prochaine action définie.

### Répertoire
Liste des clients et prospects, triée par société, avec filtres cumulables :
**statut** (client / prospect), **typologie** (sécurité privée, SDIS, revendeur,
administration/CHU, autre), **région** et **département** (la liste des départements
se restreint à la région choisie), plus une recherche libre sur la société,
l'interlocuteur, le téléphone, l'e-mail et les notes.

### Fiche client / prospect
- Société, typologie, région, département, statut, adresse, notes internes
- Interlocuteur : nom, fonction, téléphone (cliquable) et e-mail (cliquable)
- Historique complet et daté de toutes les actions passées (RDV, relance, devis,
  appel, e-mail, visite/démo, commande, autre), présenté en frise antéchronologique
- Prochaine action datée, qui alimente le tableau de bord

### Actions disponibles
- Ajouter, modifier et supprimer une fiche
- Ajouter, modifier et supprimer une action de l'historique
- Définir, modifier ou retirer la prochaine action
- « Marquer comme réalisée » : bascule la prochaine action dans l'historique et
  permet d'enchaîner immédiatement sur la suivante
- Charger un jeu de données d'exemple pour découvrir l'outil
- Exporter / importer une sauvegarde au format JSON

## Persistance des données

Les données sont enregistrées dans le **stockage local du navigateur**
(`localStorage`, clé `alto-risk-crm`) et sont donc conservées d'une session à
l'autre sur l'appareil utilisé. Elles ne sont ni envoyées ni partagées.

À retenir :
- les données sont propres à **un appareil et un navigateur** — elles ne se
  synchronisent pas entre le PC et le mobile ;
- vider les données de navigation efface les fiches ;
- la navigation privée ne conserve rien.

Utilisez **Exporter une sauvegarde** régulièrement, et **Importer** pour restaurer
un fichier ou transférer les données vers un autre appareil.

Si un navigateur refuse l'enregistrement local (navigation privée, page ouverte
dans un cadre restreint), un bandeau rouge le signale en haut de l'écran :
l'application reste utilisable, mais les fiches ne survivront pas à la fermeture.

## Charte graphique

Bleu profond `#0033A0`, rouge `#FF0000`, noir et blanc. L'orange `#FF8A00` est
réservé à la signalisation des échéances du jour sur le tableau de bord.

## Structure du projet

```
Suivi-Commercial-Alto-Risk.html   version autonome, générée, à double-cliquer
index.html        structure de la page, navigation et modales
css/styles.css    charte graphique et mise en page responsive
js/data.js        référentiels : statuts, typologies, régions et départements
js/store.js       persistance localStorage et opérations sur les données
js/app.js         rendu des vues, routage et interactions
outils/           script de génération du fichier autonome
```

## Pistes pour les versions suivantes

Suivi du chiffre d'affaires et des devis, rappels par notification, export CSV,
import d'un fichier de prospects, synchronisation multi-appareils.
