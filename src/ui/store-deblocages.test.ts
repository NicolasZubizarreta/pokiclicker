import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { creerHorlogeSimulee } from '../core/clock';
import { deblocages } from '../core/deblocages';
import { chargerEvenements } from '../core/evenements';
import { kanto } from '../core/regions';
import { reglages } from '../core/reglages';
import { compteInitial, creerGestionnaire, creerStockageMemoire, type DonneesRegion } from '../core/sauvegarde';
import { creerStoreJeu, type StoreJeu } from './store';

// Casino rouvert : la maintenance se teste dans PancarteCasino.test.tsx.
vi.mock('../core/casino', async importOriginal => ({ ...await importOriginal<typeof import('../core/casino')>(), casinoEnMaintenance: () => false }));

const stores: StoreJeu[] = [];
// Le calcium est plafonné par la validation : le boss est affaibli ici pour qu'une équipe de test le batte dans le temps imparti.
const pvBossReel = reglages.combat.pvBoss;
beforeEach(() => { vi.useFakeTimers(); reglages.combat.pvBoss = 0.001; });
afterEach(() => {
  stores.forEach(store => store.getState().arreter());
  stores.length = 0;
  vi.useRealTimers();
  reglages.combat.pvBoss = pvBossReel;
});

const toutesLesZones = kanto.zones.map(zone => zone.id);
const texte = (id: string) => deblocages.find(d => d.id === id)!.texte;
const equipe = [{ uid: 'fort', numero: 6, niveau: 100, xp: 0, shiny: false, bonheur: 0, pierreEternelle: false,
  calcium: reglages.degats.calciumMax, sexe: 'male' as const, favori: false }];

function preparer(modifier: (region: DonneesRegion) => DonneesRegion) {
  const stockage = creerStockageMemoire();
  const horloge = creerHorlogeSimulee();
  const gestionnaire = creerGestionnaire({ stockage, horloge, genererId: () => 'test' });
  const compte = compteInitial();
  gestionnaire.ecrireCompte({ ...compte, preferences: { ...compte.preferences, autoAttaque: false,
    arretAuto: { ...reglages.depart.preferences.arretAuto, actif: false } } });
  gestionnaire.creerPartie('Test', 'kanto.bourg-palette');
  const lire = () => gestionnaire.chargerRegion('test', 'kanto')!.donnees;
  gestionnaire.ecrireRegion('test', 'kanto', modifier({ ...lire(), equipe: structuredClone(equipe) }));
  const ouvrir = () => {
    const store = creerStoreJeu({ stockage, horloge, alea: () => 0, genererId: () => 'id',
      evenements: chargerEvenements({ test: { version: 1, evenements: [] } }, kanto) });
    stores.push(store);
    store.getState().demarrer();
    expect(store.getState().erreur).toBeNull();
    return store;
  };
  const avancer = (store: StoreJeu, ms: number) => {
    for (let temps = 0; temps < ms; temps += reglages.boucle.pasMs) {
      horloge.avancer(reglages.boucle.pasMs);
      store.getState().tick();
    }
  };
  const gagner = (store: StoreJeu) => {
    const avant = store.getState().argent;
    for (let i = 0; i < 10000 && store.getState().argent === avant; i++) {
      store.getState().attaquer();
      avancer(store, reglages.boucle.pasMs);
    }
    expect(store.getState().argent).toBeGreaterThan(avant);
  };
  return { ouvrir, lire, avancer, gagner, gestionnaire };
}

/** Texte affiché à chaque pas de 100 ms, doublons consécutifs fusionnés. */
function suivre(p: ReturnType<typeof preparer>, store: StoreJeu, ms: number) {
  const suite: { texte: string | null; pas: number }[] = [];
  for (let temps = 0; temps < ms; temps += reglages.boucle.pasMs) {
    p.avancer(store, reglages.boucle.pasMs);
    const courant = store.getState().deblocage;
    const dernier = suite.at(-1);
    if (dernier?.texte === courant) dernier.pas++; else suite.push({ texte: courant, pas: 1 });
  }
  return suite;
}

const tousSauf = (...retires: string[]) => deblocages.map(d => d.id).filter(id => !retires.includes(id));

