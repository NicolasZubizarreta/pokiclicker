import donnees from '../../data/reglages.json';
import objets from '../../data/objets.json';
import type { DonneesRegion, NouveauxChampsRegion, PreferencesCombat } from './sauvegarde-types';
import type { Rarete } from './monde';

export type Bonus = { cle: string; x: number; arrondi?: boolean };

export type Ton = 'hit' | 'coin' | 'catch' | 'up' | 'pc' | 'alerte';
export type ReglagesSons = {
  actifParDefaut: boolean;
  volumeDb: number;
  /** Curseur « Effets » d'une partie neuve, de 0 à 100. */
  volumeParDefaut: number;
  /** Deux tons identiques plus proches que cela n'en font qu'un (anti-bourdonnement). */
  antiRebondMs: number;
  oscillateur: 'sine' | 'square' | 'sawtooth' | 'triangle';
  enveloppe: { attaque: number; declin: number; maintien: number; relachement: number };
  tempo: number;
  tons: Record<Ton, { notes: string[]; duree: string }>;
};

export type ReglagesPension = {
  emplacementsMax: number; prixParEmplacement: number; pasEclosion: number;
  bonheurNaissance: number; metamorph: number; especesTirees: number;
  chances: { metamorph: number; memeEspece: number; typePartage: number };
  chanceShiny: number;
  /** Multiplicateurs de la chance shiny d'un œuf (le premier objet actif de la liste compte). */
  bonusShiny: { cle: string; x: number }[];
  /** Points de chance shiny ajoutés par parent shiny (0,025 = +2,5 points ; deux parents shiny = le double), avant le Charme Chroma. */
  bonusParentShiny: number;
  /** Métamorph + Métamorph : chaque espèce listée pèse `poids` fois une espèce normale dans le tirage. */
  legendaires: { numeros: number[]; poids: number };
  /** Bonus de dégâts propres d'un Pokémon né d'un œuf (0,05 = +5 %). */
  marqueEclosion: number;
  messages: { pleine: string; envoyePc: string; eclosion: string };
};

export type ReglagesIntro = {
  flashMs: number; cadenasMs: number; chenEntreeMs: number;
  dialogueDelaiMs: number; caractereMs: number; poseDelaiMs: number; poseFonduMs: number;
  choixDelaiMs: number; voileMs: number; sceneDelaiMs: number; voileRetraitDelaiMs: number;
  laboDelaiMs: number; interfaceFonduMs: number; starterFonduMs: number;
  starterSurvol: number; starterChoisi: number;
};

export type ReglagesCapture = {
  balles: { cle: string; nom: string; image: string; multiplicateur: number }[];
  multiplicateurCertain: number; bonus: Bonus[];
  /** Pénalité de niveau : 1 + niveau / diviseurNiveau. */
  diviseurNiveau: number;
  /** Pitié : après n échecs sur le même ennemi, la chance est multipliée par 1 + pitié × n. Catégories par taux de capture décroissant. */
  pitie: { tauxMin: number; balles: Partial<Record<string, number>> }[];
  animationMs: number; reapparitionMs: number; raisonImpossible: string;
};

export type ReglagesRecompenses = {
  niveauMax: number;
  or: {
    coefNiveau: number; exposant: number; boss: number;
    /** Multiplicateur de tous les gains d'argent (ennemi, boss, capture, chromatique), ticket AB. */
    multiplicateur: number;
    /** Règle V1 de la capture : elle rapporte le double d'une victoire, avant le multiplicateur global. */
    capture: number;
    rarete: Partial<Record<Rarete, number>>;
    bonusAvantArrondi: Bonus[]; bonus: Bonus[]; shiny: number;
  };
  xp: { coefPv: number; boss: number; minimum: number; bonus: Bonus[] };
  shiny: { objet: string; quantite: number };
  maxXp: {
    coef: number; exposant: number;
    faible: { sous: number; x: number }; fort: { dessus: number; x: number };
  };
  bonheur: { gain: number; gainBaie: number; max: number; ecartMax: number };
};

