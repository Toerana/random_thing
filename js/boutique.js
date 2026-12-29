/* La boutique : la seule partie que l'étudiant remplit lui-même. */
(() => {
  const { $, h, fmt, pl, jour, garderFocus, dire } = Page;
  const { L } = Site;
  const SUGGESTIONS = [['Une pause de 20 minutes', 150], ['Un épisode de série', 400], ['Une soirée sans réviser', 1500]];
  Site.rendreBoutique = () => {
    const etat = Site.etat;
    const solde = L.pieces(etat), { recompenses, achats } = etat.boutique;
    const nom = h('input', { class: 'champ', id: 'r-nom', maxlength: L.MAX.nom, autocomplete: 'off' });
    const prix = h('input', { class: 'champ', id: 'r-prix', type: 'number', inputmode: 'numeric', min: 1, max: L.MAX.prix });
    const erreur = h('p', { class: 'erreur', role: 'alert' });
    const libres = SUGGESTIONS.filter(([n]) => !recompenses.some(r => r.nom === n));
    garderFocus($('vue-boutique'), () => $('vue-boutique').replaceChildren(
      h('div', { class: 'tete' },
        h('div', {}, h('h1', { id: 'titre-boutique', tabindex: '-1' }, 'La Boutique'), h('p', { class: 'sous' }, 'Chaque XP gagnée donne aussi une pièce. Dépenser ne fait jamais baisser ton niveau.')),
        h('p', { class: 'solde' }, pl(solde, 'pièce'))),
      h('div', { class: 'boutique' },
        h('div', {},
          h('h2', {}, 'Tes récompenses'),
          recompenses.length ? h('ul', { class: 'etal' }, recompenses.map(r => h('li', {},
            h('span', { class: 'quoi' }, r.nom), h('span', { class: 'prix' }, pl(r.prix, 'pièce')),
            h('button', { type: 'button', class: 'btn plein', 'data-cle': `achat-${r.id}`, disabled: r.prix > solde, 'aria-label': r.prix > solde ? null : `Acheter « ${r.nom} »`,
              onclick: () => { if (Site.agir(() => L.acheter(etat, r.id))) dire(`Achetée : ${r.nom}`); } }, r.prix > solde ? `Encore ${pl(r.prix - solde, 'pièce')}` : 'Acheter'),
            h('button', { type: 'button', class: 'croix', 'aria-label': `Retirer « ${r.nom} »`, onclick: () => Site.agir(() => { etat.boutique.recompenses = recompenses.filter(x => x.id !== r.id); }) }, '✕'))))
            : h('p', { class: 'note' }, 'Choisis ce qui te ferait plaisir cette semaine et fixe un prix.'),
          libres.length > 0 && h('div', { class: 'suggestions' }, libres.map(([n, p]) => h('button', { type: 'button', class: 'btn neutre', onclick: () => Site.agir(() => L.ajouterRecompense(etat, n, p)) }, `+ ${n}, ${pl(p, 'pièce')}`))),
          achats.length > 0 && h('div', { class: 'obtenues' }, h('h2', {}, 'Déjà obtenues'), h('ul', {}, achats.map(a => h('li', {},
            h('span', { class: 'quoi' }, a.nom), h('span', { class: 'note' }, `${pl(a.prix, 'pièce')}, ${jour(a.date)}`),
            h('button', { type: 'button', class: 'lien', 'aria-label': `Rembourser « ${a.nom} »`, onclick: () => Site.agir(() => L.annulerAchat(etat, a.id)) }, 'Rembourser'))).reverse()))),
        h('form', { class: 'comptoir pile', novalidate: true, onsubmit: e => {
          e.preventDefault();
          if (!L.propre(nom.value)) { erreur.textContent = 'Donne un nom à la récompense.'; return nom.focus(); }
          if (!Site.agir(() => L.ajouterRecompense(etat, nom.value, prix.valueAsNumber), { discret: true })) { erreur.textContent = `Le prix est un nombre entier, de 1 à ${fmt(L.MAX.prix)}.`; return prix.focus(); }
          Site.rendre(); $('r-nom').focus();
        } },
          h('h2', {}, 'Ajouter une récompense'),
          h('div', {}, h('label', { for: 'r-nom' }, 'Récompense'), nom),
          h('div', {}, h('label', { for: 'r-prix' }, 'Prix en pièces'), prix), erreur,
          h('button', { type: 'submit', class: 'btn plein' }, 'Ajouter')))), '#titre-boutique');
  };
})();
