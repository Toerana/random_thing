/* Tête du monde, carte des lieux et panneaux. */
(() => {
  const { $, h, svg, pl, pc, bouton, garderFocus, jauge, demander } = Page;
  const { L, MONDES, ui } = Site;
  const cours = m => L.contenu[m];
  const nomDe = (m, n) => cours(m).notions.find(x => x.id === n).nom;
  const ETAPES = {
    lecon: 'Leçon', 'lot-1': 'Flashcards 1', 'lot-2': 'Flashcards 2',
    'qcm-facile': 'QCM facile', 'qcm-moyen': 'QCM moyen', 'qcm-difficile': 'QCM difficile', 'variante-1': 'Variante 1', 'variante-2': 'Variante 2',
  };
  Site.nomExercice = cle => {
    const [m, lieu, nom] = cle.split('/');
    return `${ETAPES[nom]}, ${lieu === 'boss' ? MONDES[m].boss : nomDe(m, lieu)}`;
  };
  // Une session sans aucune réponse ne compte pas comme commencée, sauf au boss où l'heure tourne.
  const commence = cle => { const s = L.session(Site.etat, cle); return !!s && (L.exercice(cle).genre === 'boss' || s.reponses.some(r => r !== null)); };
  // Où en est-on : premier lieu ouvert non validé, sinon le boss, sinon le premier lieu à perfectionner.
  function courant(m) {
    const e = Site.etat, ids = cours(m).notions.map(n => n.id), b = L.boss(e, m);
    return ids.find(n => L.ouverte(e, m, n) && !L.valide(e, m, n)) || (b.ouvert && !b.vaincu ? 'boss' : ids.find(n => L.avancement(e, m, n).etoiles < 3)) || 'boss';
  }
  Site.courant = courant;

  /* --- Tête --- */
  const versLaSuite = (a, notion) => a.etoiles === 3 ? 'Tout est réussi à 90 % ou plus.'
    : a.etoiles === 0 ? (notion ? 'Réussis le QCM moyen à 50 % pour ouvrir la suite.' : `${pl(a.paliers[0].fait, 'QCM moyen réussi', 'QCM moyens réussis')} sur ${a.paliers[0].total}`)
    : a.etoiles === 1 ? `Vers 200 % : ${a.paliers[1].fait} sur ${a.paliers[1].total} autres exercices à 50 %`
    : `Vers 300 % : ${a.paliers[2].fait} sur ${a.paliers[2].total} exercices à 90 %`;
  Site.rendreTete = () => {
    const m = ui.monde, e = Site.etat, a = L.avancement(e, m), p = L.precision(e, m);
    $('titre-monde').textContent = MONDES[m].nom;
    $('matiere').textContent = cours(m).nom;
    $('progression').replaceChildren(h('strong', {}, pc(a.pourcent)), jauge(a), h('span', { class: 'note' }, versLaSuite(a)));
    $('precision').textContent = p ? pc(p.pourcent) : 'À venir';
    $('precision-note').textContent = !p ? 'Dès ton premier QCM' : p.nombre > 1 ? `Moyenne de tes ${p.nombre} derniers QCM` : 'Sur 1 QCM';
    rendreOutils(m);
  };
  function rendreOutils(m) {
    const e = Site.etat, enCours = Object.keys(e.enCours).filter(c => c.startsWith(m + '/') && commence(c)).sort((a, b) => e.enCours[a].debut < e.enCours[b].debut ? 1 : -1)[0];
    let contenu;
    if (enCours) {
      const s = L.session(e, enCours);
      contenu = [bouton(`Reprendre : ${Site.nomExercice(enCours)}`, () => Site.aller(enCours), { classe: 'btn plein', cle: 'continuer' }),
        h('p', { class: 'note' }, `${pl(s.reponses.filter(r => r !== null).length, 'réponse donnée', 'réponses données')} sur ${s.reponses.length}`)];
    } else {
      const lieu = courant(m), b = L.boss(e, m), etape = lieu === 'boss' ? null : L.conseil(e, m, lieu);
      contenu = lieu === 'boss' && b.vaincu ? h('p', { class: 'note' }, 'Tout est réussi à 90 % ou plus, et le boss est tombé. Il ne reste rien à conquérir ici.')
        : lieu === 'boss' ? bouton(`Affronter ${MONDES[m].boss}`, () => Site.aller(`${m}/boss`), { classe: 'btn plein', cle: 'continuer' })
        : bouton(`Continuer : ${ETAPES[etape]}, ${nomDe(m, lieu)}`, () => Site.ouvrir(`${m}/${lieu}/${etape}`), { classe: 'btn plein', cle: 'continuer' });
    }
    garderFocus($('outils'), () => $('outils').replaceChildren(...[contenu].flat()));
  }

  /* --- Carte --- */
  const lieuxAffiches = new Map();
  let mondeAffiche = null;

  const hasard = (graine, k) => {
    let v = 2166136261 ^ k;
    for (const c of graine) v = Math.imul(v ^ c.charCodeAt(0), 16777619);
    v ^= v >>> 13; v = Math.imul(v, 1274126177); v ^= v >>> 16;
    return (v >>> 0) / 4294967296;
  };

  function disposer(etapes, largeur) {
    const colonnes = Math.max(2, Math.min(5, Math.floor(largeur / 195)));
    const pas = largeur / colonnes, taille = Math.min(pas - 22, colonnes === 2 ? 136 : 164);
    const hauteurDessin = taille * 146 / 140, rang = hauteurDessin + 78;
    const points = etapes.slice(0, -1).map((e, i) => {
      const r = Math.floor(i / colonnes), c = r % 2 ? colonnes - 1 - i % colonnes : i % colonnes;
      const x = pas * (c + .5) + (hasard(e.cle, 1) - .5) * (pas - taille) * .6, y = r * rang + hasard(e.cle, 2) * 20;
      return { x, y, taille, rang: r, sol: y + hauteurDessin * .79 };
    });
    const rangs = Math.ceil(points.length / colonnes), tailleBoss = Math.min(270, largeur * .72), haut = rangs * rang + 26;
    points.push({ x: largeur / 2, y: haut, taille: tailleBoss, rang: rangs, sol: haut + tailleBoss * .8 });
    return { points, pas, hauteur: haut + tailleBoss * .97 + 72 };
  }

  const n1 = v => v.toFixed(1);
  function courbeFermee(pts) {
    const p = i => pts[(i + pts.length) % pts.length];
    return pts.map((a, i) => {
      const b = p(i + 1), avant = p(i - 1), apres = p(i + 2);
      return `${i ? '' : `M${n1(a.x)} ${n1(a.y)}`}C${n1(a.x + (b.x - avant.x) / 6)} ${n1(a.y + (b.y - avant.y) / 6)} ${n1(b.x - (apres.x - a.x) / 6)} ${n1(b.y - (apres.y - a.y) / 6)} ${n1(b.x)} ${n1(b.y)}`;
    }).join('') + 'Z';
  }
  // Royaume : lignes de profondeur autour des îles. Citadelle : tracés de bastions.
  function contours(monde, e, p) {
    const classe = e.plein ? 'onde plein' : e.eveille ? 'onde eveil' : 'onde';
    return [1, 2, 3].map(k => {
      const rx = p.taille * (.43 + k * .105), ry = rx * .42, pts = [];
      if (monde === 'economie') for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, f = 1 + (hasard(e.cle, i + 10) - .5) * .11 * k;
        pts.push({ x: p.x + Math.cos(a) * rx * f, y: p.sol + Math.sin(a) * ry * f });
      } else for (let i = 0; i < 16; i++) {
        const a = (i + .5) / 16 * Math.PI * 2, f = i % 4 === 1 || i % 4 === 2 ? .93 : 1.1;
        pts.push({ x: p.x + Math.cos(a) * rx * f, y: p.sol + Math.sin(a) * ry * f });
      }
      const d = monde === 'economie' ? courbeFermee(pts) : `M${pts.map(q => `${n1(q.x)} ${n1(q.y)}`).join('L')}Z`;
      return `<path class="${classe}" style="opacity:${[1, .62, .32][k - 1]}" d="${d}"/>`;
    }).join('');
  }
  function sentier(monde, a, b, largeur, pas) {
    const rond = monde === 'economie';
    if (b.boss) return rond ? `M${n1(a.x)} ${n1(a.sol)}C${n1(a.x)} ${n1(a.sol + 110)} ${n1(b.x)} ${n1(b.y - 70)} ${n1(b.x)} ${n1(b.y + 50)}`
      : `M${n1(a.x)} ${n1(a.sol)}V${n1(b.y - 6)}H${n1(b.x)}V${n1(b.y + 50)}`;
    if (a.rang === b.rang) {
      const mx = (a.x + b.x) / 2;
      return rond ? `M${n1(a.x)} ${n1(a.sol)}C${n1(mx)} ${n1(a.sol + 26)} ${n1(mx)} ${n1(b.sol - 26)} ${n1(b.x)} ${n1(b.sol)}` : `M${n1(a.x)} ${n1(a.sol)}H${n1(mx)}V${n1(b.sol)}H${n1(b.x)}`;
    }
    const cote = a.x > largeur / 2 ? 1 : -1, bord = cote > 0 ? largeur - 5 : 5;
    return rond ? `M${n1(a.x)} ${n1(a.sol)}C${n1(bord + cote * pas * .12)} ${n1(a.sol + 20)} ${n1(bord + cote * pas * .12)} ${n1(b.sol - 20)} ${n1(b.x)} ${n1(b.sol)}`
      : `M${n1(a.x)} ${n1(a.sol)}H${n1(bord)}V${n1(b.sol)}H${n1(b.x)}`;
  }
  function etapesDeCarte(m) {
    const e = Site.etat, ici = courant(m), b = L.boss(e, m), aVous = nom => nom === ici && !(nom === 'boss' && b.vaincu);
    const archives = { cle: 'archives', type: 'porte', nom: 'Archives', eveille: true, ouverture: 1, classes: ['r', 'clair'], texte: 'Lectures bonus', libelle: 'Archives, lectures bonus' };
    const notions = cours(m).notions.map(n => {
      const f = L.fiche(e, m, n.id), a = L.avancement(e, m, n.id), ouvert = L.ouverte(e, m, n.id), valide = L.valide(e, m, n.id);
      const lots = f.lots.filter(l => l.length).length, touche = f.lue || lots > 0 || Object.values(f.qcm).some(l => l.length);
      return {
        cle: n.id, type: 'notion', nom: n.nom, eveille: ouvert, plein: a.etoiles >= 2, etoiles: ouvert ? a.etoiles : null, texte: 'Fermé',
        classes: [!ouvert && 'ferme', touche && 'r', (f.lue || valide) && 'clair', lots === 1 && 'f1', lots === 2 && 'f', valide && 'q', a.etoiles >= 2 && 'complet', aVous(n.id) && 'ici'],
        libelle: `${n.nom}, ${ouvert ? `${a.pourcent} %, ${pl(a.etoiles, 'étoile')} sur 3` : 'lieu fermé'}`,
      };
    });
    const boss = {
      cle: 'boss', type: 'boss', nom: MONDES[m].boss, eveille: b.ouvert, plein: b.vaincu, texte: b.vaincu ? `Boss ${MONDES[m].vaincu}` : b.ouvert ? 'Boss final, prêt au combat' : 'Boss final, endormi',
      classes: ['boss', b.ouvert && 'debloque r clair', b.vaincu && 'vaincu f complet'],
      libelle: `Boss final, ${MONDES[m].boss}, ${b.vaincu ? MONDES[m].vaincu : b.ouvert ? 'prêt au combat' : 'endormi'}`,
    };
    return [archives, ...notions, boss];
  }

  Site.rendreCarte = () => {
    const carte = $('carte'), monde = ui.monde, largeur = carte.clientWidth;
    if (!largeur) return;
    if (mondeAffiche !== monde) { lieuxAffiches.forEach(el => el.remove()); lieuxAffiches.clear(); mondeAffiche = monde; }
    const liste = etapesDeCarte(monde), { points, pas, hauteur } = disposer(liste, largeur);
    points[points.length - 1].boss = true;
    carte.style.height = `${hauteur}px`;

    liste.forEach((e, i) => {
      let el = lieuxAffiches.get(e.cle);
      if (!el) {
        el = h('button', { type: 'button', onclick: () => Site.aller(`${monde}/${e.cle}`) },
          svg(e.type === 'notion' ? Dessins.notion(monde, e.cle) : Dessins[e.type](monde)), h('span', { class: 'nom' }), h('span', { class: 'pas' }));
        lieuxAffiches.set(e.cle, el);
      }
      // Ordre du parcours au clavier. On ne déplace que si besoin : déplacer coupe les animations et le focus.
      if (carte.children[i + 1] !== el) carte.insertBefore(el, carte.children[i + 1] || null);
      el.className = ['lieu', ...e.classes.filter(Boolean)].join(' ');
      el.setAttribute('aria-label', Page.typo(e.libelle));
      const p = points[i];
      el.style.cssText = `left:${n1(p.x)}px;top:${n1(p.y)}px;width:${n1(p.taille)}px;--ouverture:${e.ouverture || 0}`;
      el.querySelector('.nom').textContent = Page.typo(e.nom);
      el.querySelector('.pas').replaceChildren(...(typeof e.etoiles === 'number' ? [0, 1, 2].map(k => svg(Dessins.etoile(k < e.etoiles))) : [e.texte]));
    });
    marquerChoix();

    $('terrain').setAttribute('viewBox', `0 0 ${largeur} ${n1(hauteur)}`);
    $('terrain').innerHTML = liste.map((e, i) => contours(monde, e, points[i])).join('')
      + liste.slice(1).map((e, i) => `<path class="sentier${e.eveille && liste[i].eveille ? ' allume' : ''}" d="${sentier(monde, points[i], points[i + 1], largeur, pas)}"/>`).join('');
  };
  function marquerChoix() {
    for (const [cle, el] of lieuxAffiches) {
      const actif = ui.grandEcran.matches && cle === ui.lieu;
      el.querySelector('.nom').style.outline = actif ? '2px solid var(--c)' : '';
      el.querySelector('.nom').style.outlineOffset = actif ? '2px' : '';
      if (actif) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    }
  }
  let largeurVue = 0;
  new ResizeObserver(([entree]) => {
    const l = Math.round(entree.contentRect.width);
    if (l && l !== largeurVue) { largeurVue = l; Site.rendreCarte(); }
  }).observe($('carte'));

  /* --- Panneau : à côté de la carte sur PC, tiroir modal sur téléphone --- */
  Site.fermerPanneau = () => { if ($('panneau').matches(':modal')) $('panneau').close(); };
  Site.rendrePanneau = () => {
    const m = ui.monde, lieu = ui.lieu || (ui.grandEcran.matches ? ui.lieu = courant(m) : null);
    const p = $('panneau');
    if (!lieu) { Site.fermerPanneau(); p.removeAttribute('open'); return; }
    const contenu = lieu === 'archives' ? panneauArchives(m) : lieu === 'boss' ? panneauBoss(m) : L.ouverte(Site.etat, m, lieu) ? panneauNotion(m, lieu) : panneauFerme(m, lieu);
    garderFocus(p, () => p.replaceChildren(...contenu.filter(Boolean)), '#panneau-titre');
    marquerChoix();
    if (ui.grandEcran.matches) { Site.fermerPanneau(); p.setAttribute('open', ''); }
    else if (!p.matches(':modal')) { p.removeAttribute('open'); p.showModal(); p.scrollTop = 0; $('panneau-titre').focus({ preventScroll: true }); }
  };
  const fermer = () => Site.aller(ui.monde, { retour: true });
  $('panneau').addEventListener('cancel', e => { e.preventDefault(); fermer(); });
  $('panneau').addEventListener('click', e => {
    if (e.target !== e.currentTarget || !e.target.matches(':modal')) return;
    if (e.clientY < e.target.getBoundingClientRect().top) fermer();
  });
  const teteDePanneau = (titre, sous) => h('div', { class: 'p-tete' },
    h('div', {}, h('h2', { id: 'panneau-titre', tabindex: '-1' }, titre), sous && h('p', {}, sous)),
    bouton('✕', fermer, { classe: 'croix fermer', 'aria-label': 'Fermer' }));

  const ligne = ({ cle, titre, note, fait, action, faire, conseillee }) => h('section', { class: `etape${fait ? ' faite' : ''}${conseillee ? ' conseillee' : ''}` },
    svg(Dessins.coche), h('h3', {}, titre), h('p', { class: 'note' }, note),
    bouton(action, faire, { classe: `btn${conseillee ? ' plein' : ' neutre'}`, cle, 'aria-label': `${action} : ${titre}` }));

  function panneauNotion(m, id) {
    const e = Site.etat, n = cours(m).notions.find(x => x.id === id), f = L.fiche(e, m, id), a = L.avancement(e, m, id), conseil = L.conseil(e, m, id);
    const exercice = nom => {
      const cle = `${m}/${id}/${nom}`, x = L.exercice(cle), l = L.essais(e, cle), best = L.meilleur(l), [base, bonus] = L.BAREME[x.genre];
      const quoi = x.genre === 'lot' ? x.source.theme : nom === 'qcm-moyen' && !L.atteint(l, 50) ? '50 % pour ouvrir la suite' : `${x.elements.length} questions`;
      return ligne({
        cle, titre: ETAPES[nom], fait: L.atteint(l, 50), conseillee: conseil === nom,
        note: best ? `Meilleur score : ${pc(L.pourcentage(best))}. ${x.genre === 'lot' ? quoi : pl(l.length, 'essai')}` : `${quoi}. ${base}\u00a0à\u00a0${base + bonus}\u00a0XP`,
        action: commence(cle) ? 'Reprendre' : l.length ? 'Refaire' : 'Commencer', faire: () => Site.ouvrir(cle),
      });
    };
    const coffre = (palier, xp, nom) => h('div', { class: `coffret${a.etoiles >= palier ? ' ouvert' : ''}` }, svg(Dessins.coffre(false)),
      h('p', { class: a.etoiles >= palier ? null : 'note' }, a.etoiles >= palier ? h('span', { class: 'gain' }, `${nom} ouvert, +${xp} XP`) : `${nom} à ${palier}00 % : ${xp} XP`));
    return [teteDePanneau(n.nom, n.chapitre),
      h('div', { class: 'p-jauge' }, h('strong', {}, pc(a.pourcent)), jauge(a), h('p', { class: 'note' }, versLaSuite(a, true))),
      ligne({ cle: `${m}/${id}/lecon`, titre: 'Leçon', note: f.lue ? 'Lue' : `${L.XP.lecon} XP`, fait: f.lue, conseillee: conseil === 'lecon', action: f.lue ? 'Relire' : 'Lire', faire: () => Site.aller(`${m}/${id}/lecon`) }),
      ...['lot-1', 'lot-2', 'qcm-facile', 'qcm-moyen', 'qcm-difficile'].map(exercice),
      coffre(2, L.XP.coffre, 'Coffre de l’Élan'), coffre(3, L.XP.coffreOr, 'Coffre d’or')];
  }
  function panneauFerme(m, id) {
    const liste = cours(m).notions, i = liste.findIndex(n => n.id === id), avant = liste[i - 1], ici = courant(m);
    return [teteDePanneau(liste[i].nom, liste[i].chapitre),
      h('p', {}, `Ce lieu est encore fermé. Il s’ouvre quand le QCM moyen de « ${avant.nom} » est réussi à 50 %.`),
      h('p', { style: 'margin-top:16px' }, bouton(`Aller à « ${nomDe(m, ici)} »`, () => Site.aller(`${m}/${ici}`), { classe: 'btn plein', cle: 'aller' }))];
  }
  function panneauBoss(m) {
    const e = Site.etat, b = L.boss(e, m), nom = MONDES[m].boss, a = L.avancement(e, m).paliers[0];
    if (!b.ouvert) return [teteDePanneau(nom, 'Boss final, encore endormi'),
      h('p', {}, `Il s’éveille quand les ${a.total} QCM moyens sont réussis à 50 %. Tu en as ${a.fait}.`),
      h('p', { class: 'note', style: 'margin-top:12px' }, 'Le combat est un QCM sur tout le cours : 30 questions en 1 heure, comme à l’examen.')];
    const variante = i => {
      const cle = `${m}/boss/variante-${i}`, l = L.essais(e, cle), best = L.meilleur(l), enCours = commence(cle);
      return [ligne({
        cle, titre: `Variante ${i}`, fait: L.atteint(l, 50), conseillee: enCours || (!b.vaincu && !l.length && !commence(`${m}/boss/variante-${3 - i}`)),
        note: enCours ? 'Combat en cours, l’heure tourne' : best ? `Meilleur score : ${pc(L.pourcentage(best))}. ${pl(l.length, 'essai')}` : `30 questions, 1 heure. ${L.XP.boss} à ${L.XP.boss + L.XP.bossBonus} XP`,
        action: enCours ? 'Reprendre' : l.length ? 'Refaire' : 'Combattre', faire: () => Site.ouvrir(cle),
      }), !enCours && L.copie(e, cle) && bouton(`Revoir ma dernière copie de la variante ${i}`, () => Site.aller(cle), { classe: 'lien', cle: `copie-${i}` })];
    };
    return [teteDePanneau(nom, b.vaincu ? `Boss ${MONDES[m].vaincu}. Tu peux retenter le combat.` : 'Choisis ta variante. Une seule réussie à 50 % suffit pour gagner.'),
      ...variante(1), ...variante(2),
      h('div', { class: `coffret${b.vaincu ? ' ouvert' : ''}` }, svg(Dessins.coffre(false)),
        h('p', { class: b.vaincu ? null : 'note' }, b.vaincu ? h('span', { class: 'gain' }, `Trésor du boss remporté, +${L.XP.bossVaincu} XP`) : `Trésor du boss : ${L.XP.bossVaincu} XP`))];
  }
  function panneauArchives(m) {
    return [teteDePanneau('Archives', 'Le reste du cours, à lire si tu veux. Ces pages n’ont ni flashcards ni QCM et ne comptent pas dans la progression.'),
      h('ul', { class: 'archives' }, cours(m).bonus.map(b => h('li', {}, h('span', {}, b.nom), bouton('Lire', () => Site.aller(`${m}/archives/${b.id}`), { classe: 'btn neutre', cle: b.id, 'aria-label': `Lire : ${b.nom}` })))),
      h('p', { class: 'p-pied' }, h('a', { class: 'lien', href: encodeURI(cours(m).pdf), target: '_blank', rel: 'noopener' }, 'Ouvrir le cours complet en PDF'))];
  }

  /* --- Lancer un exercice : le boss demande confirmation, car l'heure tourne --- */
  Site.ouvrir = async cle => {
    if (cle.endsWith('/lecon')) return Site.aller(cle);
    const x = L.exercice(cle);
    if (!commence(cle)) {
      if (x.genre === 'boss' && !await demander({
        titre: `Variante ${x.index + 1}, prêt ?`, action: 'Lancer l’heure', annuler: 'Pas encore',
        texte: ['30 questions, 1 heure. Tu peux revenir sur tes réponses jusqu’à la fin.', 'Le temps continue même si tu fermes la page. À zéro, ta copie est rendue telle quelle. La correction vient ensuite.'],
      })) return;
      L.abandonner(Site.etat, cle);
      L.demarrer(Site.etat, cle);
      Site.sauver();
    }
    ui.bilan = null; ui.position = null;
    Site.aller(cle);
  };
})();