export type ReglagesDelais = {
  ennemiSuivantMs: number;
  remplacements: { cle: string; ms: number }[];
  reducteurs: ({ cle: string; diviseur: number } | { cle: string; x: number })[];
};

export const reglages: {
  ronflex: { souffle: {
    dureeCumuleeS: number; largeurCible: number; centreCible: number; amplitudeCible: number;
    facteurNiveau: number; facteurCible: number; plafondPas: number;
  } };
  pension: ReglagesPension;
  equipe: { taille: number; surnomMax: number };
  badges: { ouvertureMs: number; claqueDelaiMs: number; claqueMs: number };
  intro: ReglagesIntro;
  pc: { zone: string; raison: string };
  shop: { zone: string; raison: string };
  sac: { zone: string; raison: string };
  centre: { lieu: string; objets: string[] };
  boutique: { inflationParBadge: number; palierRemise: number; remise: number; quantiteMax: number; reportes: string[] };
  objetsActifs: {
    dureeMs: number;
    rechargeFauchageMs: number;
    temporises: Record<'xAttack' | 'xSpecial' | 'repel' | 'superRepel', {
      chrono: keyof DonneesRegion['chronos'];
      cle: string;
      message: string;
      pastille: string;
    }>;
    repousses: { cle: string; exclues: string[] }[];
    raretes: Record<Rarete | 'conseil-4' | 'maitre', string>;
  };
  interface: {
    sauvegardeAutoMs: number; annonceMs: number; annonceDeblocageMs: number; notificationsMax: number;
    // Calendrier V1 : legacy/js/game/save.js L759-797.
    vol: { poseMs: number; delaiOuvertureMs: number; volMs: number; fermetureMs: number; imageMs: number; images: number; pisteMs: number; traitsMs: number; fonduReduitMs: number; changerReduitMs: number; tailleDresseurRatio: number };
  };
  carte: { zoomMax: number; deblocageMs: number; seuilGlissementPx: number; diviseurMolette: number; rayonCiblePx: number };
  depart: { argent: number; etape: number; region: NouveauxChampsRegion; preferences: PreferencesCombat };
  combat: {
    autoClicIntervalleMs: number;
    minuteurBossMs: number;
    mannequinMs: number;
    clicBase: number; clicPartDps: number; pvParNiveau: number; pvBoss: number;
    chanceShiny: number; clicsMaxParSeconde: number; fenetreClicsMs: number; etapeBoss: number;
    shiny: { cle: string; x: number }[];
    /** Paliers de la chaîne de capture : à `longueur` rencontres de la même espèce, la chance chromatique de cette espèce est multipliée par `x`. */
    chaines: { longueur: number; x: number }[];
  };
  bonus: { dps: Bonus[]; clic: Bonus[] };
  recompenses: ReglagesRecompenses;
  capture: ReglagesCapture;
  evolution: { animationMs: number; alternanceMs: number;
    messages: { surLePoint: string; enCours: string; felicitations: string } };
  animations: { flottementMs: number; secousseMs: number; banniereMs: number };
  sons: ReglagesSons;
  delais: ReglagesDelais;
  boucle: { pasMs: number; rattrapageMaxMs: number; notificationMinMs: number };
  stats: {
    puissanceDiviseur: number;
    pv: { coefPv: number; coefDefense: number; coefDefenseSpe: number; constante: number };
  };
  degats: {
    calciumMax: number;
    diviseurNiveau: number;
    shiny: number;
    bonheurParPoint: number;
    pierreEternelle: number;
    calciumParBoost: number;
  };
} = Object.assign(donnees, {
  sons: Object.assign(donnees.sons, {
    // Le JSON élargit cette union littérale en string.
    oscillateur: donnees.sons.oscillateur as ReglagesSons['oscillateur'],
  }),
  objetsActifs: Object.assign(donnees.objetsActifs, {
    temporises: Object.assign(donnees.objetsActifs.temporises, {
      xAttack: Object.assign(donnees.objetsActifs.temporises.xAttack, {
        // Le JSON élargit le nom du chrono en string.
        chrono: donnees.objetsActifs.temporises.xAttack.chrono as keyof DonneesRegion['chronos'],
      }),
      xSpecial: Object.assign(donnees.objetsActifs.temporises.xSpecial, {
        // Le JSON élargit le nom du chrono en string.
        chrono: donnees.objetsActifs.temporises.xSpecial.chrono as keyof DonneesRegion['chronos'],
      }),
      repel: Object.assign(donnees.objetsActifs.temporises.repel, {
        // Le JSON élargit le nom du chrono en string.
        chrono: donnees.objetsActifs.temporises.repel.chrono as keyof DonneesRegion['chronos'],
      }),
      superRepel: Object.assign(donnees.objetsActifs.temporises.superRepel, {
        // Le JSON élargit le nom du chrono en string.
        chrono: donnees.objetsActifs.temporises.superRepel.chrono as keyof DonneesRegion['chronos'],
      }),
    }),
  }),
});