it('arme les tutoriels avec la région courante et les cibles visibles', () => {
  const p = preparer(region => ({ ...region, zoneId: 'kanto.route-1', evenementsJoues: ['kanto.intro'], starterId: 4,
    tutosVus: [], statistiques: { ...region.statistiques, eliminations: 0 } }));
  const store = p.ouvrir();
  expect(store.getState().eliminations).toBe(0);
  expect(store.getState().tutoAArmer(new Set())).toBeNull();
  expect(store.getState().tutoAArmer(new Set(['ennemi']))).toBe('route-1');
  store.getState().marquerTutoVu('route-1');
  expect(store.getState().tutoAArmer(new Set(['ennemi']))).toBeNull();
  p.gagner(store);
  store.getState().marquerTutoVu('route-1');
  expect(store.getState().eliminations).toBe(p.lire().statistiques.eliminations);
  expect(store.getState().eliminations).toBeGreaterThan(0);
  const pc = preparer(region => ({ ...region, tutosVus: ['route-1'], bossVaincus: toutesLesZones,
    evenementsJoues: ['kanto.intro'], starterId: 4 })).ouvrir();
  expect(pc.getState().tutoAArmer(new Set(['page-pc']))).toBe('pc');
  expect(pc.getState().tutoAArmer(new Set())).toBeNull();
});
const deblocagesSansRadar = tousSauf('poke-radar');
const tour = (region: DonneesRegion): DonneesRegion => ({ ...region, bossVaincus: [], zoneId: 'kanto.tour-pokemon',
  etape: reglages.combat.etapeBoss, annoncesVues: ['sac', 'pc'] });

/** Ferme l'annonce « carte » affichée et laisse passer la suivante : la Pension et le Casino attendent chacun un geste. */
function fermerEtSuivre(p: ReturnType<typeof preparer>, store: StoreJeu, ms: number) {
  store.getState().fermerDeblocage();
  return suivre(p, store, ms);
}

it('enchaîne Pension, Centre commercial et Casino après le boss de la Tour Pokémon, une annonce à la fois', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  expect(store.getState().deblocage).toBeNull();
  p.gagner(store);
  // La Pension reste affichée (carte) jusqu'à un geste ; rien ne passe devant elle ni ne la coupe.
  const attente = suivre(p, store, 8000);
  expect(attente.filter(etape => etape.texte !== null).map(etape => etape.texte)).toEqual([texte('pension')]);
  expect(store.getState().deblocageCarte).toEqual({ libelle: 'Y aller', cible: 'pension' });
  const suite = fermerEtSuivre(p, store, 13000);
  const annonces = suite.filter(etape => etape.texte !== null);
  expect(annonces.map(etape => etape.texte)).toEqual([texte('centre-commercial'), texte('casino')]);
  // Le Centre commercial dure 3 s, sans trou ni superposition ; le Casino reste affiché (carte) jusqu'à un geste.
  // La durée relevée peut perdre un pas : la fermeture tombe en cours de pas.
  expect(annonces[0]!.pas * reglages.boucle.pasMs).toBeGreaterThanOrEqual(reglages.interface.annonceDeblocageMs - reglages.boucle.pasMs);
  expect(annonces[0]!.pas * reglages.boucle.pasMs).toBeLessThanOrEqual(reglages.interface.annonceDeblocageMs);
  expect(annonces[1]!.pas * reglages.boucle.pasMs).toBeGreaterThan(reglages.interface.annonceDeblocageMs);
  expect(suite.filter(etape => etape.texte === null).length).toBeLessThanOrEqual(2);
  expect(store.getState().deblocage).toBe(texte('casino'));
  expect(store.getState().deblocageCarte).toEqual({ libelle: 'Y aller', cible: 'casino' });
  expect(p.lire().annoncesVues).toEqual(['sac', 'pc', 'pension', 'centre-commercial']);
});

it('l’annonce de la pension revient au rechargement tant qu’elle n’est pas fermée, puis ne revient plus', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 8000);
  expect(store.getState().deblocage).toBe(texte('pension'));
  expect(p.lire().annoncesVues).not.toContain('pension');
  store.getState().arreter();
  const reprise = p.ouvrir();
  suivre(p, reprise, 1000);
  expect(reprise.getState().deblocage).toBe(texte('pension'));
  expect(reprise.getState().deblocageCarte).toEqual({ libelle: 'Y aller', cible: 'pension' });
  reprise.getState().fermerDeblocage();
  expect(p.lire().annoncesVues).toContain('pension');
});

