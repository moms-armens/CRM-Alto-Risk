/* =========================================================================
   Génère « Suivi-Commercial-Alto-Risk.html » : une version de l'application
   en un seul fichier, où la feuille de styles et les scripts sont intégrés
   directement dans la page. Ce fichier s'ouvre en double-cliquant dessus,
   sans dossier css/ ni js/ à côté.

   Lancer :  node outils/construire-fichier-unique.js
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const racine = path.join(__dirname, '..');
const sortie = path.join(racine, 'Suivi-Commercial-Alto-Risk.html');

const lire = (p) => fs.readFileSync(path.join(racine, p), 'utf8');

let html = lire('index.html');

// La feuille de styles remplace la balise <link>.
const css = lire('css/styles.css');
html = html.replace(
  '<link rel="stylesheet" href="css/styles.css">',
  '<style>\n' + css + '\n</style>'
);

// Les scripts sont intégrés dans l'ordre de chargement d'origine.
const scripts = ['js/data.js', 'js/store.js', 'js/app.js'];
scripts.forEach((chemin) => {
  const code = lire(chemin);
  if (code.includes('</script')) {
    throw new Error('Le fichier ' + chemin + ' contient une balise de fermeture de script.');
  }
  html = html.replace(
    '<script src="' + chemin + '"></script>',
    '<script>\n' + code + '\n</script>'
  );
});

// Repère visible pour distinguer cette version du code source.
html = html.replace(
  '<title>Suivi Commercial Alto Risk</title>',
  '<title>Suivi Commercial Alto Risk</title>\n  <!-- Version autonome en un seul fichier — générée par outils/construire-fichier-unique.js -->'
);

['css/styles.css', 'js/data.js', 'js/store.js', 'js/app.js'].forEach((c) => {
  if (html.includes(c)) throw new Error('Référence externe restante vers ' + c);
});

fs.writeFileSync(sortie, html, 'utf8');
console.log('Fichier généré : ' + path.basename(sortie) +
  ' (' + Math.round(fs.statSync(sortie).size / 1024) + ' Ko)');
