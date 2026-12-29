/* Assemblage : sauvegarde, navigation, bandeau, thème, export et import. Toute règle de jeu vit dans logique.js. */
(() => {
  const { $, h, fmt, pl, pc, bouton, garderFocus, demander, dire, jouer } = Page;
  const { L, MONDES, ui } = Site;
  const CLE = 'revision-semaine:v2', CLE_THEME = 'revision-semaine:theme';

  /* --- Sauvegarde --- */
  function alerter(texte) { $('alerte').textContent = Page.typo(texte); $('alerte').hidden = false; }
  function charger() {
    let texte = null;
    try { texte = localStorage.getItem(CLE); } catch { return L.etatInitial(); }
    if (texte === null) return L.etatInitial();
    try { return L.nettoyer(JSON.parse(texte)); }
    catch {
      try { localStorage.setItem(`${CLE}:illisible`, texte); } catch { /* rien de plus à tenter */ }
      alerter('La sauvegarde de ce navigateur était illisible. Elle a été mise de côté et tu repars de zéro. Si tu as un export, importe-le depuis le menu.');
      return L.etatInitial();
    }
  }
  Site.sauver = () => {
    Site.etat.modifieLe = new Date().toISOString();
    try { localStorage.setItem(CLE, JSON.stringify(Site.etat)); }
    catch { alerter('Ce navigateur refuse d’enregistrer ta progression. Exporte-la depuis le menu avant de fermer la page.'); }
  };

  // Toute action qui peut rapporter passe ici : on modifie, on sauve, on affiche, on fête la différence.
  Site.agir = (modifier, { discret = false } = {}) => {
    const avant = L.bilan(Site.etat), resultat = modifier();
    Site.sauver();
    const gains = L.gains(avant, L.bilan(Site.etat));
    if (!discret) { rendreBandeau(); rendreNavigation(); if (ui.route.vue === 'monde') rendreMonde(); if (ui.route.vue === 'boutique') Site.rendreBoutique(); }
    feter(gains);
    return resultat === undefined ? gains : resultat;
  };

  function feter(g) {
    const scenes = [], trophee = c => `<div class="lieu boss debloque r f clair vaincu complet">${Dessins.boss(c)}</div>`;
    if (g.coffres) scenes.push({ dessin: Dessins.coffre(true), titre: 'Coffre de l’Élan', gain: `+${L.XP.coffre * g.coffres} XP`, texte: 'Flashcards et QCM à 50 % : la boucle est complète.' });
    if (g.coffresOr) scenes.push({ dessin: Dessins.coffre(true), titre: 'Coffre d’or', gain: `+${L.XP.coffreOr * g.coffresOr} XP`, texte: 'Tout est à 90 % ici. Cette notion est à toi.' });
    for (const c of g.boss) scenes.push({ monde: c, dessin: trophee(c), titre: `${MONDES[c].boss} est ${MONDES[c].vaincu}`, gain: `+${L.XP.bossVaincu} XP`,
      texte: L.MATIERES.every(x => L.boss(Site.etat, x).vaincu) ? 'Les deux boss sont tombés. Ta semaine est une réussite.' : 'Tu as affronté tout le cours de cette matière.' });
    for (const c of g.eveil) scenes.push({ monde: c, dessin: `<div class="lieu boss debloque r clair">${Dessins.boss(c)}</div>`, titre: `${MONDES[c].boss} s’éveille`, texte: 'Les 9 QCM moyens sont réussis : le combat est ouvert. 30 questions, 1 heure.' });
    if (g.niveau) scenes.push({ dessin: Dessins.ecu(g.niveau), titre: 'Niveau supérieur', texte: 'Chaque effort compte. Continue à ton rythme.' });
    if (g.xp) dire(`${g.xp > 0 ? '+' : '−'}${fmt(Math.abs(g.xp))} XP`, g.xp < 0);
    if (scenes.length) setTimeout(() => jouer(scenes), 450);
  }

  /* --- Bandeau et navigation --- */
  function rendreBandeau() {
    const e = Site.etat, xp = L.xpTotal(e), n = L.niveau(xp), barre = $('xp-barre');
    $('ecu-niveau').textContent = $('niveau').textContent = n.niveau;
    $('xp-texte').textContent = `${fmt(n.acquis)} / ${fmt(n.palier)} XP`;
    barre.setAttribute('aria-valuemax', n.palier);
    barre.setAttribute('aria-valuenow', n.acquis);
    barre.firstElementChild.style.width = `${n.acquis * 100 / n.palier}%`;
    const vaincus = L.MATIERES.filter(c => L.boss(e, c).vaincu);
    document.querySelectorAll('.trophee').forEach(t => t.classList.toggle('vaincu', vaincus.includes(t.dataset.monde)));
    $('trophees').setAttribute('aria-label', `Boss vaincus : ${vaincus.length} sur 2`);
    $('trophees-texte').textContent = `Boss ${vaincus.length} / 2`;
    const solde = L.pieces(e);
    $('bourse').replaceChildren(fmt(solde), h('span', { class: 'mot' }, solde > 1 ? ' pièces' : ' pièce'));
    $('bourse').setAttribute('aria-label', `${pl(solde, 'pièce')}, ouvrir la boutique`);
  }
  function rendreNavigation() {
    const onglet = (vue, nom, a) => h('button', { type: 'button', 'data-monde': vue, 'data-cle': `nav-${vue}`, 'aria-current': (ui.route.vue === 'boutique' ? 'boutique' : ui.monde) === vue ? 'page' : null, onclick: () => Site.aller(vue) },
      h('span', {}, h('b', {}, nom), a && h('span', {}, pc(a.pourcent))), a && Page.jauge(a));
    garderFocus($('mondes'), () => $('mondes').replaceChildren(...L.MATIERES.map(c => onglet(c, MONDES[c].court, L.avancement(Site.etat, c))), onglet('boutique', 'Boutique', null)));
  }

  /* --- Chemins : #/economie/ch1-1-menages/qcm-moyen. Le bouton Retour du téléphone les suit. --- */
  function lire() {
    const [m, lieu, quoi, page] = decodeURIComponent(location.hash.slice(2)).split('/');
    if (m === 'boutique') return { vue: 'boutique' };
    const monde = L.MATIERES.includes(m) ? m : ui.monde || 'economie', cours = L.contenu[monde];
    const connu = lieu === 'boss' || lieu === 'archives' || cours.notions.some(n => n.id === lieu), ici = { vue: 'monde', monde, lieu: connu ? lieu : null };
    if (!connu || !quoi) return ici;
    if (lieu === 'archives') return cours.bonus.some(b => b.id === quoi) ? { vue: 'lecon', monde, lieu, bonus: quoi } : ici;
    if (quoi === 'lecon' && lieu !== 'boss') return L.ouverte(Site.etat, monde, lieu) ? { vue: 'lecon', monde, lieu, page: page?.match(/^p(\d+)$/)?.[1] } : ici;
    const cle = `${monde}/${lieu}/${quoi}`;
    return L.accessible(Site.etat, cle) ? { vue: 'exercice', monde, lieu, cle } : ici;
  }
  // « retour » : revenir en arrière si on vient de là, pour ne pas empiler les pages dans l'historique.
  Site.aller = (chemin, { remplacer = false, retour = false } = {}) => {
    const cible = `#/${chemin}`, ici = location.hash || `#/${ui.monde}`;
    if (retour && history.state?.depuis === cible) return history.back();
    const surPlace = remplacer || retour || cible === ici || (ui.grandEcran.matches && ui.route.vue === 'monde' && lire().vue === 'monde' && chemin.split('/').length === 2);
    history[surPlace ? 'replaceState' : 'pushState']({ depuis: surPlace ? history.state?.depuis : ici }, '', cible);
    Site.rendre();
  };
  addEventListener('popstate', () => Site.rendre());

  function rendreMonde() { Site.rendreTete(); Site.rendreCarte(); Site.rendrePanneau(); }
  Site.rendre = () => {
    const avant = ui.route, r = ui.route = lire(), change = !avant || avant.vue !== r.vue || avant.cle !== r.cle || avant.bonus !== r.bonus || (r.vue !== 'monde' && avant.lieu !== r.lieu) || (avant.monde !== r.monde);
    if (change) { ui.position = null; ui.choixDe = null; ui.retournee = null; ui.entrainement = null; ui.tour = null; }
    if (r.monde) ui.monde = r.monde;
    if (r.vue === 'monde') ui.lieu = r.lieu; else Site.fermerPanneau();
    document.body.dataset.monde = r.vue === 'boutique' ? 'boutique' : ui.monde;
    document.body.classList.toggle('etude', r.vue === 'lecon' || r.vue === 'exercice');
    $('vue-monde').hidden = r.vue !== 'monde';
    $('vue-etude').hidden = r.vue !== 'lecon' && r.vue !== 'exercice';
    $('vue-boutique').hidden = r.vue !== 'boutique';
    rendreBandeau();
    rendreNavigation();
    if (r.vue === 'monde') rendreMonde();
    else if (r.vue === 'boutique') Site.rendreBoutique();
    else if (r.vue === 'lecon') Site.vueLecon(r);
    else Site.vueExercice(r.cle);
    const titre = r.vue === 'boutique' ? 'Boutique' : r.vue === 'monde' ? MONDES[ui.monde].court : $('titre-etude')?.textContent;
    document.title = `${titre} | Ma semaine de révision`;
    if (change && avant) {
      if (!r.page) scrollTo({ top: r.vue === 'monde' && avant.vue !== 'monde' ? ui.defilement || 0 : 0 });
      if (r.vue !== 'monde') $(r.vue === 'boutique' ? 'titre-boutique' : 'titre-etude')?.focus({ preventScroll: true });
      else if (avant.vue !== 'monde' && !document.querySelector('dialog:modal')) $('titre-monde').focus({ preventScroll: true });
    }
  };
  addEventListener('scroll', () => { if (ui.route?.vue === 'monde') ui.defilement = scrollY; }, { passive: true });
  ui.grandEcran = matchMedia('(min-width: 900px)');
  ui.grandEcran.addEventListener('change', () => { Site.fermerPanneau(); if (ui.route.vue === 'monde') { ui.lieu = ui.route.lieu; rendreMonde(); } });

  /* --- L'heure des boss : elle tourne même page fermée --- */
  function surveiller() {
    const finies = Object.keys(Site.etat.enCours).filter(cle => L.reste(Site.etat, cle) === 0);
    if (finies.length) {
      const copies = Object.fromEntries(finies.map(cle => [cle, L.session(Site.etat, cle)]));
      const gains = Site.agir(() => { L.rendreEcoulees(Site.etat); });
      const cle = finies[0], [essai] = L.essais(Site.etat, cle).slice(-1);
      ui.bilan = { cle, essai, session: copies[cle], xp: gains.xp, horsDelai: true };
      if (ui.route?.cle === cle) { if ($('boite').open) $('boite').close(); Site.rendre(); }
      else demander({ titre: 'L’heure est écoulée', texte: `Ta copie (${Site.nomExercice(cle)}) a été rendue : ${fmt(essai.points)} sur ${essai.total}.`, action: 'Voir ma copie', annuler: 'Plus tard' })
        .then(ok => { if (ok) Site.aller(cle); });
    }
    Site.battre();
  }
  setInterval(surveiller, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) surveiller(); });

  /* --- Thème --- */
  function appliquerTheme(clair) {
    document.documentElement.dataset.theme = clair ? 'clair' : 'sombre';
    $('theme').setAttribute('aria-label', clair ? 'Passer en mode sombre' : 'Passer en mode clair');
    $('theme').title = clair ? 'Mode sombre' : 'Mode clair';
    document.querySelector('meta[name="theme-color"]').content = clair ? '#FFFFFF' : '#1F1824';
  }
  appliquerTheme(document.documentElement.dataset.theme === 'clair');
  $('theme').addEventListener('click', () => {
    const clair = document.documentElement.dataset.theme !== 'clair';
    appliquerTheme(clair);
    try { localStorage.setItem(CLE_THEME, clair ? 'clair' : 'sombre'); } catch { /* le choix ne tiendra que jusqu'à la fermeture */ }
  });

  /* --- Exporter, importer, réinitialiser --- */
  function exporter() {
    const d = new Date(), date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-');
    const url = URL.createObjectURL(new Blob([JSON.stringify(Site.etat, null, 2)], { type: 'application/json' }));
    const lien = h('a', { href: url, download: `revision-${date}.json` });
    document.body.append(lien); lien.click(); lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    dire('Progression exportée', true);
  }
  async function importer(fichier) {
    let nouvel;
    try { nouvel = L.nettoyer(JSON.parse(await fichier.text())); }
    catch (e) {
      const raison = e instanceof RangeError ? e.message : 'Ce fichier n’est pas un export lisible.';
      return void demander({ titre: 'Import impossible', texte: `${raison} Choisis un fichier « revision-….json » créé avec Exporter. Ta progression n’a pas changé.`, action: 'Compris', annuler: null });
    }
    const resume = e => [L.niveau(L.xpTotal(e)).niveau, fmt(L.xpTotal(e)), ...L.MATIERES.map(m => pc(L.avancement(e, m).pourcent)), new Date(e.modifieLe).toLocaleDateString('fr-FR')];
    const ici = resume(Site.etat), la = resume(nouvel);
    const table = h('table', { class: 'compare' }, h('tr', {}, h('th', {}), h('th', { scope: 'col' }, 'Ici'), h('th', { scope: 'col' }, 'Fichier')),
      ['Niveau', 'XP', 'Économie', 'Justice', 'Modifié le'].map((t, i) => h('tr', {}, h('th', { scope: 'row' }, t), h('td', {}, String(ici[i])), h('td', {}, String(la[i])))));
    if (await demander({ titre: 'Remplacer ta progression ?', texte: 'La progression de ce navigateur sera remplacée par celle du fichier.', action: 'Remplacer', extra: table })) {
      remplacer(nouvel);
      dire('Progression importée', true);
    }
  }
  function remplacer(nouvel) {
    Site.etat = nouvel;
    ui.bilan = null; ui.retour = null;
    Site.sauver();
    Site.aller(ui.route.vue === 'boutique' ? 'boutique' : ui.monde, { remplacer: true });
  }
  async function reinitialiser() {
    const avant = h('p', { style: 'margin-top:12px' }, bouton('Exporter d’abord ma progression', exporter, { classe: 'lien' }));
    if (await demander({ titre: 'Tout effacer ?', texte: 'Leçons lues, scores, XP et récompenses seront supprimés de ce navigateur. C’est définitif.', action: 'Tout effacer', extra: avant })) {
      remplacer(L.etatInitial());
      dire('Tout est effacé', true);
    }
  }

  /* --- Branchements --- */
  $('bourse').addEventListener('click', () => Site.aller('boutique'));
  const menu = $('menu'), depuisMenu = action => () => { menu.open = false; action(); };
  $('exporter').addEventListener('click', depuisMenu(exporter));
  $('importer').addEventListener('click', depuisMenu(() => $('fichier').click()));
  $('reinitialiser').addEventListener('click', depuisMenu(reinitialiser));
  $('fichier').addEventListener('change', e => { const [f] = e.target.files; e.target.value = ''; if (f) importer(f); });
  document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('keydown', e => { if (e.key === 'Escape') { menu.open = false; menu.firstElementChild.focus(); } });
  $('boite').addEventListener('click', e => {
    if (e.target !== e.currentTarget) return;
    const r = e.target.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) e.target.close();
  });
  // Un autre onglet a enregistré : on reprend son état.
  addEventListener('storage', e => { if (e.key === CLE || e.key === null) { Site.etat = charger(); ui.position = null; ui.choixDe = null; Site.rendre(); } });

  Site.etat = charger();
  Site.rendre();
  surveiller();
})();