it('entrer dans la pension ferme son annonce et laisse passer la suivante', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 8000);
  expect(store.getState().pension.nouveau).toBe(true);
  store.getState().entrerALaPension();
  expect(store.getState().deblocage).not.toBe(texte('pension'));
  expect(store.getState().pension.nouveau).toBe(false);
  expect(p.lire().annoncesVues).toContain('pension');
  const suite = suivre(p, store, 2500).filter(etape => etape.texte !== null);
  expect(suite.map(etape => etape.texte)).toEqual([texte('centre-commercial')]);
});

it('l’annonce du casino reste bien au-delà de 3 s, sans bouton pour les autres annonces, jusqu’à ce que le joueur la ferme', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 8000);
  fermerEtSuivre(p, store, 8000);
  expect(store.getState().deblocage).toBe(texte('casino'));
  expect(store.getState().deblocageCarte).not.toBeNull();
  p.avancer(store, 60000);
  expect(store.getState().deblocage).toBe(texte('casino'));
  store.getState().fermerDeblocage();
  expect(store.getState().deblocage).toBeNull();
  expect(store.getState().deblocageCarte).toBeNull();
  expect(p.lire().annoncesVues).toContain('casino');
  p.avancer(store, 5000);
  expect(store.getState().deblocage).toBeNull();
});

it('fermerDeblocage ne touche pas une annonce ordinaire', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 3000);
  store.getState().fermerDeblocage();
  for (let i = 0; i < 40 && store.getState().deblocage !== texte('centre-commercial'); i++) p.avancer(store, reglages.boucle.pasMs);
  expect(store.getState().deblocage).toBe(texte('centre-commercial'));
  expect(store.getState().deblocageCarte).toBeNull();
  store.getState().fermerDeblocage();
  expect(store.getState().deblocage).toBe(texte('centre-commercial'));
});

it('l’annonce du casino revient au rechargement tant qu’elle n’est pas fermée, puis ne revient plus', () => {
  const p = preparer(region => ({ ...tour(region), annoncesVues: ['sac', 'pc', 'pension'] }));
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 8000);
  expect(store.getState().deblocage).toBe(texte('casino'));
  store.getState().arreter();
  const reprise = p.ouvrir();
  suivre(p, reprise, 1000);
  expect(reprise.getState().deblocage).toBe(texte('casino'));
  reprise.getState().fermerDeblocage();
  reprise.getState().arreter();
  const encore = p.ouvrir();
  suivre(p, encore, 3000);
  expect(encore.getState().deblocage).toBeNull();
});

it('entrer au casino ferme l’annonce du casino', () => {
  const p = preparer(region => ({ ...tour(region), annoncesVues: ['sac', 'pc', 'pension'] }));
  const store = p.ouvrir();
  p.gagner(store);
  suivre(p, store, 8000);
  expect(store.getState().deblocage).toBe(texte('casino'));
  expect(store.getState().entrerAuCasino().offerts).toBeGreaterThan(0);
  expect(store.getState().deblocage).toBeNull();
  expect(p.lire().annoncesVues).toContain('casino');
});

it('attend la fin de l’annonce du jeu avant d’afficher la première annonce de déblocage', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  for (let i = 0; i < 40 && store.getState().deblocage === null; i++) {
    expect(store.getState().annonce === null || store.getState().deblocage === null).toBe(true);
    p.avancer(store, reglages.boucle.pasMs);
  }
  expect(store.getState().deblocage).toBe(texte('pension'));
  expect(store.getState().annonce).toBeNull();
});

