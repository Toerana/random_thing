/* Dessins des lieux. Classes : m1 façade, m2 ombre, m3 toit, vitre = fenêtres (flashcards),
   toile = drapeau (QCM moyen réussi), brume = brouillard (dissipé par la leçon).
   Toutes les couleurs viennent de css/theme.css. */
const Dessins = (() => {
  const fanion = (x, y, h = 20) => `<path class="mat" d="M${x} ${y}v-${h}"/><path class="toile" d="M${x} ${y - h}l19 6-19 7z"/>`;
  const banniere = (x, y, h = 24) => `<path class="mat" d="M${x} ${y}v-${h}"/><path class="toile" d="M${x} ${y - h}h18l-5 7 5 7h-18z"/>`;

  const lieux = {
    economie: {
      // Marché
      'ch1-3-offre-et-demande': `<path class="m1" d="M36 60h68v40H36z"/><path class="m2" d="M92 60h12v40H92z"/><path class="vitre" d="M44 68h44v17H44z"/><path class="m3" d="M40 85h52v5H40z"/>
       <path class="m3" d="M34 42h72l8 18c0 6-10 6-10 0 0 6-11 6-11 0 0 6-11 6-11 0 0 6-12 6-12 0 0 6-12 6-12 0 0 6-11 6-11 0 0 6-11 6-11 0 0 6-10 6-10 0z"/>
       <path class="m2" d="M50 42h10l-2 18c0 5-11 5-11 0zM80 42h10l3 18c0 5-11 5-11 0z"/>${fanion(70, 42)}`,
      // Phare
      'ch2-2-analyses-theoriques': `<path class="m1" d="M90 82h22v18H90z"/><path class="m3" d="M86 83 101 69l15 14z"/><path class="vitre" d="M97 88h8v7h-8z"/>
       <path class="m1" d="M54 100 61 46h18l7 54z"/><path class="m2" d="M73 46h6l7 54H77z"/><path class="m3" d="M58.4 66h23.2l1.8 14H56.6z"/>
       <path class="m2" d="M55 41h30v6H55z"/><path class="vitre" d="M61 27h18v14H61zM66 88h8v12h-8z"/><path class="m3" d="M56 28 70 13l14 15z"/>${fanion(70, 14)}`,
      // Moulin
      'revision-2-confusions': `<path class="m1" d="M48 100 56 50h28l8 50z"/><path class="m2" d="M76 50h8l8 50H80z"/><path class="m3" d="M54 51c0-22 32-22 32 0z"/>
       <circle class="vitre" cx="68" cy="70" r="5"/><path class="vitre" d="M62 100V89a6 6 0 0 1 12 0v11z"/>
       <g transform="translate(70 44) rotate(24)"><path class="m3" d="M-2-3v-35h11v30zM3-2h35v11H8zM2 3v35H-9V8zM-3 2h-35V-9h30z"/><circle class="m2" r="4"/></g>${fanion(112, 102, 40)}`,
      // Banque
      'ch1-4-etat': `<path class="m2" d="M26 92h88v8H26z"/><path class="m1" d="M32 56h76v36H32z"/><path class="vitre" d="M46 62h9v30h-9zM66 62h9v30h-9zM86 62h9v30h-9z"/>
       <path class="m3" d="M35 56h8v36h-8zM57 56h7v36h-7zM77 56h7v36h-7zM98 56h8v36h-8zM24 56l46-26 46 26z"/><circle class="vitre" cx="70" cy="46" r="6"/>${fanion(70, 31)}`,
      // Comptoirs
      'ch1-1-menages': `<path class="m1" d="M28 100V67l14-15 14 15v33zM86 100V63l14-14 14 14v37z"/><path class="m2" d="M55 100V50l16-19 16 19v50z"/>
       <path class="m3" d="M24 67 42 47l18 20-4 4-14-15-14 15zM52 50l19-22 19 22-4 4-15-17-15 17zM82 63l18-19 18 19-4 4-14-14-14 14z"/>
       <path class="vitre" d="M37 70h10v9H37zM37 86h10v14H37zM62 55h7v9h-7zM74 55h7v9h-7zM62 70h7v9h-7zM74 70h7v9h-7zM66 86h11v14H66zM95 67h10v9H95zM95 83h10v9H95z"/>${fanion(71, 30)}`,
      // Fabrique
      'ch1-2-entreprises': `<path class="m2" d="M88 100 91 32h13l4 68z"/><path class="m3" d="M88 32h19v7H88z"/><path class="m1" d="M28 100V64h64v36z"/>
       <path class="m3" d="M28 65V45l21 20V45l21 20V45l22 20z"/><path class="vitre" d="M35 72h13v10H35zM54 72h13v10H54zM73 72h13v10H73zM53 87h15v13H53z"/>${fanion(97, 32)}`,
      // Observatoire
      'ch2-1-definitions-et-mesures': `<path class="m1" d="M36 100V66h68v34z"/><path class="m2" d="M92 66h12v34H92z"/><path class="m1" d="M42 60a28 28 0 0 1 56 0z"/><path class="m2" d="M76 32.6A28 28 0 0 1 98 60H86c0-11-4-21-10-27.4z"/>
       <path class="m3" d="M31 59h78v8H31zM58 51l32-32 9 9-32 32z"/><path class="vitre" d="M90 19l5-5 9 9-5 5z"/><path class="vitre" d="M44 75h11v12H44zM62 100V82a8 8 0 0 1 16 0v18zM83 75h6v12h-6z"/>${fanion(46, 45, 18)}`,
      // Chantier
      'ch2-3-politiques-emploi': `<path class="m1" d="M26 100V62h48v38z"/><path class="m2" d="M62 62h12v38H62z"/><path class="m3" d="M22 57h56v6H22zM22 78h56v5H22z"/><path class="vitre" d="M32 66h10v10H32zM49 66h9v10h-9zM32 86h10v14H32zM49 86h9v9h-9z"/>
       <path class="m2" d="M92 100V26h9v74z"/><path class="m3" d="M44 20h74v7H44zM85 94h23v6H85zM91 20l5.5-13 5.5 13z"/><path class="trait" d="M54 27v16"/><path class="m3" d="M46 43h16v7H46z"/>${fanion(112, 20, 16)}`,
      // Galerie des portraits
      'revision-1-auteurs': `<path class="m2" d="M22 93h96v7H22z"/><path class="m1" d="M28 53h84v40H28z"/><path class="m3" d="M22 46h96v8H22zM32 46c0-18 76-18 76 0z"/><path class="vitre" d="M35 60h19v26H35zM60.5 60h19v26h-19zM86 60h19v26H86z"/>
       <path class="m2" d="M44.5 64a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM37 86c0-12 15-12 15 0zM70 64a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM62.5 86c0-12 15-12 15 0zM95.5 64a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM88 86c0-12 15-12 15 0z"/>${fanion(70, 33)}`,
    },
    justice: {
      // Beffroi
      'fiche-2-dates': `<path class="m1" d="M28 78h28v22H28z"/><path class="m3" d="M25 72h31v7H25z"/><path class="vitre" d="M37 84h8v9h-8z"/>
       <path class="m1" d="M54 100V44h32v56z"/><path class="m2" d="M77 44h9v56h-9z"/><path class="m3" d="M50 38h40v7H50zM55 38 70 9l15 29z"/>
       <circle class="vitre" cx="69" cy="59" r="8.5"/><path class="trait" d="M69 53v6l4 3"/><path class="vitre" d="M61 75h5v14h-5zM71 75h5v14h-5z"/>${banniere(70, 10)}`,
      // Tribunal
      'p1-ch1-service-public': `<path class="m2" d="M22 94h96v6H22zM29 88h82v6H29z"/><path class="m1" d="M36 60h68v28H36zM52 45h36v10H52z"/>
       <path class="vitre" d="M46 64h6v24h-6zM60 64h6v24h-6zM74 64h6v24h-6zM88 64h6v24h-6z"/><path class="m3" d="M38 60h6v28h-6zM53 60h6v28h-6zM67 60h6v28h-6zM81 60h6v28h-6zM96 60h6v28h-6zM32 54h76v7H32zM50 46c0-29 40-29 40 0z"/>${banniere(70, 25)}`,
      // Pont-levis
      'p1-ch2-ordres-juridictionnels': `<path class="m2" d="M52 56h36v44H52z"/><path class="m3" d="M52 50h36v7H52z"/><path class="m1" d="M30 100V46h24v54zM86 100V46h24v54z"/>
       <path class="m3" d="M27 47V34h7v5h5v-5h6v5h5v-5h7v13zM83 47V34h7v5h5v-5h6v5h5v-5h7v13z"/><path class="vitre" d="M59 100V77a11 11 0 0 1 22 0v23zM39 58h6v13h-6zM95 58h6v13h-6z"/>
       <path class="trait" d="M65 69v31M70 66v34M75 69v31M59 80h22M59 90h22"/>${banniere(98, 34)}`,
      // Bibliothèque
      'fiche-3-decisions': `<path class="m1" d="M28 100V58h84v42z"/><path class="m3" d="M26 60v-9h12v-8h13v-8h12v-8h14v8h12v8h13v8h12v9z"/><circle class="vitre" cx="70" cy="47" r="7"/>
       <path class="m2" d="M55 62h4v38h-4zM81 62h4v38h-4z"/><path class="vitre" d="M35 94V76a8 8 0 0 1 16 0v18zM62 94V76a8 8 0 0 1 16 0v18zM89 94V76a8 8 0 0 1 16 0v18z"/>${banniere(70, 27)}`,
      // Donjon
      'p2-ch1-juridiction-judiciaire': `<path class="m1" d="M42 100V42h56v58z"/><path class="m2" d="M83 42h15v58H83z"/><path class="m3" d="M38 43V27h10v7h8v-7h10v7h8v-7h10v7h8v-7h10v16z"/>
       <path class="vitre" d="M51 53h6v14h-6zM67 53h6v14h-6zM51 77h6v14h-6zM65 100V86a6 6 0 0 1 12 0v14z"/>${banniere(79, 27)}`,
      // Rempart
      'p2-ch2-juridiction-administrative': `<path class="m1" d="M22 100V70h64v30z"/><path class="m3" d="M22 71v-9h9v4h7v-4h8v4h7v-4h8v4h7v-4h8v4h10v5z"/><path class="m1" d="M83 100V48h28v52z"/><path class="m2" d="M102 48h9v52h-9z"/>
       <path class="m3" d="M79 42h36v7H79zM82 42l15-28 15 28z"/><path class="vitre" d="M32 80h6v10h-6zM49 80h6v10h-6zM66 80h6v10h-6zM91 57h6v12h-6zM91 78h6v12h-6z"/>${banniere(97, 16)}`,
      // Temple
      'introduction': `<path class="m2" d="M22 94h96v6H22zM29 88h82v6H29z"/><path class="m1" d="M36 52h68v36H36z"/><path class="vitre" d="M45 56h9v32h-9zM65 56h10v32H65zM86 56h9v32h-9z"/>
       <path class="m3" d="M36 52h7v36h-7zM56 52h7v36h-7zM77 52h7v36h-7zM97 52h7v36h-7zM30 45h80v8H30zM30 45l40-25 40 25z"/><path class="m1" d="M69 27h2v4h9l3 7h-8l3-5h-7v7h4v2H65v-2h4v-7h-7l3 5h-8l3-7h9z"/>${banniere(70, 20)}`,
      // École
      'p1-ch3-gens-de-justice': `<path class="m1" d="M22 100V66h96v34z"/><path class="m2" d="M106 66h12v34h-12z"/><path class="m1" d="M50 66V45h40v21z"/><path class="m3" d="M17 60h106v7H17zM45 46l25-19 25 19z"/>
       <circle class="vitre" cx="70" cy="54" r="5.5"/><path class="vitre" d="M29 74h9v14h-9zM44 74h9v14h-9zM87 74h9v14h-9zM62 100V80l8-7 8 7v20z"/>${banniere(70, 28)}`,
      // Carrefour
      'fiche-1-qui-juge-quoi': `<path class="m1" d="M56 100V41h28v59z"/><path class="m2" d="M76 41h8v59h-8z"/><path class="m3" d="M51 35h38v7H51zM56 35l14-17 14 17z"/><path class="m3" d="M84 48h26l9 7-9 7H84zM56 66H30l-9 7 9 7h26z"/>
       <path class="vitre" d="M65 48h9v11h-9zM65 66h9v10h-9zM64 100V87a6 6 0 0 1 12 0v13z"/>${banniere(70, 19)}`,
    },
  };

  const sols = {
    economie: '<path class="s2" d="M10 101c3 16 28 26 60 26s57-10 60-26z"/><ellipse class="s1" cx="70" cy="101" rx="60" ry="14"/>',
    justice: '<path class="s2" d="M10 101l22 14h76l22-14v10l-22 15H32l-22-15z"/><path class="s1" d="M10 101l22-13h76l22 13-22 14H32z"/>',
  };
  const brume = '<ellipse class="brume" cx="44" cy="92" rx="38" ry="14"/><ellipse class="brume b" cx="96" cy="84" rx="36" ry="13"/><ellipse class="brume b" cx="58" cy="70" rx="32" ry="11"/><ellipse class="brume" cx="84" cy="100" rx="44" ry="13"/>';
  const cadre = (monde, dedans) => `<svg viewBox="0 -14 140 146" aria-hidden="true"><ellipse class="halo" cx="70" cy="74" rx="96" ry="78" fill="url(#halo-${monde})"/>${sols[monde]}${dedans}</svg>`;

  const portes = {
    economie: `<path class="m2" d="M50 102V62a20 20 0 0 1 40 0v40z"/><path class="nuit" d="M50 102V62a20 20 0 0 1 40 0v40z"/><path class="lumiere" d="M50 102V62a20 20 0 0 1 40 0v40z"/>
      <path class="m1" fill-rule="evenodd" d="M32 102V60a38 38 0 0 1 76 0v42zM50 102h40V62a20 20 0 0 0-40 0z"/><path class="m3" d="M28 96h22v7H28zM90 96h22v7H90z"/><circle class="m3" cx="70" cy="28" r="13"/><circle class="m2" cx="70" cy="28" r="8"/>`,
    justice: `<path class="nuit" d="M50 102V62l9-9h22l9 9v40z"/><path class="lumiere" d="M50 102V62l9-9h22l9 9v40z"/>
      <path class="m1" fill-rule="evenodd" d="M28 102V36h84v66zM50 102h40V62l-9-9H59l-9 9z"/><path class="m2" d="M28 36h12v66H28zM100 36h12v66h-12z"/><path class="m3" d="M24 37V20h11v7h9v-7h11v7h8v-7h14v7h8v-7h11v7h9v-7h11v17z"/>`,
  };

  const pile = (x, nb) => Array.from({ length: nb }, (_, i) => `<rect class="${i % 2 ? 'm2' : 'm3'} or" x="${x + (i % 3) * 2}" y="${164 - i * 9}" width="34" height="8" rx="4"/>`).join('');
  const boss = {
    // Le Grand Argentier : un colosse à tête de pièce, sa couronne et ses piles d'or
    economie: `<path class="s2" d="M14 172c4 20 42 32 96 32s92-12 96-32z"/><ellipse class="s1" cx="110" cy="172" rx="96" ry="20"/>
      <path class="m1" d="M54 176c0-48 20-70 56-70s56 22 56 70z"/><path class="m2" d="M118 106c30 2 48 24 48 70h-26c0-34-6-54-22-70z"/><path class="m3" d="M72 122c12-14 64-14 76 0l-9 15c-14-9-44-9-58 0z"/>
      <path class="pli" d="M92 142v32M128 142v32"/><circle class="m3" cx="110" cy="150" r="11"/><circle class="oeil" cx="110" cy="150" r="5"/>
      <circle class="m3" cx="110" cy="76" r="42"/><circle class="m1" cx="110" cy="76" r="33"/><path class="oeil" d="M87 66l19 7-3 7-17-5zM133 66l-19 7 3 7 17-5z"/>
      <path class="m3" d="M110 87c-7-7-21-5-26 5 9 3 19 2 26-2 7 4 17 5 26 2-5-10-19-12-26-5z"/><path class="m2" d="M101 97h18v4h-18z"/>
      <path class="m3" d="M76 46 69 12l20 15 21-23 21 23 20-15-7 34c-20-11-48-11-68 0z"/><path class="oeil" d="M110 26l6 8-6 8-6-8zM86 33l4 6-4 6-4-6zM134 33l4 6-4 6-4-6z"/>${pile(16, 5)}${pile(166, 3)}`,
    // La Juge de Pierre : une statue aux yeux bandés, balance en main
    justice: `<path class="s2" d="M14 172l34 21h124l34-21v13l-34 21H48l-34-21z"/><path class="s1" d="M14 172l34-19h124l34 19-34 21H48z"/>
      <path class="m1" d="M66 178 78 118l16-12h32l16 12 12 60z"/><path class="m2" d="M118 106h8l16 12 12 60h-26z"/><path class="pli" d="M96 128l-5 48M110 126v50M124 128l5 48"/>
      <path class="m3" d="M80 92V46l14-18h32l14 18v46h-10V54H90v38z"/><path class="m1" d="M89 50h42v34l-12 16h-18L89 84z"/><path class="m2" d="M120 50h11v34l-12 16h-5zM102 86h16v3h-16z"/>
      <path class="oeil" d="M84 58h52v12H84z"/><path class="oeil" d="M136 60l17 8-4 9-13-9z"/><path class="m3" d="M92 28l18-22 18 22z"/>
      <path class="m3" d="M28 108h164v6H28z"/><circle class="m3" cx="110" cy="111" r="9"/><circle class="oeil" cx="110" cy="111" r="4"/>
      <path class="corde" d="M36 113 20 148M36 113l16 35M184 113l-16 35M184 113l16 35"/><path class="m3" d="M14 147h44l-9 12H23zM162 147h44l-9 12h-26z"/>`,
  };
  const brumeBoss = '<ellipse class="brume" cx="62" cy="160" rx="62" ry="18"/><ellipse class="brume b" cx="156" cy="146" rx="60" ry="18"/><ellipse class="brume b" cx="92" cy="122" rx="54" ry="15"/><ellipse class="brume" cx="136" cy="174" rx="70" ry="17"/>';

  return {
    notion: (monde, id) => cadre(monde, (lieux[monde][id] || Object.values(lieux[monde])[0]) + brume),
    porte: monde => cadre(monde, portes[monde]),
    boss: monde => `<svg viewBox="0 -4 220 212" aria-hidden="true"><ellipse class="halo" cx="110" cy="100" rx="140" ry="112" fill="url(#halo-${monde})"/>${boss[monde]}${brumeBoss}</svg>`,
    ecu: niveau => `<svg class="grand-ecu" viewBox="0 0 120 134" aria-hidden="true"><path d="M6 6h108v62c0 34-24 50-54 62C30 118 6 102 6 68z" fill="var(--xp)"/><path d="M14 14h92v54c0 29-20 42-46 53-26-11-46-24-46-53z" fill="none" stroke="var(--sur)" stroke-width="2.5"/><text x="60" y="80" text-anchor="middle" font-size="54" font-weight="700" font-family="Atkinson Hyperlegible Next, Segoe UI, sans-serif" fill="var(--sur)">${Number(niveau)}</text></svg>`,
    coffre: anime => `<svg class="coffre" viewBox="0 0 160 140" aria-hidden="true">${anime ? '<circle class="jet" cx="60" cy="46" r="8" fill="var(--xp)"/><circle class="jet" cx="84" cy="24" r="10" fill="#F8F7FA"/><circle class="jet" cx="108" cy="40" r="7" fill="var(--xp)"/><circle class="jet" cx="96" cy="60" r="8" fill="#F8F7FA"/><circle class="jet" cx="126" cy="60" r="6" fill="var(--xp)"/>' : ''}
      <path d="M40 80h84v46H40z" fill="var(--bois)"/><path d="M40 80h84v12H40z" fill="var(--sur)"/><path d="M40 80h10v46H40zM114 80h10v46h-10z" fill="var(--xp)"/>
      <g class="${anime ? 'couvercle' : ''}"><path d="M36 80c0-34 20-40 46-40s46 6 46 40z" fill="var(--bois-clair)"/><path d="M36 80c0-24 8-34 20-38-6 10-8 22-8 38zM128 80c0-24-8-34-20-38 6 10 8 22 8 38z" fill="var(--xp)"/><path d="M36 73h92v8H36z" fill="var(--xp)"/></g>
      <path d="M73 78h18v18l-9 7-9-7z" fill="#F8F7FA"/><circle cx="82" cy="88" r="3.5" fill="var(--sur)"/></svg>`,
    etoile: gagnee => `<svg class="etoile${gagnee ? ' gagnee' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6.1 6.7.9-4.9 4.7 1.2 6.7-5.9-3.2-5.9 3.2 1.2-6.7L2.4 9.5l6.7-.9z"/></svg>`,
    coche: '<svg class="coche" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg>',
  };
})();
