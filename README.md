# Suivi Commercial Alto Risk

Application web de suivi commercial (CRM) pour le secteur Sud-Est — **Morgan Armenier**.
Responsive : utilisable indifféremment sur PC, tablette et mobile.

## Utilisation

Aucune installation, aucun serveur, aucune dépendance : ouvrez `index.html` dans un
navigateur (Chrome, Edge, Firefox, Safari). Sur mobile, ajoutez la page à l'écran
d'accueil pour la lancer comme une application.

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

## Charte graphique

Bleu profond `#0033A0`, rouge `#FF0000`, noir et blanc. L'orange `#FF8A00` est
réservé à la signalisation des échéances du jour sur le tableau de bord.

## Structure du projet

```
index.html        structure de la page, navigation et modales
css/styles.css    charte graphique et mise en page responsive
js/data.js        référentiels : statuts, typologies, régions et départements
js/store.js       persistance localStorage et opérations sur les données
js/app.js         rendu des vues, routage et interactions
```

## Pistes pour les versions suivantes

Suivi du chiffre d'affaires et des devis, rappels par notification, export CSV,
import d'un fichier de prospects, synchronisation multi-appareils.