it('ne rejoue rien au rechargement ni quand la page est rouverte au milieu de la file', () => {
  const p = preparer(tour);
  const store = p.ouvrir();
  p.gagner(store);
  const annonces = (suite: ReturnType<typeof suivre>) => suite.map(etape => etape.texte).filter(Boolean);
  expect(annonces(suivre(p, store, 3000))).toEqual([texte('pension')]);
  expect(annonces(fermerEtSuivre(p, store, 2500))).toEqual([texte('centre-commercial')]);
  store.getState().arreter();
  const reprise = p.ouvrir();
  expect(annonces(suivre(p, reprise, 6000))).toEqual([texte('casino')]);
  reprise.getState().fermerDeblocage();
  reprise.getState().arreter();
  const encore = p.ouvrir();
  expect(annonces(suivre(p, encore, 8000))).toEqual([]);
});

it('ne rejoue rien pour une ancienne sauvegarde qui a déjà tout débloqué, et marque tout comme vu', () => {
  const p = preparer(region => ({ ...region, bossVaincus: toutesLesZones,
    ameliorations: ['pokeradar', 'falseSwipe', 'leftovers'] }));
  expect(p.lire().annoncesVues).toBeUndefined();
  const store = p.ouvrir();
  expect(suivre(p, store, 5000).map(etape => etape.texte)).toEqual([null]);
  expect(store.getState().deblocage).toBeNull();
  expect(p.lire().annoncesVues).toEqual(['sac', 'pc', 'pension', 'centre-commercial', 'casino',
    'poke-radar-au-shop', 'poke-radar', 'fauchage-au-shop', 'fauchage', 'auto-clic-au-shop', 'auto-clic']);
});

it('annonce le Poké-Radar à l’achat, une seule fois', () => {
  const p = preparer(region => ({ ...region, bossVaincus: toutesLesZones, argent: 1000000,
    annoncesVues: deblocagesSansRadar }));
  const store = p.ouvrir();
  expect(suivre(p, store, 1000).map(etape => etape.texte)).toEqual([null]);
  expect(store.getState().acheter('pokeradar', 1)).toBeNull();
  const suite = suivre(p, store, 4000);
  expect(suite.map(etape => etape.texte).filter(Boolean)).toEqual([texte('poke-radar')]);
  // L'achat tombe en cours de pas : la durée relevée peut perdre un pas au début.
  expect(suite.find(etape => etape.texte)!.pas * reglages.boucle.pasMs).toBeGreaterThanOrEqual(reglages.interface.annonceDeblocageMs - reglages.boucle.pasMs);
  expect(suite.find(etape => etape.texte)!.pas * reglages.boucle.pasMs).toBeLessThanOrEqual(reglages.interface.annonceDeblocageMs);
  expect(p.lire().annoncesVues).toContain('poke-radar');
});

const avantCarmin = (region: DonneesRegion): DonneesRegion => ({ ...region, bossVaincus: toutesLesZones.slice(1, 7),
  zoneId: 'kanto.arene-de-carmin', etape: reglages.combat.etapeBoss, annoncesVues: tousSauf('poke-radar-au-shop') });

it('annonce le Poké-Radar au Shop quand la Cave Taupiqueur s’ouvre, 3 s, sans attendre l’achat ni rejouer ensuite', () => {
  expect(reglages.interface.annonceDeblocageMs).toBe(3000);
  expect(reglages.interface.annonceDeblocageMs).toBeGreaterThan(reglages.interface.annonceMs);
  const p = preparer(avantCarmin);
  const store = p.ouvrir();
  expect(suivre(p, store, 1000).map(etape => etape.texte)).toEqual([null]);
  p.gagner(store);
  // Le boss d'arène donne un badge : l'annonce attend que la boîte à badges soit fermée.
  p.avancer(store, reglages.boucle.pasMs);
  expect(store.getState().obtentionBadge).not.toBeNull();
  store.getState().fermerBoiteBadges();
  const suite = suivre(p, store, 8000);
  const annonces = suite.filter(etape => etape.texte !== null);
  expect(annonces.map(etape => etape.texte)).toEqual([texte('poke-radar-au-shop')]);
  expect(texte('poke-radar-au-shop')).toBe('Poké-Radar disponible au Shop !');
  expect(annonces[0]!.pas * reglages.boucle.pasMs).toBe(reglages.interface.annonceDeblocageMs);
  expect(p.lire().annoncesVues).toContain('poke-radar-au-shop');
  store.getState().arreter();
  expect(suivre(p, p.ouvrir(), 5000).map(etape => etape.texte)).toEqual([null]);
});