if (!Number.isSafeInteger(reglages.recompenses.bonheur.gainBaie) || reglages.recompenses.bonheur.gainBaie <= 0) {
  throw new Error('Gain de bonheur des baies invalide');
}

const sons = reglages.sons;
if (!sons || typeof sons.actifParDefaut !== 'boolean' || !Number.isFinite(sons.volumeDb)
  || !Number.isFinite(sons.volumeParDefaut) || sons.volumeParDefaut < 0 || sons.volumeParDefaut > 100
  || !Number.isFinite(sons.antiRebondMs) || sons.antiRebondMs < 0
  || !Number.isFinite(sons.tempo) || sons.tempo <= 0
  || !['sine', 'square', 'sawtooth', 'triangle'].includes(sons.oscillateur)
  || !sons.enveloppe
  || [sons.enveloppe.attaque, sons.enveloppe.declin, sons.enveloppe.relachement]
    .some(valeur => !Number.isFinite(valeur) || valeur <= 0)
  || !Number.isFinite(sons.enveloppe.maintien) || sons.enveloppe.maintien <= 0 || sons.enveloppe.maintien > 1
  || !sons.tons || ['hit', 'coin', 'catch', 'up', 'pc', 'alerte'].some(nom => {
    const ton = sons.tons[nom as Ton];
    return !ton || !Array.isArray(ton.notes) || !ton.notes.length
      || ton.notes.some(note => typeof note !== 'string' || !/^[A-G](?:#|b)?[0-8]$/.test(note))
      || typeof ton.duree !== 'string' || !/^[1-9]\d*n$/.test(ton.duree);
  })) {
  throw new Error('Réglages de sons invalides');
}
if (!reglages.animations || Object.values(reglages.animations).length !== 3
  || [reglages.animations.flottementMs, reglages.animations.secousseMs, reglages.animations.banniereMs]
    .some(valeur => !Number.isFinite(valeur) || valeur <= 0)) {
  throw new Error('Réglages d’animations invalides');
}

const pension = reglages.pension;
if ([pension.emplacementsMax, pension.prixParEmplacement, pension.pasEclosion,
  pension.metamorph, pension.especesTirees].some(valeur => !Number.isSafeInteger(valeur) || valeur <= 0)
  || !Number.isSafeInteger(pension.bonheurNaissance) || pension.bonheurNaissance < 0
  || !Number.isFinite(pension.marqueEclosion) || pension.marqueEclosion < 0
  || !Number.isFinite(pension.legendaires.poids) || pension.legendaires.poids <= 0 || pension.legendaires.poids > 1
  || new Set(pension.legendaires.numeros).size !== pension.legendaires.numeros.length
  || pension.legendaires.numeros.some(numero => !Number.isSafeInteger(numero) || numero < 1 || numero > pension.especesTirees)
  || pension.bonusShiny.some(bonus => !bonus.cle || !Number.isFinite(bonus.x) || bonus.x < 1
    || (pension.chanceShiny + 2 * pension.bonusParentShiny) * bonus.x > 1)
  || !Number.isFinite(pension.bonusParentShiny) || pension.bonusParentShiny < 0
  || [pension.chanceShiny, pension.chances.metamorph, pension.chances.memeEspece, pension.chances.typePartage]
    .some(valeur => !Number.isFinite(valeur) || valeur < 0 || valeur > 1)
  || [pension.messages.pleine, pension.messages.envoyePc, pension.messages.eclosion]
    .some(valeur => typeof valeur !== 'string' || !valeur.trim())) {
  throw new Error('Réglages de pension invalides');
}

for (const valeur of Object.values(reglages.equipe)) {
  if (!Number.isSafeInteger(valeur) || valeur <= 0) throw new Error('Réglages d’équipe invalides');
}

if (!reglages.pc.zone || !reglages.pc.raison) throw new Error('Réglages du PC invalides');

const centre = reglages.centre;
if (!centre || centre.lieu !== 'centre-commercial' || !Array.isArray(centre.objets)
  || new Set(centre.objets).size !== centre.objets.length
  || centre.objets.some(id => !objets.some(objet => objet.id === id && objet.boutique === 'mall'))
  || objets.some(objet => objet.boutique === 'mall' && !centre.objets.includes(objet.id))) {
  throw new Error('Réglages du Centre invalides : chaque objet du Centre doit être listé une seule fois.');
}

if (!Number.isFinite(reglages.combat.minuteurBossMs) || reglages.combat.minuteurBossMs <= 0) {
  throw new Error('Minuteur de boss invalide');
}
if (!Number.isFinite(reglages.combat.mannequinMs) || reglages.combat.mannequinMs <= 0) {
  throw new Error('Durée du mannequin invalide');
}

for (const valeur of Object.values(reglages.interface.vol)) {
  if (!Number.isFinite(valeur) || valeur <= 0) throw new Error('Réglages de vol invalides');
}
for (const valeur of Object.values(reglages.carte)) {
  if (!Number.isFinite(valeur) || valeur <= 0) throw new Error('Réglages de carte invalides');
}
for (const valeur of Object.values(reglages.intro)) {
  if (!Number.isFinite(valeur) || valeur <= 0) throw new Error('Réglages d’intro invalides');
}

const capture = reglages.capture;
if (!capture.raisonImpossible || !capture.balles.length
  || new Set(capture.balles.map((balle) => balle.cle)).size !== capture.balles.length
  || capture.balles.some((balle) => !balle.cle || !balle.nom || !balle.image
    || !Number.isFinite(balle.multiplicateur) || balle.multiplicateur <= 0)
  || [capture.multiplicateurCertain, capture.diviseurNiveau, capture.animationMs, capture.reapparitionMs]
    .some((valeur) => !Number.isFinite(valeur) || valeur <= 0)
  || capture.pitie.length === 0 || capture.pitie[capture.pitie.length - 1]!.tauxMin !== 0
  || capture.pitie.some((categorie, i) => !Number.isFinite(categorie.tauxMin)
    || (i > 0 && categorie.tauxMin >= capture.pitie[i - 1]!.tauxMin)
    || Object.entries(categorie.balles).some(([cle, valeur]) => !capture.balles.some((balle) => balle.cle === cle)
      || !Number.isFinite(valeur) || valeur! < 0))
  || capture.bonus.some((bonus) => !bonus.cle || !Number.isFinite(bonus.x) || bonus.x <= 0)) {
  throw new Error('Réglages de capture invalides');
}
if (typeof reglages.depart.preferences.autoAttaque !== 'boolean'
  || typeof reglages.depart.preferences.autoClicLie !== 'boolean'
  || typeof reglages.depart.preferences.evolutionAuto !== 'boolean'
  || typeof reglages.depart.preferences.passerEclosions !== 'boolean'
  || typeof reglages.depart.preferences.relacherDoublons !== 'boolean'
  || typeof reglages.depart.preferences.notifications !== 'boolean'
  || Object.values(reglages.depart.preferences.arretAuto).some((valeur) => typeof valeur !== 'boolean')) {
  throw new Error('Préférences de combat invalides');
}
