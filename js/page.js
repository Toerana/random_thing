/* Outils d'affichage partagés, et l'objet Site où chaque script range ses fonctions. */
const Site = { ui: {} };

const Page = (() => {
  const $ = idElement => document.getElementById(idElement);
  const fmt = n => n.toLocaleString('fr-FR');
  const pl = (n, un, plusieurs = un + 's') => `${fmt(n)}\u00a0${n > 1 ? plusieurs : un}`;
  const pc = n => `${n}\u00a0%`;
  const jour = d => new Date(d).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // Espaces insécables avant la ponctuation double et dans les guillemets.
  const typo = x => typeof x === 'string' ? x.replace(/ ([?!:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : x;

  // Construit un élément. Les textes passent toujours par append(), jamais par du HTML.
  function h(balise, attributs = {}, ...enfants) {
    const el = document.createElement(balise);
    for (const [cle, v] of Object.entries(attributs)) {
      if (v === null || v === undefined || v === false) continue;
      if (cle.startsWith('on')) el.addEventListener(cle.slice(2), v);
      else if (cle === 'html') el.innerHTML = v; // uniquement nos dessins et les leçons assemblées par outils/construire.py
      else el.setAttribute(cle, v === true ? '' : typo(v));
    }
    el.append(...enfants.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false).map(typo));
    return el;
  }
  const svg = code => h('span', { html: code, style: 'display:contents' });
  const bouton = (texte, onclick, { classe = 'btn', cle = null, ...reste } = {}) => h('button', { type: 'button', class: classe, 'data-cle': cle, onclick, ...reste }, texte);

  // Un rendu remplace les éléments : on rend le focus à celui qui l'avait.
  function garderFocus(zone, rendu, repli) {
    const actif = document.activeElement, dedans = zone.contains(actif);
    const cle = dedans ? actif.closest('[data-cle]')?.dataset.cle : null;
    rendu();
    if (!dedans || zone.contains(document.activeElement)) return;
    (cle && zone.querySelector(`[data-cle="${CSS.escape(cle)}"]:not(:disabled)`) || (repli && zone.querySelector(repli)))?.focus({ preventScroll: true });
  }

  /* --- Progression : trois segments, un par palier de 100 % --- */
  const jauge = a => h('div', { class: 'jauge', role: 'img', 'aria-label': `${a.pourcent} %, ${a.etoiles} ${a.etoiles > 1 ? 'étoiles' : 'étoile'} sur 3` },
    a.paliers.map((p, i) => h('span', {}, h('div', { class: 'barre' }, h('i', { style: `width:${p.fait * 100 / p.total}%` })), svg(Dessins.etoile(i < a.etoiles)))));

  /* --- Boîtes de dialogue --- */
  function ouvrirBoite(titre, contenu, actions, { annuler = 'Annuler' } = {}) {
    const boite = $('boite');
    return new Promise(resoudre => {
      boite.replaceChildren(h('form', { novalidate: true, onsubmit: e => { e.preventDefault(); resoudre(true); boite.close(); } },
        h('h2', { id: 'boite-titre' }, titre), contenu,
        h('div', { class: 'actions' }, annuler && bouton(annuler, () => boite.close(), { classe: 'btn neutre' }), actions)));
      // « close » peut arriver en retard : on ignore celui d'une boîte précédente.
      const surFermeture = () => {
        if (boite.open) return;
        boite.removeEventListener('close', surFermeture);
        resoudre(false); // sans effet si la boîte a été validée
      };
      boite.addEventListener('close', surFermeture);
      if (!boite.open) boite.showModal();
    });
  }
  const demander = ({ titre, texte, action, extra, annuler }) =>
    ouvrirBoite(titre, [[texte].flat().map(t => h('p', {}, t)), extra], h('button', { type: 'submit', class: 'btn plein' }, action), { annuler });

  /* --- Bulle et fêtes --- */
  const bulle = $('bulle'); // gardée ici : le panneau qui l'héberge peut la retirer de la page en se redessinant
  let minuterie = 0;
  function dire(texte, sobre = false, duree = 2400) {
    const hote = document.querySelector('dialog:modal') || document.body;
    try { bulle.hidePopover(); } catch { /* navigateur sans popover : la bulle reste en position fixe */ }
    hote.append(bulle); // dans le dialogue ouvert, sinon elle serait inerte
    bulle.className = sobre ? 'sobre' : '';
    bulle.textContent = typo(texte);
    bulle.hidden = false;
    try { bulle.showPopover(); } catch { /* idem */ }
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { try { bulle.hidePopover(); } catch { /* idem */ } bulle.hidden = true; }, duree);
  }
  function jouer(scenes) {
    const [s, ...suite] = scenes, fete = $('fete');
    if (!s) { if (fete.open) fete.close(); return; }
    fete.replaceChildren(h('div', {}, h('div', { 'data-monde': s.monde, html: s.dessin }), h('h2', { id: 'fete-titre' }, s.titre),
      s.gain && h('p', {}, h('span', { class: 'gain' }, s.gain)), h('p', {}, s.texte), bouton('Continuer', () => jouer(suite), { classe: 'btn plein' })));
    if (!fete.open) fete.showModal();
    fete.querySelector('button').focus();
  }

  return { $, fmt, pl, pc, jour, typo, h, svg, bouton, garderFocus, jauge, ouvrirBoite, demander, dire, jouer };
})();

if (!window.Contenu?.economie || !window.Contenu?.justice) {
  Page.$('alerte').textContent = 'Le contenu du cours est introuvable. Lance « python outils/construire.py » dans le dossier du site, puis recharge la page.';
  Page.$('alerte').hidden = false;
  throw new Error('donnees/economie.js ou donnees/justice.js est absent');
}
Site.L = creerLogique(window.Contenu);
Site.MONDES = {
  economie: { nom: 'Le Royaume de l’Économie', court: 'Économie', boss: 'Le Grand Argentier', vaincu: 'vaincu' },
  justice: { nom: 'La Citadelle de la Justice', court: 'Justice', boss: 'La Juge de Pierre', vaincu: 'vaincue' },
};
