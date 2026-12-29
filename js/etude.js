/* Écrans d'étude : leçon, flashcards, QCM, boss et corrections. */
(() => {
  const { $, h, fmt, pl, pc, bouton, garderFocus, jauge, demander } = Page;
  const { L, MONDES, ui } = Site;
  const cours = m => L.contenu[m];
  const zone = $('vue-etude');
  const etat = () => Site.etat;
  const doux = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  const notion = (m, id) => cours(m).notions.find(n => n.id === id);
  // La leçon qui contient une page du cours : d'abord celle de la question, sinon une autre.
  function lienDuCours(m, id, page) {
    const contient = n => n && n.lecon.includes(`data-page="${page}"`);
    const n = contient(notion(m, id)) ? notion(m, id) : cours(m).notions.find(contient);
    return n && L.ouverte(etat(), m, n.id) ? `${m}/${n.id}/lecon/p${page}` : null;
  }
  const revoir = (cle, m, id, page) => {
    const chemin = lienDuCours(m, id, page);
    return chemin && bouton(`Revoir dans le cours, page ${page}`, () => { ui.retour = cle; Site.aller(chemin); }, { classe: 'lien' });
  };

  const entete = ({ titre, sous, retour, texteRetour = 'Retour à la carte', extra }) => h('header', { class: 'e-tete' },
    bouton(texteRetour, () => Site.aller(retour, { retour: true }), { classe: 'lien', cle: 'retour' }),
    h('div', { class: 'e-titre' }, h('div', {}, h('h1', { id: 'titre-etude', tabindex: '-1' }, titre), sous && h('p', { class: 'sous' }, sous)), extra));
  const poser = (...contenu) => garderFocus(zone, () => zone.replaceChildren(...contenu.flat().filter(Boolean)), '#titre-etude');

  /* --- Leçon --- */
  Site.vueLecon = ({ monde: m, lieu, bonus, page }) => {
    const b = bonus && cours(m).bonus.find(x => x.id === bonus), n = !b && notion(m, lieu), texte = b || n, lue = n && L.fiche(etat(), m, n.id).lue;
    const article = h('article', { class: 'lecon', html: texte.lecon });
    const titres = [...article.querySelectorAll('h2, h3')];
    const sommaire = titres.length > 1 && h('ol', {}, titres.map(t => h('li', { class: t.tagName.toLowerCase() },
      bouton(t.textContent, () => { t.scrollIntoView({ behavior: doux() }); t.tabIndex = -1; t.focus({ preventScroll: true }); }, { classe: 'lien' }))));
    const suite = n && L.conseil(etat(), m, n.id);
    const reprise = ui.retour && L.session(etat(), ui.retour) && ui.retour;
    const pied = n && h('footer', { class: 'e-pied' }, lue
      ? [h('p', {}, h('span', { class: 'gain' }, `Leçon lue, +${L.XP.lecon} XP`)),
        h('div', { class: 'rangee' }, suite && bouton(suite.startsWith('lot') ? `Passer aux ${Site.nomExercice(`${m}/${n.id}/${suite}`).split(',')[0].toLowerCase()}` : `Passer au ${Site.nomExercice(`${m}/${n.id}/${suite}`).split(',')[0]}`, () => Site.ouvrir(`${m}/${n.id}/${suite}`), { classe: 'btn plein', cle: 'suite' }),
          bouton('Marquer comme non lue', () => { Site.agir(() => L.marquerLue(etat(), m, n.id, false)); Site.vueLecon({ monde: m, lieu }); }, { classe: 'lien' }))]
      : bouton(`J’ai lu cette leçon, +${L.XP.lecon} XP`, () => { Site.agir(() => L.marquerLue(etat(), m, n.id, true)); garder(() => Site.vueLecon({ monde: m, lieu })); }, { classe: 'btn plein', cle: 'suite' }));
    zone.className = 'vue-lecon';
    poser(entete({ titre: texte.nom, sous: b ? `Lecture bonus, ${cours(m).nom}` : n.chapitre, retour: b ? `${m}/archives` : `${m}/${lieu}` }),
      reprise && h('p', { class: 'reprise' }, bouton(`Reprendre : ${Site.nomExercice(reprise)}`, () => { ui.retour = null; Site.aller(reprise); }, { classe: 'btn plein', cle: 'reprise' })),
      h('div', { class: 'e-lecon' }, sommaire && h('nav', { class: 'sommaire', 'aria-label': 'Sommaire de la leçon' }, h('details', { open: ui.grandEcran.matches }, h('summary', {}, 'Sommaire'), sommaire)), h('div', {}, article, pied)));
    if (page) {
      const repere = article.querySelector(`[data-page="${page}"]`), bloc = repere?.closest('p, li, tr') || repere?.nextElementSibling;
      if (bloc) { bloc.scrollIntoView({ block: 'start' }); bloc.classList.add('repere'); }
    }
  };
  const garder = rendu => { const y = scrollY; rendu(); scrollTo({ top: y }); };

  /* --- Flashcards --- */
  const barre = (fait, total, nom) => h('div', { class: 'e-avance' }, h('div', { class: 'barre', role: 'progressbar', 'aria-label': nom, 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': fait }, h('i', { style: `width:${fait * 100 / total}%` })));

  function vueCartes(x, tour) {
    // « tour » décrit la série jouée : le lot entier (enregistré) ou les seules cartes à revoir (entraînement).
    const { cartes, reponses, repondre } = tour, i = reponses.findIndex(r => r === null);
    if (i < 0) return tour.fini();
    const c = cartes[i], retournee = ui.retournee === i;
    const noter = sue => { ui.retournee = null; repondre(i, sue); afficherCartes(x); $('carte-flash')?.focus({ preventScroll: true }); };
    const retourner = () => { ui.retournee = i; afficherCartes(x); $('carte-flash')?.focus({ preventScroll: true }); };
    tour.touches = { retourner: retournee ? null : retourner, noter: retournee ? noter : null };
    zone.className = 'vue-exercice';
    poser(entete({ titre: Site.nomExercice(x.cle).split(',')[0], sous: `${notion(x.matiere, x.notion).nom} : ${x.source.theme}`, retour: `${x.matiere}/${x.notion}`, texteRetour: 'Quitter, je reprendrai plus tard' }),
      barre(i, cartes.length, 'Avancement'),
      h('p', { class: 'note compte' }, `${tour.entrainement ? 'Entraînement, carte' : 'Carte'} ${i + 1} sur ${cartes.length}`),
      h('div', { class: `flash${retournee ? ' retournee' : ''}`, id: 'carte-flash', tabindex: '-1', role: 'group', 'aria-label': retournee ? 'Réponse' : 'Question', onclick: retournee ? null : retourner },
        h('p', { class: 'recto' }, c.recto), retournee && h('p', { class: 'verso' }, c.verso)),
      h('div', { class: 'e-actions' }, retournee
        ? [bouton('À revoir', () => noter(false), { classe: 'btn', cle: 'non' }), bouton('Je savais', () => noter(true), { classe: 'btn plein', cle: 'oui' })]
        : bouton('Retourner la carte', retourner, { classe: 'btn plein', cle: 'retourner' })),
      retournee && h('p', { class: 'centre' }, revoir(x.cle, x.matiere, x.notion, c.page)),
      h('p', { class: 'note clavier' }, retournee ? 'Clavier : flèche gauche pour « À revoir », flèche droite pour « Je savais ».' : 'Clavier : Espace pour retourner.'));
    ui.tour = tour;
  }
  function afficherCartes(x) {
    const s = L.session(etat(), x.cle), e = ui.entrainement;
    if (e?.cle === x.cle) return vueCartes(x, {
      entrainement: true, cartes: e.cartes, reponses: e.reponses, repondre: (i, sue) => { e.reponses[i] = sue; },
      fini: () => bilanEntrainement(x, e),
    });
    if (s) return vueCartes(x, {
      cartes: s.ordre.map(o => x.elements[o.q]), reponses: s.reponses, repondre: (i, sue) => { L.repondre(etat(), x.cle, i, sue); Site.sauver(); },
      fini: () => conclure(x),
    });
    if (ui.bilan?.cle === x.cle) return bilanCartes(x);
    Site.aller(`${x.matiere}/${x.notion}`, { remplacer: true });
  }
  function entrainer(x, cartes) { ui.entrainement = { cle: x.cle, cartes, reponses: cartes.map(() => null) }; ui.retournee = null; afficherCartes(x); }
  function bilanEntrainement(x, e) {
    const ratees = e.cartes.filter((_, i) => !e.reponses[i]);
    ui.entrainement = null;
    if (!ui.bilan || ui.bilan.cle !== x.cle) return Site.aller(`${x.matiere}/${x.notion}`, { remplacer: true });
    ui.bilan.ratees = ratees;
    bilanCartes(x, ratees.length ? `Encore ${pl(ratees.length, 'carte')} à revoir.` : 'Toutes les cartes sont sues.');
  }
  const listeCartes = (x, cartes) => h('ul', { class: 'corrections' }, cartes.map(c => h('li', {}, h('p', {}, h('b', {}, c.recto)), h('p', {}, c.verso), revoir(null, x.matiere, x.notion, c.page))));
  function bilanCartes(x, message) {
    const b = ui.bilan, ratees = b.ratees || b.session.ordre.filter((_, i) => !b.session.reponses[i]).map(o => x.elements[o.q]);
    zone.className = 'vue-exercice';
    poser(enteteBilan(x), score(x, b, message),
      ratees.length > 0 && h('section', { class: 'e-suite' }, h('h2', {}, 'À revoir'), listeCartes(x, ratees)),
      actions(x, ratees.length > 0 && bouton(`M’entraîner sur ${ratees.length > 1 ? `ces ${ratees.length} cartes` : 'cette carte'}`, () => entrainer(x, ratees), { classe: 'btn', cle: 'entrainer' })));
    remonter();
  }

  /* --- Fin d'exercice --- */
  // Enregistre l'essai, fête les gains et garde de quoi afficher le bilan.
  function conclure(x) {
    const session = L.session(etat(), x.cle);
    let essai;
    const gains = Site.agir(() => { essai = L.terminer(etat(), x.cle); });
    ui.bilan = { cle: x.cle, essai, session, xp: gains.xp, ouverts: gains.ouverts };
    ui.retour = null;
    Site.vueExercice(x.cle);
  }
  const remonter = () => { scrollTo({ top: 0 }); $('titre-etude').focus({ preventScroll: true }); };
  const enteteBilan = x => entete({ titre: Site.nomExercice(x.cle).split(',')[0], sous: x.genre === 'boss' ? MONDES[x.matiere].boss : notion(x.matiere, x.notion).nom, retour: `${x.matiere}/${x.notion || 'boss'}` });
  function score(x, b, message) {
    const p = L.pourcentage(b.essai), ouvert = b.ouverts?.[0] && notion(...b.ouverts[0].split('/')).nom;
    const verdict = message || (x.genre === 'boss' ? (p >= 50 ? `${MONDES[x.matiere].boss} est ${MONDES[x.matiere].vaincu}.` : `Il faut 50 % pour vaincre ${MONDES[x.matiere].boss}. L’essai compte quand même.`)
      : ouvert ? `« ${ouvert} » vient de s’ouvrir.`
      : p >= 90 ? 'Palier des 90 % atteint.' : p >= 50 ? 'Exercice validé. À 90 %, il compte pour la troisième étoile.'
      : x.index === 'moyen' ? 'Il faut 50 % pour ouvrir la suite. Relis les corrections, puis recommence.' : 'L’essai compte. À 50 %, l’exercice est validé.');
    return h('section', { class: 'score' }, h('p', { class: 'grand' }, h('b', {}, fmt(b.essai.points)), ` sur ${b.essai.total}`), h('p', { class: 'pourcent' }, pc(p)),
      h('p', {}, verdict), b.xp > 0 && h('p', {}, h('span', { class: 'gain' }, `+${fmt(b.xp)} XP`)),
      x.notion && h('div', { class: 'score-jauge' }, h('span', { class: 'note' }, `${notion(x.matiere, x.notion).nom} : ${pc(L.avancement(etat(), x.matiere, x.notion).pourcent)}`), jauge(L.avancement(etat(), x.matiere, x.notion))));
  }
  function actions(x, extra) {
    const m = x.matiere, ici = Site.courant(m), conseil = x.notion && L.conseil(etat(), m, x.notion), valide = x.notion && L.valide(etat(), m, x.notion);
    const suivante = valide && ici !== x.notion && !['lot-1', 'lot-2'].some(l => x.cle.endsWith(l));
    const suite = !x.notion ? null
      : suivante ? bouton(ici === 'boss' ? `Affronter ${MONDES[m].boss}` : `Aller à « ${notion(m, ici).nom} »`, () => Site.aller(`${m}/${ici}`), { classe: 'btn plein', cle: 'suite' })
      : conseil && !x.cle.endsWith(conseil) ? bouton(`Continuer : ${conseil === 'lecon' ? 'Leçon' : Site.nomExercice(`${m}/${x.notion}/${conseil}`).split(',')[0]}`, () => Site.ouvrir(`${m}/${x.notion}/${conseil}`), { classe: 'btn plein', cle: 'suite' }) : null;
    return h('div', { class: 'e-actions' }, suite, extra, bouton('Refaire', () => Site.ouvrir(x.cle), { classe: suite || extra ? 'btn neutre' : 'btn plein', cle: 'refaire' }));
  }

  /* --- QCM --- */
  const consigne = (x, q) => x.source.attendues === 1 ? 'Une seule réponse exacte.' : x.source.attendues === 2 ? 'Deux réponses exactes.' : 'Une ou plusieurs réponses exactes.';
  const VERDICTS = { 1: ['juste', 'Juste, 1 point'], 0.5: ['moitie', 'Réponse incomplète, un demi-point'], 0: ['faux', 'Faux, 0 point'] };

  // Options d'une question. « corrigee » : on montre les bonnes réponses au lieu de laisser choisir.
  function options(x, s, i, { corrigee, choix, surChoix }) {
    const q = x.elements[s.ordre[i].q], unique = x.source.attendues === 1, plein = x.source.attendues === 2 && choix.size === 2;
    return h('fieldset', { class: 'options' }, h('legend', {}, consigne(x, q)), s.ordre[i].o.map(k => {
      const o = q.options[k], prise = choix.has(k);
      const sens = !corrigee ? null : o.juste ? (prise ? ['bonne', 'Bonne réponse'] : ['oubliee', 'Bonne réponse, non cochée']) : prise ? ['mauvaise', 'Ta réponse, fausse'] : null;
      return h('label', { class: `option${prise ? ' prise' : ''}${sens ? ` ${sens[0]}` : ''}` },
        h('input', { type: unique ? 'radio' : 'checkbox', name: 'reponse', checked: prise, disabled: corrigee || (plein && !prise), 'data-cle': `o${k}`, onchange: e => {
          if (unique) choix.clear();
          choix[e.target.checked ? 'add' : 'delete'](k); surChoix(choix);
        } }),
        h('span', {}, o.texte, sens && h('small', {}, sens[1])));
    }));
  }
  const explication = (x, i, s, cle) => {
    const q = x.elements[s.ordre[i].q];
    return h('div', { class: 'explication' }, h('p', {}, q.explication), revoir(cle, x.matiere, q.notion, q.page));
  };

  function vueQuestion(x) {
    const e = etat(), s = L.session(e, x.cle), total = s.ordre.length, premiere = s.reponses.findIndex(r => r === null);
    if (ui.position === null || ui.position === undefined) ui.position = premiere < 0 ? total - 1 : premiere;
    const i = ui.position, q = x.elements[s.ordre[i].q], corrigee = s.reponses[i] !== null, points = corrigee && L.noter(q, s.reponses[i]);
    if (ui.choixDe !== `${x.cle}#${i}`) { ui.choix = new Set(s.reponses[i] || []); ui.choixDe = `${x.cle}#${i}`; }
    const pret = x.source.attendues === 2 ? ui.choix.size === 2 : ui.choix.size > 0;
    const valider = () => { if (corrigee || !pret) return; L.repondre(e, x.cle, i, [...ui.choix]); Site.sauver(); vueQuestion(x); $('verdict').focus({ preventScroll: true }); zone.querySelector('.e-actions').scrollIntoView({ block: 'nearest', behavior: doux() }); };
    const suivante = () => { if (premiere < 0) return conclure(x); ui.position = premiere; vueQuestion(x); remonter(); $('question').focus({ preventScroll: true }); };
    const restantes = s.reponses.filter(r => r === null).length;
    ui.touches = { valider: corrigee ? suivante : valider };
    zone.className = 'vue-exercice';
    poser(entete({ titre: Site.nomExercice(x.cle).split(',')[0], sous: notion(x.matiere, x.notion).nom, retour: `${x.matiere}/${x.notion}`, texteRetour: 'Quitter, je reprendrai plus tard' }),
      barre(total - restantes, total, 'Avancement'), h('p', { class: 'note compte' }, `Question ${total - restantes + (corrigee ? 0 : 1)} sur ${total}`),
      h('h2', { class: 'question', id: 'question', tabindex: '-1' }, q.question),
      options(x, s, i, { corrigee, choix: ui.choix, surChoix: () => vueQuestion(x) }),
      corrigee && h('div', { class: `verdict ${VERDICTS[points][0]}`, id: 'verdict', tabindex: '-1', role: 'status' }, h('p', { class: 'v-titre' }, VERDICTS[points][1]), explication(x, i, s, x.cle)),
      h('div', { class: 'e-actions' }, corrigee ? bouton(premiere < 0 ? 'Voir mon résultat' : 'Question suivante', suivante, { classe: 'btn plein', cle: 'suivante' })
        : bouton('Valider ma réponse', valider, { classe: 'btn plein', cle: 'valider', disabled: !pret })),
      x.source.attendues !== 1 && !corrigee && h('p', { class: 'note centre' }, `Une mauvaise case annule la question.${x.source.attendues ? '' : ' Une réponse incomplète mais juste vaut un demi-point.'}`));
  }

  /* --- Boss : une heure, correction à la fin --- */
  const duree = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function vueCombat(x) {
    const e = etat(), s = L.session(e, x.cle), total = s.ordre.length;
    ui.position ??= Math.max(0, s.reponses.findIndex(r => !r?.length));
    const i = ui.position, q = x.elements[s.ordre[i].q], choix = new Set(s.reponses[i] || []);
    const aller = k => { ui.position = k; vueCombat(x); $('question').focus({ preventScroll: true }); $('question').scrollIntoView({ block: 'nearest' }); };
    const repondues = s.reponses.filter(r => r?.length).length;
    ui.touches = { valider: () => i < total - 1 && aller(i + 1) };
    zone.className = 'vue-exercice combat';
    poser(entete({ titre: `Variante ${x.index + 1}`, sous: MONDES[x.matiere].boss, retour: `${x.matiere}/boss`, texteRetour: 'Quitter, l’heure continue',
      extra: h('p', { class: 'chrono', role: 'timer' }, h('span', { class: 'note' }, 'Temps restant '), h('b', { id: 'chrono' }, duree(L.reste(e, x.cle)))) }),
      h('nav', { class: 'grille', 'aria-label': 'Questions' }, s.reponses.map((r, k) => bouton(String(k + 1), () => aller(k), {
        classe: `case${r?.length ? ' repondue' : ''}`, cle: `q${k}`, 'aria-current': k === i ? 'true' : null, 'aria-label': `Question ${k + 1}, ${r?.length ? 'répondue' : 'sans réponse'}` }))),
      h('p', { class: 'note compte' }, `Question ${i + 1} sur ${total}`),
      h('h2', { class: 'question', id: 'question', tabindex: '-1' }, q.question),
      options(x, s, i, { corrigee: false, choix, surChoix: c => { L.repondre(e, x.cle, i, [...c]); Site.sauver(); vueCombat(x); } }),
      h('div', { class: 'e-actions' }, i > 0 && bouton('Précédente', () => aller(i - 1), { classe: 'btn neutre', cle: 'precedente' }),
        i < total - 1 && bouton('Suivante', () => aller(i + 1), { classe: 'btn', cle: 'suivante' }),
        bouton('Rendre ma copie', async () => {
          const vides = total - repondues;
          if (await demander({ titre: 'Rendre ta copie ?', action: 'Rendre ma copie', annuler: 'Continuer',
            texte: vides ? `Il reste ${pl(vides, 'question')} sans réponse. ${vides > 1 ? 'Elles compteront' : 'Elle comptera'} 0.` : 'Tu as répondu à toutes les questions.' }) && L.session(etat(), x.cle)) conclure(x);
        }, { classe: i === total - 1 || repondues === total ? 'btn plein' : 'btn neutre', cle: 'rendre' })));
  }
  Site.battre = () => {
    const x = ui.route?.vue === 'exercice' && L.exercice(ui.route.cle);
    if (x?.genre !== 'boss' || !L.session(etat(), x.cle) || !$('chrono')) return;
    const ms = L.reste(etat(), x.cle);
    $('chrono').textContent = duree(ms);
    $('chrono').parentElement.classList.toggle('presse', ms < 5 * 60000);
  };

  /* --- Correction complète --- */
  function vueCorrection(x, b) {
    const s = b.session, notes = s.ordre.map((o, i) => L.noter(x.elements[o.q], s.reponses[i]));
    const aRevoir = notes.map((p, i) => [p, i]).filter(([p]) => p < 1).map(([, i]) => i), justes = notes.map((p, i) => [p, i]).filter(([p]) => p === 1).map(([, i]) => i);
    const question = ouvert => i => h('details', { open: ouvert }, h('summary', {}, h('span', { class: `pastille ${VERDICTS[notes[i]][0]}` }, fmt(notes[i])), x.elements[s.ordre[i].q].question),
      options(x, s, i, { corrigee: true, choix: new Set(s.reponses[i] || []) }), !s.reponses[i]?.length && h('p', { class: 'note' }, 'Tu n’as pas répondu.'), explication(x, i, s, null));
    zone.className = 'vue-exercice';
    poser(enteteBilan(x), b.horsDelai && h('p', { class: 'avis' }, 'L’heure est écoulée : ta copie a été rendue telle quelle.'), score(x, b), actions(x),
      aRevoir.length > 0 && h('section', { class: 'e-suite' }, h('h2', {}, `À retravailler (${aRevoir.length})`), aRevoir.map(question(x.genre !== 'boss'))),
      justes.length > 0 && h('section', { class: 'e-suite' }, h('h2', {}, `Réussies (${justes.length})`), justes.map(question(false))));
    remonter();
  }

  /* --- Aiguillage --- */
  Site.vueExercice = cle => {
    const x = L.exercice(cle);
    if (x.genre === 'lot') return afficherCartes(x);
    if (L.session(etat(), cle)) return x.genre === 'boss' ? vueCombat(x) : vueQuestion(x);
    if (ui.bilan?.cle === cle) return vueCorrection(x, ui.bilan);
    const copie = x.genre === 'boss' && L.copie(etat(), cle), essais = L.essais(etat(), cle);
    if (copie && essais.length) return vueCorrection(x, { session: copie, essai: essais[essais.length - 1] });
    Site.aller(`${x.matiere}/${x.notion || 'boss'}`, { remplacer: true });
  };

  /* --- Clavier --- */
  document.addEventListener('keydown', e => {
    if (ui.route?.vue !== 'exercice' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog:modal')) return;
    const x = L.exercice(ui.route.cle), surBouton = e.target.closest('button, a, summary');
    if (x.genre === 'lot') {
      const t = $('carte-flash') && ui.tour?.touches;
      if (!t) return;
      if (e.key === ' ' && t.retourner && !surBouton) { e.preventDefault(); t.retourner(); }
      else if (e.key === 'ArrowLeft' && t.noter) t.noter(false);
      else if (e.key === 'ArrowRight' && t.noter) t.noter(true);
      return;
    }
    if (!$('question')) return;
    if (/^[1-5]$/.test(e.key)) zone.querySelectorAll('.option input')[e.key - 1]?.click();
    else if (e.key === 'Enter' && !surBouton) { e.preventDefault(); ui.touches?.valider(); }
  });
})();
