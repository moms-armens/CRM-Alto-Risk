/* =========================================================================
   Couche de persistance — localStorage
   Toutes les données restent sur le poste de l'utilisateur et survivent
   à la fermeture du navigateur.
   ========================================================================= */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'alto-risk-crm';
  var VERSION = 1;

  var db = { version: VERSION, fiches: [] };
  var listeners = [];

  function uid() {
    return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function persistanceDisponible() {
    try {
      var k = '__alto_test__';
      global.localStorage.setItem(k, '1');
      global.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.fiches)) {
        db = { version: parsed.version || VERSION, fiches: parsed.fiches };
      }
    } catch (e) {
      console.error('Lecture des données impossible, démarrage à vide.', e);
    }
  }

  function save() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error('Sauvegarde impossible.', e);
      global.alert(
        "Les données n'ont pas pu être sauvegardées (espace de stockage saturé " +
        'ou navigation privée). Pensez à exporter une sauvegarde.'
      );
    }
    notify();
  }

  function notify() {
    listeners.forEach(function (fn) { fn(); });
  }

  function onChange(fn) { listeners.push(fn); }

  /* ------------------------------- Fiches ------------------------------- */

  function fiches() {
    return db.fiches.slice();
  }

  function getFiche(id) {
    for (var i = 0; i < db.fiches.length; i++) {
      if (db.fiches[i].id === id) return db.fiches[i];
    }
    return null;
  }

  function normaliseFiche(data) {
    return {
      societe: (data.societe || '').trim(),
      typologie: data.typologie || 'autre',
      region: data.region || '',
      departement: data.departement || '',
      statut: data.statut || 'prospect',
      interlocuteur: {
        nom: (data.interlocuteurNom || '').trim(),
        fonction: (data.interlocuteurFonction || '').trim(),
        telephone: (data.interlocuteurTelephone || '').trim(),
        email: (data.interlocuteurEmail || '').trim()
      },
      adresse: (data.adresse || '').trim(),
      notes: (data.notes || '').trim()
    };
  }

  function addFiche(data) {
    var fiche = normaliseFiche(data);
    fiche.id = uid();
    fiche.historique = [];
    fiche.prochaineAction = null;
    fiche.createdAt = nowISO();
    fiche.updatedAt = fiche.createdAt;
    db.fiches.push(fiche);
    save();
    return fiche;
  }

  function updateFiche(id, data) {
    var fiche = getFiche(id);
    if (!fiche) return null;
    var maj = normaliseFiche(data);
    Object.keys(maj).forEach(function (k) { fiche[k] = maj[k]; });
    fiche.updatedAt = nowISO();
    save();
    return fiche;
  }

  function deleteFiche(id) {
    db.fiches = db.fiches.filter(function (f) { return f.id !== id; });
    save();
  }

  /* ------------------------------ Historique ---------------------------- */

  function addAction(ficheId, action) {
    var fiche = getFiche(ficheId);
    if (!fiche) return null;
    var entree = {
      id: uid(),
      date: action.date,
      type: action.type || 'autre',
      commentaire: (action.commentaire || '').trim(),
      createdAt: nowISO()
    };
    fiche.historique.push(entree);
    fiche.updatedAt = entree.createdAt;
    save();
    return entree;
  }

  function updateAction(ficheId, actionId, action) {
    var fiche = getFiche(ficheId);
    if (!fiche) return null;
    var entree = null;
    fiche.historique.forEach(function (a) { if (a.id === actionId) entree = a; });
    if (!entree) return null;
    entree.date = action.date;
    entree.type = action.type || 'autre';
    entree.commentaire = (action.commentaire || '').trim();
    fiche.updatedAt = nowISO();
    save();
    return entree;
  }

  function deleteAction(ficheId, actionId) {
    var fiche = getFiche(ficheId);
    if (!fiche) return;
    fiche.historique = fiche.historique.filter(function (a) { return a.id !== actionId; });
    fiche.updatedAt = nowISO();
    save();
  }

  /* --------------------------- Prochaine action ------------------------- */

  function setProchaineAction(ficheId, action) {
    var fiche = getFiche(ficheId);
    if (!fiche) return null;
    fiche.prochaineAction = action
      ? {
          date: action.date,
          type: action.type || 'autre',
          libelle: (action.libelle || '').trim()
        }
      : null;
    fiche.updatedAt = nowISO();
    save();
    return fiche.prochaineAction;
  }

  /* Bascule la prochaine action dans l'historique (action réalisée). */
  function cloreProchaineAction(ficheId, commentaire) {
    var fiche = getFiche(ficheId);
    if (!fiche || !fiche.prochaineAction) return;
    var pa = fiche.prochaineAction;
    addAction(ficheId, {
      date: pa.date,
      type: pa.type,
      commentaire: commentaire && commentaire.trim() ? commentaire.trim() : pa.libelle
    });
    setProchaineAction(ficheId, null);
  }

  /* ------------------------- Sauvegarde / restauration ------------------ */

  function exportJSON() {
    return JSON.stringify(db, null, 2);
  }

  function importJSON(texte) {
    var parsed = JSON.parse(texte);
    if (!parsed || !Array.isArray(parsed.fiches)) {
      throw new Error('Fichier de sauvegarde invalide.');
    }
    db = { version: parsed.version || VERSION, fiches: parsed.fiches };
    save();
  }

  function replaceAll(listeFiches) {
    db.fiches = listeFiches;
    save();
  }

  load();

  global.Store = {
    onChange: onChange,
    persistanceDisponible: persistanceDisponible,
    fiches: fiches,
    getFiche: getFiche,
    addFiche: addFiche,
    updateFiche: updateFiche,
    deleteFiche: deleteFiche,
    addAction: addAction,
    updateAction: updateAction,
    deleteAction: deleteAction,
    setProchaineAction: setProchaineAction,
    cloreProchaineAction: cloreProchaineAction,
    exportJSON: exportJSON,
    importJSON: importJSON,
    replaceAll: replaceAll
  };
})(window);
