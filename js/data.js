/* =========================================================================
   Référentiels de l'application — Suivi Commercial Alto Risk
   ========================================================================= */
(function (global) {
  'use strict';

  var STATUTS = [
    { id: 'prospect', label: 'Prospect' },
    { id: 'client', label: 'Client' }
  ];

  var TYPOLOGIES = [
    { id: 'securite_privee', label: 'Sécurité privée' },
    { id: 'sdis', label: 'SDIS' },
    { id: 'revendeur', label: 'Revendeur' },
    { id: 'administration_chu', label: 'Administration / CHU' },
    { id: 'autre', label: 'Autre' }
  ];

  var TYPES_ACTION = [
    { id: 'rdv', label: 'RDV' },
    { id: 'relance', label: 'Relance' },
    { id: 'devis', label: 'Devis' },
    { id: 'appel', label: 'Appel' },
    { id: 'email', label: 'E-mail' },
    { id: 'visite', label: 'Visite / démo' },
    { id: 'commande', label: 'Commande' },
    { id: 'autre', label: 'Autre' }
  ];

  /* Régions françaises et leurs départements (code + nom).
     Les régions du Sud-Est sont placées en tête pour le secteur suivi. */
  var REGIONS = [
    {
      id: 'paca',
      label: "Provence-Alpes-Côte d'Azur",
      departements: [
        ['04', 'Alpes-de-Haute-Provence'], ['05', 'Hautes-Alpes'],
        ['06', 'Alpes-Maritimes'], ['13', 'Bouches-du-Rhône'],
        ['83', 'Var'], ['84', 'Vaucluse']
      ]
    },
    {
      id: 'ara',
      label: 'Auvergne-Rhône-Alpes',
      departements: [
        ['01', 'Ain'], ['03', 'Allier'], ['07', 'Ardèche'], ['15', 'Cantal'],
        ['26', 'Drôme'], ['38', 'Isère'], ['42', 'Loire'], ['43', 'Haute-Loire'],
        ['63', 'Puy-de-Dôme'], ['69', 'Rhône'], ['73', 'Savoie'], ['74', 'Haute-Savoie']
      ]
    },
    {
      id: 'occitanie',
      label: 'Occitanie',
      departements: [
        ['09', 'Ariège'], ['11', 'Aude'], ['12', 'Aveyron'], ['30', 'Gard'],
        ['31', 'Haute-Garonne'], ['32', 'Gers'], ['34', 'Hérault'], ['46', 'Lot'],
        ['48', 'Lozère'], ['65', 'Hautes-Pyrénées'], ['66', 'Pyrénées-Orientales'],
        ['81', 'Tarn'], ['82', 'Tarn-et-Garonne']
      ]
    },
    {
      id: 'corse',
      label: 'Corse',
      departements: [['2A', 'Corse-du-Sud'], ['2B', 'Haute-Corse']]
    },
    {
      id: 'bfc',
      label: 'Bourgogne-Franche-Comté',
      departements: [
        ['21', "Côte-d'Or"], ['25', 'Doubs'], ['39', 'Jura'], ['58', 'Nièvre'],
        ['70', 'Haute-Saône'], ['71', 'Saône-et-Loire'], ['89', 'Yonne'],
        ['90', 'Territoire de Belfort']
      ]
    },
    {
      id: 'bretagne',
      label: 'Bretagne',
      departements: [
        ['22', "Côtes-d'Armor"], ['29', 'Finistère'], ['35', 'Ille-et-Vilaine'],
        ['56', 'Morbihan']
      ]
    },
    {
      id: 'cvl',
      label: 'Centre-Val de Loire',
      departements: [
        ['18', 'Cher'], ['28', 'Eure-et-Loir'], ['36', 'Indre'],
        ['37', 'Indre-et-Loire'], ['41', 'Loir-et-Cher'], ['45', 'Loiret']
      ]
    },
    {
      id: 'grand_est',
      label: 'Grand Est',
      departements: [
        ['08', 'Ardennes'], ['10', 'Aube'], ['51', 'Marne'], ['52', 'Haute-Marne'],
        ['54', 'Meurthe-et-Moselle'], ['55', 'Meuse'], ['57', 'Moselle'],
        ['67', 'Bas-Rhin'], ['68', 'Haut-Rhin'], ['88', 'Vosges']
      ]
    },
    {
      id: 'hdf',
      label: 'Hauts-de-France',
      departements: [
        ['02', 'Aisne'], ['59', 'Nord'], ['60', 'Oise'], ['62', 'Pas-de-Calais'],
        ['80', 'Somme']
      ]
    },
    {
      id: 'idf',
      label: 'Île-de-France',
      departements: [
        ['75', 'Paris'], ['77', 'Seine-et-Marne'], ['78', 'Yvelines'],
        ['91', 'Essonne'], ['92', 'Hauts-de-Seine'], ['93', 'Seine-Saint-Denis'],
        ['94', 'Val-de-Marne'], ['95', "Val-d'Oise"]
      ]
    },
    {
      id: 'normandie',
      label: 'Normandie',
      departements: [
        ['14', 'Calvados'], ['27', 'Eure'], ['50', 'Manche'], ['61', 'Orne'],
        ['76', 'Seine-Maritime']
      ]
    },
    {
      id: 'na',
      label: 'Nouvelle-Aquitaine',
      departements: [
        ['16', 'Charente'], ['17', 'Charente-Maritime'], ['19', 'Corrèze'],
        ['23', 'Creuse'], ['24', 'Dordogne'], ['33', 'Gironde'], ['40', 'Landes'],
        ['47', 'Lot-et-Garonne'], ['64', 'Pyrénées-Atlantiques'],
        ['79', 'Deux-Sèvres'], ['86', 'Vienne'], ['87', 'Haute-Vienne']
      ]
    },
    {
      id: 'pdl',
      label: 'Pays de la Loire',
      departements: [
        ['44', 'Loire-Atlantique'], ['49', 'Maine-et-Loire'], ['53', 'Mayenne'],
        ['72', 'Sarthe'], ['85', 'Vendée']
      ]
    },
    {
      id: 'outremer',
      label: 'Outre-mer',
      departements: [
        ['971', 'Guadeloupe'], ['972', 'Martinique'], ['973', 'Guyane'],
        ['974', 'La Réunion'], ['976', 'Mayotte']
      ]
    }
  ];

  function labelFrom(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].label;
    }
    return id || '';
  }

  function regionById(id) {
    for (var i = 0; i < REGIONS.length; i++) {
      if (REGIONS[i].id === id) return REGIONS[i];
    }
    return null;
  }

  /* Libellé "06 — Alpes-Maritimes" à partir du code département. */
  function departementLabel(code) {
    if (!code) return '';
    for (var i = 0; i < REGIONS.length; i++) {
      var deps = REGIONS[i].departements;
      for (var j = 0; j < deps.length; j++) {
        if (deps[j][0] === code) return deps[j][0] + ' — ' + deps[j][1];
      }
    }
    return code;
  }

  /* Tous les départements, triés par code, avec leur région d'appartenance. */
  function allDepartements() {
    var out = [];
    REGIONS.forEach(function (r) {
      r.departements.forEach(function (d) {
        out.push({ code: d[0], nom: d[1], region: r.id });
      });
    });
    return out.sort(function (a, b) { return a.code.localeCompare(b.code, 'fr'); });
  }

  global.Referentiels = {
    STATUTS: STATUTS,
    TYPOLOGIES: TYPOLOGIES,
    TYPES_ACTION: TYPES_ACTION,
    REGIONS: REGIONS,
    statutLabel: function (id) { return labelFrom(STATUTS, id); },
    typologieLabel: function (id) { return labelFrom(TYPOLOGIES, id); },
    typeActionLabel: function (id) { return labelFrom(TYPES_ACTION, id); },
    regionLabel: function (id) { return labelFrom(REGIONS, id); },
    regionById: regionById,
    departementLabel: departementLabel,
    allDepartements: allDepartements
  };
})(window);
