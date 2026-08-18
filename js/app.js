/* =========================================================================
   Suivi Commercial Alto Risk — logique applicative
   ========================================================================= */
(function (global) {
  'use strict';

  var R = global.Referentiels;
  var Store = global.Store;

  var vue = document.getElementById('vue');
  var modal = document.getElementById('modal');
  var modalTitre = document.getElementById('modal-titre');
  var modalBody = document.getElementById('modal-body');
  var toastEl = document.getElementById('toast');

  var filtres = { statut: '', typologie: '', region: '', departement: '', recherche: '' };
  var toastTimer = null;

  /* ======================= Utilitaires génériques ======================= */

  function esc(valeur) {
    return String(valeur == null ? '' : valeur)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function isoDepuisDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function aujourdhuiISO() { return isoDepuisDate(new Date()); }

  /* Dimanche de la semaine en cours (fin de la fenêtre "cette semaine"). */
  function finDeSemaineISO() {
    var d = new Date();
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return isoDepuisDate(d);
  }

  function dateDepuisISO(iso) {
    var p = String(iso || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function formatDate(iso, style) {
    if (!iso) return '';
    var d = dateDepuisISO(iso);
    if (isNaN(d.getTime())) return iso;
    var opts = style === 'court'
      ? { day: 'numeric', month: 'short' }
      : { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' };
    return d.toLocaleDateString('fr-FR', opts);
  }

  function joursEcart(iso) {
    var a = dateDepuisISO(aujourdhuiISO()).getTime();
    var b = dateDepuisISO(iso).getTime();
    return Math.round((b - a) / 86400000);
  }

  /* Catégorie d'échéance : retard | jour | semaine | plus_tard | aucune */
  function categorie(iso) {
    if (!iso) return 'aucune';
    var today = aujourdhuiISO();
    if (iso < today) return 'retard';
    if (iso === today) return 'jour';
    return iso <= finDeSemaineISO() ? 'semaine' : 'plus_tard';
  }

  var LIBELLE_CATEGORIE = {
    retard: 'En retard',
    jour: "Aujourd'hui",
    semaine: 'Cette semaine',
    plus_tard: 'Planifiée',
    aucune: 'Aucune action prévue'
  };

  function echeanceRelative(iso) {
    var n = joursEcart(iso);
    if (n === 0) return "aujourd'hui";
    if (n === 1) return 'demain';
    if (n === -1) return "hier";
    return n < 0 ? 'il y a ' + Math.abs(n) + ' jours' : 'dans ' + n + ' jours';
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  function optionsHTML(items, selection, placeholder) {
    var html = placeholder ? '<option value="">' + esc(placeholder) + '</option>' : '';
    items.forEach(function (it) {
      html += '<option value="' + esc(it.value) + '"' +
        (it.value === selection ? ' selected' : '') + '>' + esc(it.label) + '</option>';
    });
    return html;
  }

  function optionsReferentiel(liste, selection, placeholder) {
    return optionsHTML(liste.map(function (i) {
      return { value: i.id, label: i.label };
    }), selection, placeholder);
  }

  function optionsDepartements(regionId, selection, placeholder) {
    var deps;
    if (regionId) {
      var r = R.regionById(regionId);
      deps = r ? r.departements.map(function (d) {
        return { code: d[0], nom: d[1] };
      }) : [];
    } else {
      deps = R.allDepartements();
    }
    return optionsHTML(deps.map(function (d) {
      return { value: d.code, label: d.code + ' — ' + d.nom };
    }), selection, placeholder);
  }

  /* ============================ Tri / filtres =========================== */

  function trierFiches(liste) {
    return liste.sort(function (a, b) {
      return a.societe.localeCompare(b.societe, 'fr', { sensitivity: 'base' });
    });
  }

  function fichesFiltrees() {
    var q = filtres.recherche.trim().toLowerCase();
    return trierFiches(Store.fiches().filter(function (f) {
      if (filtres.statut && f.statut !== filtres.statut) return false;
      if (filtres.typologie && f.typologie !== filtres.typologie) return false;
      if (filtres.region && f.region !== filtres.region) return false;
      if (filtres.departement && f.departement !== filtres.departement) return false;
      if (q) {
        var cible = [
          f.societe, f.interlocuteur && f.interlocuteur.nom,
          f.interlocuteur && f.interlocuteur.email,
          f.interlocuteur && f.interlocuteur.telephone,
          f.departement, R.regionLabel(f.region), f.notes
        ].join(' ').toLowerCase();
        if (cible.indexOf(q) === -1) return false;
      }
      return true;
    }));
  }

  function filtreActif() {
    return !!(filtres.statut || filtres.typologie || filtres.region ||
      filtres.departement || filtres.recherche.trim());
  }

  /* ============================== Fragments ============================= */

  function badgesFiche(f) {
    return '<span class="badge badge--' + esc(f.statut) + '">' + esc(R.statutLabel(f.statut)) + '</span>' +
      '<span class="badge badge--typologie">' + esc(R.typologieLabel(f.typologie)) + '</span>' +
      (f.departement || f.region
        ? '<span class="badge badge--geo">' +
            esc(f.departement ? R.departementLabel(f.departement) : R.regionLabel(f.region)) +
          '</span>'
        : '');
  }

  function badgeEcheance(f) {
    var cat = categorie(f.prochaineAction && f.prochaineAction.date);
    if (cat === 'aucune') return '<span class="badge badge--aucune">Aucune action prévue</span>';
    return '<span class="badge badge--' + cat + '">' + esc(LIBELLE_CATEGORIE[cat]) +
      ' · ' + esc(formatDate(f.prochaineAction.date, 'court')) + '</span>';
  }

  /* ========================== Vue : tableau de bord ===================== */

  function actionsParCategorie() {
    var groupes = { retard: [], jour: [], semaine: [], plus_tard: [] };
    Store.fiches().forEach(function (f) {
      if (!f.prochaineAction || !f.prochaineAction.date) return;
      var cat = categorie(f.prochaineAction.date);
      groupes[cat].push({ fiche: f, action: f.prochaineAction });
    });
    Object.keys(groupes).forEach(function (k) {
      groupes[k].sort(function (a, b) { return a.action.date.localeCompare(b.action.date); });
    });
    return groupes;
  }

  function carteAction(item, cat) {
    var f = item.fiche, a = item.action;
    return '<a class="action" href="#/fiche/' + esc(f.id) + '">' +
      '<span class="action__haut">' +
        '<span class="action__societe">' + esc(f.societe) + '</span>' +
        '<span class="action__date">' + esc(formatDate(a.date, 'court')) +
          (cat === 'retard' ? ' · ' + esc(echeanceRelative(a.date)) : '') +
        '</span>' +
      '</span>' +
      '<span class="action__libelle">' +
        esc(R.typeActionLabel(a.type)) + (a.libelle ? ' — ' + esc(a.libelle) : '') +
      '</span>' +
      '<span class="action__meta">' +
        esc(R.statutLabel(f.statut)) + ' · ' + esc(R.typologieLabel(f.typologie)) +
        (f.departement ? ' · ' + esc(f.departement) : '') +
      '</span>' +
    '</a>';
  }

  function colonne(cat, titre, items, messageVide) {
    return '<section class="colonne colonne--' + cat + '">' +
      '<header class="colonne__head">' +
        '<h2 class="colonne__titre">' + esc(titre) + '</h2>' +
        '<span class="colonne__compteur">' + items.length + '</span>' +
      '</header>' +
      '<div class="colonne__corps">' +
        (items.length
          ? items.map(function (i) { return carteAction(i, cat); }).join('')
          : '<p class="vide">' + esc(messageVide) + '</p>') +
      '</div>' +
    '</section>';
  }

  function vueAccueil() {
    var toutes = Store.fiches();
    var groupes = actionsParCategorie();
    var nbClients = toutes.filter(function (f) { return f.statut === 'client'; }).length;
    var nbProspects = toutes.filter(function (f) { return f.statut === 'prospect'; }).length;
    var sansAction = toutes.filter(function (f) {
      return !f.prochaineAction || !f.prochaineAction.date;
    }).length;

    if (!toutes.length) {
      vue.innerHTML = enteteAccueil() + etatVideGlobal();
      return;
    }

    vue.innerHTML = enteteAccueil() +
      '<div class="kpis">' +
        kpi(nbClients, 'Clients', '') +
        kpi(nbProspects, 'Prospects', '') +
        kpi(groupes.retard.length, 'En retard', 'retard') +
        kpi(groupes.jour.length, "Aujourd'hui", 'jour') +
      '</div>' +
      '<div class="colonnes">' +
        colonne('retard', 'En retard', groupes.retard, 'Rien en retard, tout est à jour.') +
        colonne('jour', "Aujourd'hui", groupes.jour, "Aucune action prévue aujourd'hui.") +
        colonne('semaine', 'À venir cette semaine', groupes.semaine, 'Aucune action d’ici dimanche.') +
      '</div>' +
      '<p class="info-plus-tard">' +
        (groupes.plus_tard.length
          ? '<strong>' + groupes.plus_tard.length + '</strong> action(s) planifiée(s) au-delà de cette semaine.'
          : 'Aucune action planifiée au-delà de cette semaine.') +
        (sansAction
          ? ' <span class="sans-action">' + sansAction +
            ' fiche(s) sans prochaine action définie.</span>' +
            ' <a href="#/repertoire">Voir le répertoire</a>'
          : '') +
      '</p>';
  }

  function enteteAccueil() {
    return '<div class="page-titre">' +
      '<div>' +
        '<h1>Mes actions du jour</h1>' +
        '<p class="sous-titre">' + esc(formatDate(aujourdhuiISO())) + '</p>' +
      '</div>' +
      '<button class="btn btn--primary" type="button" data-action="nouvelle-fiche">+ Nouvelle fiche</button>' +
    '</div>';
  }

  function kpi(valeur, label, variante) {
    return '<div class="kpi' + (variante ? ' kpi--' + variante : '') + '">' +
      '<div class="kpi__valeur">' + valeur + '</div>' +
      '<div class="kpi__label">' + esc(label) + '</div>' +
    '</div>';
  }

  function etatVideGlobal() {
    return '<div class="etat-vide">' +
      '<h2>Aucune fiche pour le moment</h2>' +
      '<p>Créez votre première fiche client ou prospect pour commencer à suivre ' +
        'vos rendez-vous, relances et devis.</p>' +
      '<div class="etat-vide__boutons">' +
        '<button class="btn btn--primary" type="button" data-action="nouvelle-fiche">+ Créer une fiche</button>' +
        '<button class="btn btn--outline" type="button" data-action="donnees-exemple">Charger des données d’exemple</button>' +
      '</div>' +
    '</div>';
  }

  /* ============================ Vue : répertoire ======================== */

  function vueRepertoire() {
    var liste = fichesFiltrees();
    var total = Store.fiches().length;

    vue.innerHTML = '<div class="page-titre">' +
        '<div>' +
          '<h1>Répertoire</h1>' +
          '<p class="sous-titre">Clients et prospects du secteur Sud-Est</p>' +
        '</div>' +
        '<button class="btn btn--primary" type="button" data-action="nouvelle-fiche">+ Nouvelle fiche</button>' +
      '</div>' +
      blocFiltres(liste.length, total) +
      (total === 0
        ? etatVideGlobal()
        : liste.length
          ? '<div class="liste">' + liste.map(ligneFiche).join('') + '</div>'
          : '<div class="etat-vide"><h2>Aucun résultat</h2>' +
            '<p>Aucune fiche ne correspond aux filtres sélectionnés.</p>' +
            '<div class="etat-vide__boutons">' +
            '<button class="btn btn--outline" type="button" data-action="reinit-filtres">Réinitialiser les filtres</button>' +
            '</div></div>');
  }

  function blocFiltres(nbAffiches, total) {
    if (!total) return '';
    return '<form class="filtres" id="form-filtres" autocomplete="off">' +
      '<div class="champ filtres__recherche">' +
        '<label class="champ__label" for="f-recherche">Recherche</label>' +
        '<input type="search" id="f-recherche" name="recherche" placeholder="Société, interlocuteur, e-mail…" value="' + esc(filtres.recherche) + '">' +
      '</div>' +
      '<div class="champ">' +
        '<label class="champ__label" for="f-statut">Statut</label>' +
        '<select id="f-statut" name="statut">' + optionsReferentiel(R.STATUTS, filtres.statut, 'Tous') + '</select>' +
      '</div>' +
      '<div class="champ">' +
        '<label class="champ__label" for="f-typologie">Typologie</label>' +
        '<select id="f-typologie" name="typologie">' + optionsReferentiel(R.TYPOLOGIES, filtres.typologie, 'Toutes') + '</select>' +
      '</div>' +
      '<div class="champ">' +
        '<label class="champ__label" for="f-region">Région</label>' +
        '<select id="f-region" name="region">' + optionsReferentiel(R.REGIONS, filtres.region, 'Toutes') + '</select>' +
      '</div>' +
      '<div class="champ">' +
        '<label class="champ__label" for="f-departement">Département</label>' +
        '<select id="f-departement" name="departement">' +
          optionsDepartements(filtres.region, filtres.departement, 'Tous') +
        '</select>' +
      '</div>' +
      '<div class="filtres__pied">' +
        '<span class="filtres__resultat">' + nbAffiches + ' fiche(s) sur ' + total + '</span>' +
        (filtreActif()
          ? '<button class="btn btn--ghost btn--sm" type="button" data-action="reinit-filtres">Réinitialiser</button>'
          : '') +
      '</div>' +
    '</form>';
  }

  function ligneFiche(f) {
    var interlocuteur = f.interlocuteur && f.interlocuteur.nom ? f.interlocuteur.nom : '—';
    return '<a class="fiche-ligne fiche-ligne--' + esc(f.statut) + '" href="#/fiche/' + esc(f.id) + '">' +
      '<span>' +
        '<span class="fiche-ligne__nom">' + esc(f.societe) + '</span>' +
        '<span class="fiche-ligne__meta">' + esc(interlocuteur) +
          (f.interlocuteur && f.interlocuteur.telephone ? ' · ' + esc(f.interlocuteur.telephone) : '') +
        '</span>' +
        '<span class="fiche-ligne__badges">' + badgesFiche(f) + '</span>' +
      '</span>' +
      '<span class="fiche-ligne__droite">' + badgeEcheance(f) + '</span>' +
    '</a>';
  }

  /* ============================ Vue : fiche ============================= */

  function vueFiche(id) {
    var f = Store.getFiche(id);
    if (!f) {
      vue.innerHTML = '<div class="etat-vide"><h2>Fiche introuvable</h2>' +
        '<p>Cette fiche a peut-être été supprimée.</p>' +
        '<div class="etat-vide__boutons"><a class="btn btn--primary" href="#/repertoire">Retour au répertoire</a></div></div>';
      return;
    }

    var it = f.interlocuteur || {};
    var historique = f.historique.slice().sort(function (a, b) {
      if (a.date === b.date) return (b.createdAt || '').localeCompare(a.createdAt || '');
      return b.date.localeCompare(a.date);
    });

    vue.innerHTML =
      '<a class="retour" href="#/repertoire">&larr; Retour au répertoire</a>' +
      '<section class="fiche-entete">' +
        '<h1>' + esc(f.societe) + '</h1>' +
        '<div class="fiche-entete__badges">' + badgesFiche(f) + '</div>' +
        '<div class="fiche-entete__actions">' +
          '<button class="btn btn--primary" type="button" data-action="ajouter-action" data-id="' + esc(f.id) + '">+ Ajouter une action</button>' +
          '<button class="btn btn--outline" type="button" data-action="modifier-fiche" data-id="' + esc(f.id) + '">Modifier la fiche</button>' +
          '<button class="btn btn--danger" type="button" data-action="supprimer-fiche" data-id="' + esc(f.id) + '">Supprimer</button>' +
        '</div>' +
      '</section>' +
      '<div class="grille-detail">' +
        '<div>' +
          blocProchaineAction(f) +
          blocHistorique(f, historique) +
        '</div>' +
        blocIdentite(f, it) +
      '</div>';
  }

  function blocProchaineAction(f) {
    var pa = f.prochaineAction;
    var cat = categorie(pa && pa.date);
    var corps;

    if (!pa || !pa.date) {
      corps = '<div class="prochaine prochaine--aucune">' +
        '<div class="prochaine__date">Aucune action planifiée</div>' +
        '<div class="prochaine__libelle">Définissez la prochaine échéance pour la voir apparaître sur le tableau de bord.</div>' +
        '<div class="prochaine__boutons">' +
          '<button class="btn btn--primary btn--sm" type="button" data-action="prochaine-action" data-id="' + esc(f.id) + '">Définir la prochaine action</button>' +
        '</div>' +
      '</div>';
    } else {
      corps = '<div class="prochaine prochaine--' + esc(cat) + '">' +
        '<div class="prochaine__date">' + esc(formatDate(pa.date)) +
          ' <span class="badge badge--' + esc(cat) + '">' + esc(echeanceRelative(pa.date)) + '</span>' +
        '</div>' +
        '<div class="prochaine__libelle"><strong>' + esc(R.typeActionLabel(pa.type)) + '</strong>' +
          (pa.libelle ? ' — ' + esc(pa.libelle) : '') + '</div>' +
        '<div class="prochaine__boutons">' +
          '<button class="btn btn--primary btn--sm" type="button" data-action="clore-action" data-id="' + esc(f.id) + '">Marquer comme réalisée</button>' +
          '<button class="btn btn--outline btn--sm" type="button" data-action="prochaine-action" data-id="' + esc(f.id) + '">Modifier</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-action="annuler-prochaine" data-id="' + esc(f.id) + '">Retirer</button>' +
        '</div>' +
      '</div>';
    }

    return '<section class="bloc" style="margin-bottom:1rem">' +
      '<div class="bloc__head"><h2>Prochaine action</h2></div>' +
      '<div class="bloc__corps">' + corps + '</div>' +
    '</section>';
  }

  function blocHistorique(f, historique) {
    return '<section class="bloc">' +
      '<div class="bloc__head">' +
        '<h2>Historique (' + historique.length + ')</h2>' +
        '<button class="btn btn--outline btn--sm" type="button" data-action="ajouter-action" data-id="' + esc(f.id) + '">+ Action</button>' +
      '</div>' +
      '<div class="bloc__corps">' +
        (historique.length
          ? '<ul class="timeline">' + historique.map(function (a) {
              return '<li class="timeline__item">' +
                '<div class="timeline__haut">' +
                  '<span class="timeline__date">' + esc(formatDate(a.date)) + '</span>' +
                  '<span class="badge badge--typologie">' + esc(R.typeActionLabel(a.type)) + '</span>' +
                  '<span class="timeline__outils">' +
                    '<button class="lien-outil" type="button" data-action="modifier-action" data-id="' + esc(f.id) + '" data-action-id="' + esc(a.id) + '">Modifier</button>' +
                    '<button class="lien-outil lien-outil--danger" type="button" data-action="supprimer-action" data-id="' + esc(f.id) + '" data-action-id="' + esc(a.id) + '">Supprimer</button>' +
                  '</span>' +
                '</div>' +
                (a.commentaire ? '<div class="timeline__commentaire">' + esc(a.commentaire) + '</div>' : '') +
              '</li>';
            }).join('') + '</ul>'
          : '<p class="vide">Aucune action enregistrée pour l’instant.</p>') +
      '</div>' +
    '</section>';
  }

  function blocIdentite(f, it) {
    function ligne(dt, dd) {
      return dd ? '<dt>' + esc(dt) + '</dt><dd>' + dd + '</dd>' : '';
    }
    var tel = it.telephone
      ? '<a href="tel:' + esc(it.telephone.replace(/\s+/g, '')) + '">' + esc(it.telephone) + '</a>' : '';
    var mail = it.email ? '<a href="mailto:' + esc(it.email) + '">' + esc(it.email) + '</a>' : '';

    return '<section class="bloc">' +
      '<div class="bloc__head"><h2>Informations</h2></div>' +
      '<div class="bloc__corps">' +
        '<dl class="def">' +
          ligne('Statut', esc(R.statutLabel(f.statut))) +
          ligne('Typologie', esc(R.typologieLabel(f.typologie))) +
          ligne('Région', esc(R.regionLabel(f.region))) +
          ligne('Département', esc(R.departementLabel(f.departement))) +
          ligne('Adresse', f.adresse ? esc(f.adresse) : '') +
        '</dl>' +
        '<h3 style="margin:1rem 0 .5rem;font-size:.8rem;text-transform:uppercase;letter-spacing:.5px;color:var(--gris-600)">Interlocuteur</h3>' +
        (it.nom || tel || mail || it.fonction
          ? '<dl class="def">' +
              ligne('Nom', esc(it.nom)) +
              ligne('Fonction', esc(it.fonction)) +
              ligne('Téléphone', tel) +
              ligne('E-mail', mail) +
            '</dl>'
          : '<p class="vide" style="padding:.4rem 0;text-align:left">Aucun interlocuteur renseigné.</p>') +
        (f.notes
          ? '<h3 style="margin:1rem 0 .5rem;font-size:.8rem;text-transform:uppercase;letter-spacing:.5px;color:var(--gris-600)">Notes</h3>' +
            '<p style="white-space:pre-wrap;font-size:.9rem">' + esc(f.notes) + '</p>'
          : '') +
      '</div>' +
    '</section>';
  }

  /* ============================== Modales =============================== */

  function ouvrirModal(titre, html) {
    modalTitre.textContent = titre;
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var premier = modalBody.querySelector('input, select, textarea, button');
    if (premier) premier.focus();
  }

  function fermerModal() {
    modal.hidden = true;
    modalBody.innerHTML = '';
    document.body.style.overflow = '';
  }

  function champTexte(id, label, valeur, opts) {
    opts = opts || {};
    return '<div class="champ' + (opts.large ? ' champ--large' : '') + '">' +
      '<label class="champ__label" for="' + id + '">' + esc(label) + '</label>' +
      '<input type="' + (opts.type || 'text') + '" id="' + id + '" name="' + id + '" ' +
        'value="' + esc(valeur || '') + '"' +
        (opts.required ? ' required' : '') +
        (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') +
        (opts.max ? ' maxlength="' + opts.max + '"' : '') + '>' +
    '</div>';
  }

  function champSelect(id, label, optionsHtml, large) {
    return '<div class="champ' + (large ? ' champ--large' : '') + '">' +
      '<label class="champ__label" for="' + id + '">' + esc(label) + '</label>' +
      '<select id="' + id + '" name="' + id + '">' + optionsHtml + '</select>' +
    '</div>';
  }

  function champZone(id, label, valeur, placeholder) {
    return '<div class="champ champ--large">' +
      '<label class="champ__label" for="' + id + '">' + esc(label) + '</label>' +
      '<textarea id="' + id + '" name="' + id + '" placeholder="' + esc(placeholder || '') + '">' +
        esc(valeur || '') + '</textarea>' +
    '</div>';
  }

  function piedFormulaire(libelleValider) {
    return '<div class="formulaire__erreur" data-erreur></div>' +
      '<div class="formulaire__pied">' +
        '<button class="btn btn--outline" type="button" data-close-modal>Annuler</button>' +
        '<button class="btn btn--primary" type="submit">' + esc(libelleValider) + '</button>' +
      '</div>';
  }

  /* ---------------------------- Formulaire fiche ------------------------ */

  function modalFiche(id) {
    var f = id ? Store.getFiche(id) : null;
    var it = (f && f.interlocuteur) || {};

    ouvrirModal(f ? 'Modifier la fiche' : 'Nouvelle fiche',
      '<form class="formulaire" id="form-fiche" data-fiche-id="' + esc(id || '') + '" novalidate>' +
        '<div class="formulaire__section">Société</div>' +
        champTexte('societe', 'Nom de la société *', f ? f.societe : '', { large: true, required: true, placeholder: 'Ex. SDIS 13' }) +
        champSelect('statut', 'Statut', optionsReferentiel(R.STATUTS, f ? f.statut : 'prospect')) +
        champSelect('typologie', 'Typologie', optionsReferentiel(R.TYPOLOGIES, f ? f.typologie : 'securite_privee')) +
        champSelect('region', 'Région', optionsReferentiel(R.REGIONS, f ? f.region : '', '— Choisir —')) +
        champSelect('departement', 'Département', optionsDepartements(f ? f.region : '', f ? f.departement : '', '— Choisir —')) +
        champZone('adresse', 'Adresse', f ? f.adresse : '', 'Adresse postale (facultatif)') +
        '<div class="formulaire__section">Interlocuteur</div>' +
        champTexte('interlocuteurNom', 'Nom', it.nom) +
        champTexte('interlocuteurFonction', 'Fonction', it.fonction) +
        champTexte('interlocuteurTelephone', 'Téléphone', it.telephone, { type: 'tel' }) +
        champTexte('interlocuteurEmail', 'E-mail', it.email, { type: 'email' }) +
        '<div class="formulaire__section">Notes</div>' +
        champZone('notes', 'Notes internes', f ? f.notes : '', 'Contexte, matériel en place, concurrence…') +
        piedFormulaire(f ? 'Enregistrer' : 'Créer la fiche') +
      '</form>');

    var selRegion = document.getElementById('region');
    var selDep = document.getElementById('departement');
    selRegion.addEventListener('change', function () {
      selDep.innerHTML = optionsDepartements(selRegion.value, '', '— Choisir —');
    });

    document.getElementById('form-fiche').addEventListener('submit', function (e) {
      e.preventDefault();
      var data = donneesFormulaire(this);
      var erreur = this.querySelector('[data-erreur]');
      if (!data.societe.trim()) {
        erreur.textContent = 'Le nom de la société est obligatoire.';
        return;
      }
      if (id) {
        Store.updateFiche(id, data);
        toast('Fiche mise à jour.');
      } else {
        var nouvelle = Store.addFiche(data);
        toast('Fiche créée.');
        global.location.hash = '#/fiche/' + nouvelle.id;
      }
      fermerModal();
    });
  }

  /* -------------------------- Formulaire action ------------------------- */

  function modalAction(ficheId, actionId) {
    var fiche = Store.getFiche(ficheId);
    if (!fiche) return;
    var action = null;
    if (actionId) {
      fiche.historique.forEach(function (a) { if (a.id === actionId) action = a; });
    }

    ouvrirModal(action ? 'Modifier l’action' : 'Ajouter une action à l’historique',
      '<form class="formulaire" id="form-action" novalidate>' +
        champTexte('date', 'Date *', action ? action.date : aujourdhuiISO(), { type: 'date', required: true }) +
        champSelect('type', 'Type d’action', optionsReferentiel(R.TYPES_ACTION, action ? action.type : 'appel')) +
        champZone('commentaire', 'Compte rendu', action ? action.commentaire : '', 'Ce qui a été dit, décidé, envoyé…') +
        piedFormulaire(action ? 'Enregistrer' : 'Ajouter à l’historique') +
      '</form>');

    document.getElementById('form-action').addEventListener('submit', function (e) {
      e.preventDefault();
      var data = donneesFormulaire(this);
      var erreur = this.querySelector('[data-erreur]');
      if (!data.date) { erreur.textContent = 'La date est obligatoire.'; return; }
      if (actionId) {
        Store.updateAction(ficheId, actionId, data);
        toast('Action mise à jour.');
      } else {
        Store.addAction(ficheId, data);
        toast('Action ajoutée à l’historique.');
      }
      fermerModal();
    });
  }

  /* --------------------- Formulaire prochaine action -------------------- */

  function modalProchaineAction(ficheId) {
    var fiche = Store.getFiche(ficheId);
    if (!fiche) return;
    var pa = fiche.prochaineAction || {};

    ouvrirModal('Prochaine action',
      '<form class="formulaire" id="form-prochaine" novalidate>' +
        champTexte('date', 'Date d’échéance *', pa.date || '', { type: 'date', required: true }) +
        champSelect('type', 'Type d’action', optionsReferentiel(R.TYPES_ACTION, pa.type || 'relance')) +
        champZone('libelle', 'Intitulé', pa.libelle || '', 'Ex. Relancer sur le devis DEV-2026-014') +
        piedFormulaire('Planifier') +
      '</form>');

    document.getElementById('form-prochaine').addEventListener('submit', function (e) {
      e.preventDefault();
      var data = donneesFormulaire(this);
      var erreur = this.querySelector('[data-erreur]');
      if (!data.date) { erreur.textContent = 'La date d’échéance est obligatoire.'; return; }
      Store.setProchaineAction(ficheId, data);
      toast('Prochaine action planifiée.');
      fermerModal();
    });
  }

  /* --------------------------- Clôture d'action ------------------------- */

  function modalClore(ficheId) {
    var fiche = Store.getFiche(ficheId);
    if (!fiche || !fiche.prochaineAction) return;
    var pa = fiche.prochaineAction;

    ouvrirModal('Action réalisée',
      '<form class="formulaire" id="form-clore" novalidate>' +
        '<p class="champ--large" style="grid-column:1/-1;color:var(--gris-600);margin:0">' +
          'L’action <strong>' + esc(R.typeActionLabel(pa.type)) + '</strong> du ' +
          esc(formatDate(pa.date)) + ' va être basculée dans l’historique.' +
        '</p>' +
        champZone('commentaire', 'Compte rendu', pa.libelle || '', 'Résultat de l’échange…') +
        '<div class="formulaire__section">Enchaîner</div>' +
        champTexte('suivanteDate', 'Prochaine échéance', '', { type: 'date' }) +
        champSelect('suivanteType', 'Type d’action', optionsReferentiel(R.TYPES_ACTION, 'relance')) +
        champZone('suivanteLibelle', 'Intitulé de la prochaine action', '', 'Laisser vide si aucune suite prévue') +
        piedFormulaire('Valider') +
      '</form>');

    document.getElementById('form-clore').addEventListener('submit', function (e) {
      e.preventDefault();
      var data = donneesFormulaire(this);
      Store.cloreProchaineAction(ficheId, data.commentaire);
      if (data.suivanteDate) {
        Store.setProchaineAction(ficheId, {
          date: data.suivanteDate,
          type: data.suivanteType,
          libelle: data.suivanteLibelle
        });
        toast('Action archivée et suite planifiée.');
      } else {
        toast('Action basculée dans l’historique.');
      }
      fermerModal();
    });
  }

  /* ---------------------------- Confirmations --------------------------- */

  function modalConfirmation(titre, message, libelle, onConfirm) {
    ouvrirModal(titre,
      '<div class="confirmation">' +
        '<p>' + message + '</p>' +
        '<div class="confirmation__boutons">' +
          '<button class="btn btn--outline" type="button" data-close-modal>Annuler</button>' +
          '<button class="btn btn--danger" type="button" id="btn-confirmer">' + esc(libelle) + '</button>' +
        '</div>' +
      '</div>');
    document.getElementById('btn-confirmer').addEventListener('click', function () {
      onConfirm();
      fermerModal();
    });
  }

  function donneesFormulaire(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) data[el.name] = el.value;
    });
    return data;
  }

  /* ============================== Routage ============================== */

  function route() {
    var hash = global.location.hash || '#/accueil';
    var parts = hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || 'accueil';

    if (page === 'fiche' && parts[1]) {
      vueFiche(parts[1]);
    } else if (page === 'repertoire') {
      vueRepertoire();
      brancherFiltres();
    } else {
      page = 'accueil';
      vueAccueil();
    }

    var navCourante = (page === 'fiche') ? 'repertoire' : page;
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-nav') === navCourante);
    });
    if (!focusApres) global.scrollTo(0, 0);
  }

  var focusApres = null;

  function brancherFiltres() {
    var form = document.getElementById('form-filtres');
    if (!form) return;

    form.addEventListener('submit', function (e) { e.preventDefault(); });

    form.addEventListener('change', function (e) {
      var name = e.target.name;
      if (!name || !(name in filtres)) return;
      filtres[name] = e.target.value;
      if (name === 'region') filtres.departement = '';
      route();
    });

    var recherche = document.getElementById('f-recherche');
    recherche.addEventListener('input', function () {
      filtres.recherche = recherche.value;
      focusApres = 'f-recherche';
      route();
      var champ = document.getElementById('f-recherche');
      if (champ) {
        champ.focus();
        try { champ.setSelectionRange(champ.value.length, champ.value.length); } catch (err) {}
      }
      focusApres = null;
    });

    if (focusApres) {
      var cible = document.getElementById(focusApres);
      if (cible) cible.focus();
    }
  }

  /* ========================= Événements globaux ======================== */

  document.addEventListener('click', function (e) {
    var fermeture = e.target.closest('[data-close-modal]');
    if (fermeture) { fermerModal(); return; }

    var bouton = e.target.closest('[data-action]');
    if (!bouton) return;

    var action = bouton.getAttribute('data-action');
    var id = bouton.getAttribute('data-id');
    var actionId = bouton.getAttribute('data-action-id');

    switch (action) {
      case 'nouvelle-fiche':
        modalFiche(null);
        break;
      case 'modifier-fiche':
        modalFiche(id);
        break;
      case 'supprimer-fiche':
        var fiche = Store.getFiche(id);
        if (!fiche) return;
        modalConfirmation(
          'Supprimer la fiche',
          'La fiche <strong>' + esc(fiche.societe) + '</strong> et son historique ' +
            '(' + fiche.historique.length + ' action(s)) seront définitivement supprimés.',
          'Supprimer',
          function () {
            Store.deleteFiche(id);
            toast('Fiche supprimée.');
            global.location.hash = '#/repertoire';
          }
        );
        break;
      case 'ajouter-action':
        modalAction(id, null);
        break;
      case 'modifier-action':
        modalAction(id, actionId);
        break;
      case 'supprimer-action':
        modalConfirmation(
          'Supprimer l’action',
          'Cette action sera retirée de l’historique.',
          'Supprimer',
          function () {
            Store.deleteAction(id, actionId);
            toast('Action supprimée.');
          }
        );
        break;
      case 'prochaine-action':
        modalProchaineAction(id);
        break;
      case 'clore-action':
        modalClore(id);
        break;
      case 'annuler-prochaine':
        Store.setProchaineAction(id, null);
        toast('Prochaine action retirée.');
        break;
      case 'reinit-filtres':
        filtres = { statut: '', typologie: '', region: '', departement: '', recherche: '' };
        route();
        break;
      case 'donnees-exemple':
        modalConfirmation(
          'Charger des données d’exemple',
          'Six fiches de démonstration seront ajoutées pour découvrir l’application. ' +
            'Vous pourrez les supprimer ensuite.',
          'Charger',
          function () {
            chargerExemples();
            toast('Données d’exemple chargées.');
          }
        );
        break;
      case 'exporter':
        exporterSauvegarde();
        break;
      case 'importer':
        document.getElementById('import-file').click();
        break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) fermerModal();
  });

  document.getElementById('import-file').addEventListener('change', function (e) {
    var fichier = e.target.files && e.target.files[0];
    if (!fichier) return;
    var lecteur = new FileReader();
    lecteur.onload = function () {
      try {
        var texte = String(lecteur.result);
        var apercu = JSON.parse(texte);
        var nb = apercu && Array.isArray(apercu.fiches) ? apercu.fiches.length : 0;
        modalConfirmation(
          'Importer une sauvegarde',
          'Les <strong>' + nb + '</strong> fiche(s) du fichier remplaceront ' +
            'les données actuellement enregistrées sur cet appareil.',
          'Remplacer',
          function () {
            try {
              Store.importJSON(texte);
              toast('Sauvegarde importée.');
              global.location.hash = '#/accueil';
            } catch (err) {
              global.alert('Import impossible : ' + err.message);
            }
          }
        );
      } catch (err) {
        global.alert('Fichier illisible : ce n’est pas une sauvegarde valide.');
      }
    };
    lecteur.readAsText(fichier);
    e.target.value = '';
  });

  function exporterSauvegarde() {
    var nom = 'alto-risk-crm-' + aujourdhuiISO() + '.json';
    var contenu = Store.exportJSON();

    /* Sur la page publiée en ligne, l'enregistrement d'un fichier passe
       obligatoirement par le visualiseur ; en local, le téléchargement
       direct du navigateur fait l'affaire. */
    if (global.claude && typeof global.claude.use === 'function') {
      global.claude.use('downloads').then(function (downloads) {
        if (!downloads) { telechargementDirect(nom, contenu); return; }
        return downloads.save({ filename: nom, data: contenu }).then(
          function () { toast('Sauvegarde enregistrée.'); },
          function (err) {
            if (err && err.code === 'declined') return;
            toast('Enregistrement refusé par le navigateur.');
          }
        );
      }, function () { telechargementDirect(nom, contenu); });
      return;
    }

    telechargementDirect(nom, contenu);
  }

  function telechargementDirect(nom, contenu) {
    var blob = new Blob([contenu], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nom;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('Sauvegarde exportée.');
  }

  /* ========================== Données d'exemple ======================== */

  function decalage(jours) {
    var d = new Date();
    d.setDate(d.getDate() + jours);
    return isoDepuisDate(d);
  }

  function chargerExemples() {
    var exemples = [
      {
        societe: 'SDIS 13 — Bouches-du-Rhône', statut: 'client', typologie: 'sdis',
        region: 'paca', departement: '13',
        interlocuteurNom: 'Capitaine Laurent Vidal', interlocuteurFonction: 'Chef du groupement matériel',
        interlocuteurTelephone: '04 91 00 12 34', interlocuteurEmail: 'l.vidal@sdis13.fr',
        notes: 'Marché cadre en cours. Renouvellement du parc EPI prévu au T4.',
        historique: [
          { date: decalage(-45), type: 'rdv', commentaire: 'Présentation de la nouvelle gamme au centre de Marseille.' },
          { date: decalage(-20), type: 'devis', commentaire: 'Devis DEV-2026-014 envoyé (72 équipements).' }
        ],
        prochaineAction: { date: decalage(-3), type: 'relance', libelle: 'Relancer sur le devis DEV-2026-014' }
      },
      {
        societe: 'Sécuritas Sud Provence', statut: 'client', typologie: 'securite_privee',
        region: 'paca', departement: '06',
        interlocuteurNom: 'Nadia Belkacem', interlocuteurFonction: 'Responsable exploitation',
        interlocuteurTelephone: '04 93 22 45 10', interlocuteurEmail: 'n.belkacem@exemple.fr',
        notes: 'Commandes récurrentes trimestrielles.',
        historique: [
          { date: decalage(-60), type: 'commande', commentaire: 'Commande trimestrielle validée.' },
          { date: decalage(-10), type: 'appel', commentaire: 'Point sur les délais de livraison, RAS.' }
        ],
        prochaineAction: { date: decalage(0), type: 'appel', libelle: 'Point commande T3' }
      },
      {
        societe: 'CHU de Nice', statut: 'prospect', typologie: 'administration_chu',
        region: 'paca', departement: '06',
        interlocuteurNom: 'Dr. Hélène Roux', interlocuteurFonction: 'Direction des achats',
        interlocuteurTelephone: '04 92 03 77 77', interlocuteurEmail: 'achats@exemple-chu.fr',
        notes: 'Appel d’offres attendu au printemps. Dossier de référencement à constituer.',
        historique: [
          { date: decalage(-15), type: 'email', commentaire: 'Envoi de la documentation technique et des certifications.' }
        ],
        prochaineAction: { date: decalage(0), type: 'rdv', libelle: 'Visite de présentation — 14h' }
      },
      {
        societe: 'Alpes Distribution Pro', statut: 'client', typologie: 'revendeur',
        region: 'ara', departement: '38',
        interlocuteurNom: 'Marc Fournier', interlocuteurFonction: 'Gérant',
        interlocuteurTelephone: '04 76 55 21 08', interlocuteurEmail: 'contact@exemple-adp.fr',
        notes: 'Revendeur historique, remise 22 %.',
        historique: [
          { date: decalage(-90), type: 'visite', commentaire: 'Formation produits de l’équipe commerciale.' },
          { date: decalage(-30), type: 'commande', commentaire: 'Réassort catalogue printemps.' }
        ],
        prochaineAction: { date: decalage(2), type: 'rdv', libelle: 'Revue de gamme semestrielle' }
      },
      {
        societe: 'Gard Protection Services', statut: 'prospect', typologie: 'securite_privee',
        region: 'occitanie', departement: '30',
        interlocuteurNom: 'Julien Mercier', interlocuteurFonction: 'Directeur',
        interlocuteurTelephone: '04 66 10 98 45', interlocuteurEmail: 'j.mercier@exemple.fr',
        notes: 'Contact obtenu sur le salon Preventica.',
        historique: [
          { date: decalage(-7), type: 'appel', commentaire: 'Premier échange — besoin identifié sur les gilets pare-lames.' }
        ],
        prochaineAction: { date: decalage(4), type: 'devis', libelle: 'Envoyer une proposition chiffrée' }
      },
      {
        societe: 'Mairie d’Aix-en-Provence', statut: 'prospect', typologie: 'administration_chu',
        region: 'paca', departement: '13',
        interlocuteurNom: 'Sophie Garnier', interlocuteurFonction: 'Service police municipale',
        interlocuteurTelephone: '04 42 91 90 00', interlocuteurEmail: 's.garnier@exemple-mairie.fr',
        notes: 'Budget à confirmer sur l’exercice suivant.',
        historique: [
          { date: decalage(-120), type: 'rdv', commentaire: 'Rendez-vous de découverte en mairie.' }
        ],
        prochaineAction: { date: decalage(21), type: 'relance', libelle: 'Reprendre contact après vote du budget' }
      }
    ];

    exemples.forEach(function (ex) {
      var fiche = Store.addFiche(ex);
      ex.historique.forEach(function (a) { Store.addAction(fiche.id, a); });
      Store.setProchaineAction(fiche.id, ex.prochaineAction);
    });
  }

  /* ============================ Démarrage ============================== */

  Store.onChange(route);
  global.addEventListener('hashchange', route);

  if (!Store.persistanceDisponible()) {
    var bandeau = document.createElement('p');
    bandeau.className = 'bandeau-alerte';
    bandeau.innerHTML = '<strong>Sauvegarde indisponible sur cette page.</strong> ' +
      'Ce navigateur n’autorise pas l’enregistrement local ici : les fiches saisies ' +
      'seront perdues à la fermeture. Pour un usage réel, utilisez le fichier ' +
      '« Suivi-Commercial-Alto-Risk.html » téléchargé sur votre ordinateur.';
    document.body.insertBefore(bandeau, document.body.firstChild);
  }

  if (!global.location.hash) global.location.hash = '#/accueil';
  route();
})(window);
