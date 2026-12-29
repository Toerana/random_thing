/* Règles du jeu : fonctions pures, sans affichage. Testées par tests/tests.html.
   creerLogique(contenu) reçoit le cours assemblé (voir donnees/) et renvoie toutes les règles. */
const creerLogique = contenu => {
  const VERSION = 2;
  const MATIERES = ['economie', 'justice'];
  const NIVEAUX = ['facile', 'moyen', 'difficile'];
  const XP = {
    lecon: 50, lot: 20, lotBonus: 10, qcm: 30, qcmBonus: 50, refaire: 10,
    coffre: 50, coffreOr: 100, boss: 100, bossBonus: 100, bossVaincu: 200,
  };
  const SEUIL = { valide: 50, or: 90 };
  const DUREE_BOSS = 60 * 60 * 1000;
  const MAX = { essais: 500, recompenses: 200, achats: 2000, nom: 80, prix: 99999 };

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const iso = t => new Date(t).toISOString();
  const somme = (liste, fn) => liste.reduce((t, x) => t + fn(x), 0);
  const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const objet = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const propre = nom => typeof nom === 'string' ? nom.replace(/\s+/g, ' ').trim().slice(0, MAX.nom).trim() : '';
  const notions = m => contenu[m].notions;
  const ids = m => notions(m).map(n => n.id);

  /* --- État --- */
  const ficheVide = () => ({ lue: false, lots: [[], []], qcm: { facile: [], moyen: [], difficile: [] } });
  const VIDE = ficheVide();
  const matiereVide = () => ({ notions: {}, boss: [[], []] });
  const etatInitial = () => ({
    version: VERSION, modifieLe: iso(Date.now()),
    matieres: { economie: matiereVide(), justice: matiereVide() },
    boutique: { recompenses: [], achats: [] },
    enCours: {},
    copies: {},
  });
  const fiche = (e, m, n) => e.matieres[m].notions[n] || VIDE;
  const ficheAEcrire = (e, m, n) => e.matieres[m].notions[n] ||= ficheVide();
  const marquerLue = (e, m, n, lue) => { ficheAEcrire(e, m, n).lue = lue; };

  /* --- Exercices : « economie/ch1-1-menages/qcm-moyen », « justice/boss/variante-1 » --- */
  function exercice(cle) {
    const [m, lieu, nom] = String(cle).split('/');
    if (!MATIERES.includes(m) || !nom) return null;
    if (lieu === 'boss') {
      const i = ['variante-1', 'variante-2'].indexOf(nom);
      return i < 0 ? null : { cle, matiere: m, notion: null, genre: 'boss', index: i, elements: contenu[m].boss[i].questions, source: contenu[m].boss[i] };
    }
    const n = notions(m).find(x => x.id === lieu);
    if (!n) return null;
    const lot = ['lot-1', 'lot-2'].indexOf(nom);
    if (lot >= 0) return { cle, matiere: m, notion: lieu, genre: 'lot', index: lot, elements: n.lots[lot].cartes, source: n.lots[lot] };
    const niveau = NIVEAUX.find(x => nom === `qcm-${x}`);
    return niveau ? { cle, matiere: m, notion: lieu, genre: 'qcm', index: niveau, elements: n.qcm[niveau].questions, source: n.qcm[niveau] } : null;
  }
  function essais(e, cle) {
    const x = exercice(cle);
    if (!x) return [];
    if (x.genre === 'boss') return e.matieres[x.matiere].boss[x.index];
    return fiche(e, x.matiere, x.notion)[x.genre === 'lot' ? 'lots' : 'qcm'][x.index];
  }
  const meilleur = liste => liste.length ? liste.reduce((a, b) => b.points / b.total > a.points / a.total ? b : a) : null;
  const atteint = (liste, seuil) => liste.some(x => x.points * 100 >= x.total * seuil);
  const pourcentage = x => Math.floor(x.points * 100 / x.total);

  /* --- Notation : une erreur annule la question, une réponse incomplète vaut un demi-point --- */
  function noter(question, choix) {
    if (!choix || !choix.length || choix.some(i => !question.options[i]?.juste)) return 0;
    return new Set(choix).size === question.options.filter(o => o.juste).length ? 1 : 0.5;
  }

  /* --- Progression --- */
  function avancement(e, m, n) {
    const f = (n ? [n] : ids(m)).map(x => fiche(e, m, x));
    const moyens = f.map(x => x.qcm.moyen), autres = f.flatMap(x => [...x.lots, x.qcm.facile, x.qcm.difficile]);
    const palier = (listes, seuil) => ({ fait: listes.filter(l => atteint(l, seuil)).length, total: listes.length });
    const paliers = [palier(moyens, SEUIL.valide), palier(autres, SEUIL.valide), palier([...moyens, ...autres], SEUIL.or)];
    let etoiles = 0;
    while (etoiles < 3 && paliers[etoiles].fait === paliers[etoiles].total) etoiles++;
    const suivant = paliers[etoiles];
    return { paliers, etoiles, pourcent: etoiles * 100 + (suivant ? Math.floor(suivant.fait * 100 / suivant.total) : 0) };
  }
  const valide = (e, m, n) => atteint(fiche(e, m, n).qcm.moyen, SEUIL.valide);
  function ouverte(e, m, n) {
    const i = ids(m).indexOf(n);
    return i === 0 || (i > 0 && valide(e, m, ids(m)[i - 1]));
  }
  const boss = (e, m) => ({
    ouvert: ids(m).every(n => valide(e, m, n)),
    vaincu: e.matieres[m].boss.some(l => atteint(l, SEUIL.valide)),
  });
  function accessible(e, cle) {
    const x = exercice(cle);
    return !!x && (x.genre === 'boss' ? boss(e, x.matiere).ouvert : ouverte(e, x.matiere, x.notion));
  }
  // Prochaine étape conseillée dans un lieu, ou null quand tout est à 90 %.
  function conseil(e, m, n) {
    const f = fiche(e, m, n), l = nom => essais(e, `${m}/${n}/${nom}`);
    if (!f.lue) return 'lecon';
    return ['lot-1', 'lot-2'].find(x => !l(x).length)
      || ['qcm-moyen', 'qcm-facile', 'qcm-difficile', 'lot-1', 'lot-2'].find(x => !atteint(l(x), SEUIL.valide))
      || ['lot-1', 'lot-2', 'qcm-facile', 'qcm-moyen', 'qcm-difficile'].find(x => !atteint(l(x), SEUIL.or)) || null;
  }

  /* --- Exercice en cours --- */
  const melanger = (n, hasard) => {
    const t = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  };
  const session = (e, cle) => e.enCours[cle] || null;
  const copie = (e, cle) => e.copies[cle] || null; // dernière copie rendue d'un boss, pour sa correction
  // Reprend l'exercice commencé, ou en prépare un nouveau.
  function demarrer(e, cle, { maintenant = Date.now(), hasard = Math.random } = {}) {
    const x = exercice(cle);
    if (!x || !accessible(e, cle)) throw new RangeError('Ce lieu est encore fermé.');
    return e.enCours[cle] ||= {
      debut: iso(maintenant),
      ordre: melanger(x.elements.length, hasard).map(q => x.genre === 'lot' ? { q } : { q, o: melanger(x.elements[q].options.length, hasard) }),
      reponses: x.elements.map(() => null),
    };
  }
  // i = position dans l'ordre affiché. Réponse : true ou false pour une carte, numéros des options pour une question.
  function repondre(e, cle, i, reponse) { session(e, cle).reponses[i] = reponse; }
  const abandonner = (e, cle) => { delete e.enCours[cle]; };
  function points(cle, s) {
    const x = exercice(cle);
    return s.ordre.reduce((t, { q }, i) => t + (x.genre === 'lot' ? (s.reponses[i] === true ? 1 : 0) : noter(x.elements[q], s.reponses[i])), 0);
  }
  const fin = s => Date.parse(s.debut) + DUREE_BOSS;
  function reste(e, cle, maintenant = Date.now()) {
    const s = session(e, cle);
    return s && exercice(cle).genre === 'boss' ? Math.min(DUREE_BOSS, Math.max(0, fin(s) - maintenant)) : null;
  }
  function terminer(e, cle, maintenant = Date.now()) {
    const s = session(e, cle);
    if (!s) return null;
    const x = exercice(cle), essai = { id: id(), date: iso(maintenant), points: points(cle, s), total: s.ordre.length };
    if (x.genre === 'boss') { e.matieres[x.matiere].boss[x.index].push(essai); e.copies[cle] = s; }
    else ficheAEcrire(e, x.matiere, x.notion)[x.genre === 'lot' ? 'lots' : 'qcm'][x.index].push(essai);
    abandonner(e, cle);
    return essai;
  }
  // Rend les copies de boss dont l'heure est passée, même si la page était fermée.
  function rendreEcoulees(e, maintenant = Date.now()) {
    const finies = Object.keys(e.enCours).filter(cle => reste(e, cle, maintenant) === 0);
    finies.forEach(cle => terminer(e, cle, fin(session(e, cle))));
    return finies;
  }

  /* --- XP --- */
  const BAREME = { lot: [XP.lot, XP.lotBonus], qcm: [XP.qcm, XP.qcmBonus], boss: [XP.boss, XP.bossBonus] };
  function xpEssais(genre, liste) {
    if (!liste.length) return 0;
    const [base, bonus] = BAREME[genre], m = meilleur(liste);
    return base + XP.refaire * (liste.length - 1) + Math.round(bonus * m.points / m.total);
  }
  function xpNotion(e, m, n) {
    const f = fiche(e, m, n), { etoiles } = avancement(e, m, n);
    return (f.lue ? XP.lecon : 0) + somme(f.lots, l => xpEssais('lot', l)) + somme(NIVEAUX, x => xpEssais('qcm', f.qcm[x]))
      + (etoiles >= 2 ? XP.coffre : 0) + (etoiles >= 3 ? XP.coffreOr : 0);
  }
  const xpBoss = (e, m) => somme(e.matieres[m].boss, l => xpEssais('boss', l)) + (boss(e, m).vaincu ? XP.bossVaincu : 0);
  const xpTotal = e => somme(MATIERES, m => somme(ids(m), n => xpNotion(e, m, n)) + xpBoss(e, m));
  function niveau(xp) {
    let n = 1, palier = 100, acquis = xp;
    while (acquis >= palier) { acquis -= palier; palier += 50; n++; }
    return { niveau: n, acquis, palier };
  }
  function precision(e, m) {
    const notes = [...ids(m).flatMap(n => Object.values(fiche(e, m, n).qcm).flat()), ...e.matieres[m].boss.flat()]
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).slice(-10);
    return notes.length ? { pourcent: Math.round(somme(notes, x => x.points / x.total) * 100 / notes.length), nombre: notes.length } : null;
  }

  /* --- Boutique : 1 XP gagnée = 1 pièce --- */
  const pieces = e => Math.max(0, xpTotal(e) - somme(e.boutique.achats, a => a.prix));
  function ajouterRecompense(e, nom, prix) {
    const n = propre(nom);
    if (!n || !entier(prix, 1, MAX.prix) || e.boutique.recompenses.length >= MAX.recompenses) return null;
    const r = { id: id(), nom: n, prix };
    e.boutique.recompenses.push(r);
    return r;
  }
  function acheter(e, idRecompense) {
    const r = e.boutique.recompenses.find(x => x.id === idRecompense);
    if (!r || r.prix > pieces(e)) return false;
    e.boutique.achats.push({ id: id(), nom: r.nom, prix: r.prix, date: iso(Date.now()) });
    return true;
  }
  const annulerAchat = (e, idAchat) => { e.boutique.achats = e.boutique.achats.filter(a => a.id !== idAchat); };

  /* --- Récompenses à fêter : on compare avant et après --- */
  function bilan(e) {
    const xp = xpTotal(e), lieux = MATIERES.flatMap(m => ids(m).map(n => ({ cle: `${m}/${n}`, etoiles: avancement(e, m, n).etoiles, ouvert: ouverte(e, m, n) })));
    return {
      xp, niveau: niveau(xp).niveau,
      coffres: lieux.filter(l => l.etoiles >= 2).length, coffresOr: lieux.filter(l => l.etoiles >= 3).length,
      ouverts: lieux.filter(l => l.ouvert).map(l => l.cle),
      boss: MATIERES.filter(m => boss(e, m).vaincu), eveil: MATIERES.filter(m => boss(e, m).ouvert),
    };
  }
  const gains = (avant, apres) => {
    const nouveaux = cle => apres[cle].filter(x => !avant[cle].includes(x));
    return {
      xp: apres.xp - avant.xp, niveau: apres.niveau > avant.niveau ? apres.niveau : null,
      coffres: Math.max(0, apres.coffres - avant.coffres), coffresOr: Math.max(0, apres.coffresOr - avant.coffresOr),
      ouverts: nouveaux('ouverts'), boss: nouveaux('boss'), eveil: nouveaux('eveil'),
    };
  };

  /* --- Vérification d'une sauvegarde ou d'un fichier importé --- */
  function nettoyer(brut) {
    const liste = (v, max) => Array.isArray(v) ? v.filter(objet).slice(0, max) : [];
    if (!objet(brut) || !objet(brut.matieres) || !MATIERES.every(m => objet(brut.matieres[m]))) throw new RangeError('Ce fichier ne vient pas de ce site.');
    if (brut.version !== VERSION) throw new RangeError('Ce fichier vient d’une autre version du site.');

    const vus = new Set();
    const idUnique = v => {
      const r = typeof v === 'string' && v && v.length <= 40 && !vus.has(v) ? v : id();
      vus.add(r);
      return r;
    };
    const date = v => typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? iso(Date.parse(v)) : iso(Date.now());
    const nettoyerEssais = v => liste(v, MAX.essais)
      .filter(x => entier(x.total, 1, 1000) && entier(x.points * 2, 0, x.total * 2) && typeof x.points === 'number')
      .map(x => ({ id: idUnique(x.id), date: date(x.date), points: x.points, total: x.total }));
    const matiere = (m, cle) => {
      const r = matiereVide(), src = objet(m.notions) ? m.notions : {};
      for (const n of ids(cle)) if (objet(src[n])) {
        const f = src[n], lots = Array.isArray(f.lots) ? f.lots : [], qcm = objet(f.qcm) ? f.qcm : {};
        r.notions[n] = { lue: f.lue === true, lots: [0, 1].map(i => nettoyerEssais(lots[i])), qcm: Object.fromEntries(NIVEAUX.map(x => [x, nettoyerEssais(qcm[x])])) };
      }
      r.boss = [0, 1].map(i => nettoyerEssais(Array.isArray(m.boss) ? m.boss[i] : null));
      return r;
    };
    const permutation = (t, n) => Array.isArray(t) && t.length === n && [...t].sort((a, b) => a - b).every((v, i) => v === i);
    const nettoyerSession = (cle, s) => {
      const x = exercice(cle);
      if (!x || !objet(s) || !Array.isArray(s.ordre) || !s.ordre.every(objet) || !Array.isArray(s.reponses) || Number.isNaN(Date.parse(s.debut))) return null;
      if (!permutation(s.ordre.map(o => o.q), x.elements.length) || s.reponses.length !== x.elements.length) return null;
      if (x.genre !== 'lot' && !s.ordre.every(o => permutation(o.o, x.elements[o.q].options.length))) return null;
      const reponse = (r, i) => x.genre === 'lot' ? (typeof r === 'boolean' ? r : null)
        : Array.isArray(r) && r.every(k => entier(k, 0, x.elements[s.ordre[i].q].options.length - 1)) ? [...new Set(r)] : null;
      return { debut: date(s.debut), ordre: s.ordre.map(o => x.genre === 'lot' ? { q: o.q } : { q: o.q, o: [...o.o] }), reponses: s.reponses.map(reponse) };
    };

    const b = objet(brut.boutique) ? brut.boutique : {};
    const article = r => propre(r.nom) && entier(r.prix, 1, MAX.prix);
    const e = {
      version: VERSION, modifieLe: date(brut.modifieLe),
      matieres: { economie: matiere(brut.matieres.economie, 'economie'), justice: matiere(brut.matieres.justice, 'justice') },
      boutique: {
        recompenses: liste(b.recompenses, MAX.recompenses).filter(article).map(r => ({ id: idUnique(r.id), nom: propre(r.nom), prix: r.prix })),
        achats: liste(b.achats, MAX.achats).filter(article).map(a => ({ id: idUnique(a.id), nom: propre(a.nom), prix: a.prix, date: date(a.date) })),
      },
      enCours: {},
      copies: {},
    };
    for (const [cle, s] of Object.entries(objet(brut.enCours) ? brut.enCours : {})) {
      const propreSession = nettoyerSession(cle, s);
      if (propreSession && accessible(e, cle)) e.enCours[cle] = propreSession;
    }
    for (const [cle, s] of Object.entries(objet(brut.copies) ? brut.copies : {})) {
      const c = nettoyerSession(cle, s);
      if (c && exercice(cle).genre === 'boss') e.copies[cle] = c;
    }
    return e;
  }

  return {
    VERSION, MATIERES, NIVEAUX, XP, BAREME, SEUIL, DUREE_BOSS, MAX, contenu, etatInitial, fiche, marquerLue, propre,
    exercice, essais, meilleur, atteint, pourcentage, noter, avancement, valide, ouverte, boss, accessible, conseil,
    session, copie, demarrer, repondre, abandonner, points, reste, terminer, rendreEcoulees,
    xpEssais, xpNotion, xpBoss, xpTotal, niveau, precision,
    pieces, ajouterRecompense, acheter, annulerAchat, bilan, gains, nettoyer,
  };
};
