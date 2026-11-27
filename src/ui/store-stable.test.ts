import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { creerHorlogeSimulee } from '../core/clock';
import { compteInitial, creerGestionnaire, creerStockageMemoire } from '../core/sauvegarde';
import { creerStoreJeu } from './store';
import { afficherProgression } from './store-progression';

const stores: ReturnType<typeof creerStoreJeu>[] = [];
beforeEach(() => vi.useFakeTimers());
afterEach(() => { stores.splice(0).forEach(s => s.getState().arreter()); vi.useRealTimers(); });

function preparer() {
  const stockage = creerStockageMemoire();
  const horloge = creerHorlogeSimulee(1000);
  const gestionnaire = creerGestionnaire({ stockage, horloge, genererId: () => 'test' });
  const compte = compteInitial();
  gestionnaire.ecrireCompte({ ...compte, preferences: { ...compte.preferences, autoAttaque: false } });
  const ouvrir = () => {
    const store = creerStoreJeu({ stockage, horloge, alea: () => 0.5, genererId: () => 'test' });
    stores.push(store);
    store.getState().demarrer();
    expect(store.getState().erreur).toBeNull();
    return store;
  };
  ouvrir().getState().arreter();
  const initial = gestionnaire.chargerRegion('test', 'kanto')!.donnees;
  gestionnaire.ecrireRegion('test', 'kanto', { ...initial, zoneId: 'kanto.route-1', etape: 1,
    equipe: [{ ...initial.equipe[0]!, uid: 'a', numero: 1, niveau: 5 }] });
  const store = ouvrir();
  const rafraichir = () => { horloge.avancer(100); store.getState().tick(); };
  return { store, rafraichir };
}

it('garde les références après deux rafraîchissements sans changement', () => {
  const { store, rafraichir } = preparer();
  const avant = store.getState();
  for (let i = 0; i < 2; i++) {
    rafraichir();
    const apres = store.getState();
    for (const cle of ['statistiques', 'suivi', 'equipe', 'carte', 'progression', 'compte', 'fin', 'intro',
      'evenement', 'effets', 'fauchage', 'capture', 'boutique', 'centre', 'sac', 'stockObjetsTenus', 'centreVoisines',
      'casino', 'safari', 'chen', 'blue', 'pension', 'accesPc', 'zonePrecedente', 'zoneSuivante', 'zonesAtteintes'] as const) {
      expect(apres[cle], cle).toBe(avant[cle]);
    }
  }
});

it('renouvelle les valeurs et références après une victoire et un déplacement', () => {
  const { store, rafraichir } = preparer();
  const avant = store.getState();
  const statistiques = structuredClone(avant.statistiques);
  const suivi = structuredClone(avant.suivi);
  const equipe = structuredClone(avant.equipe);
  for (let i = 0; i < 100 && store.getState().eliminations === avant.eliminations; i++) {
    store.getState().attaquer();
    rafraichir();
  }
  const apres = store.getState();
  for (const cle of ['statistiques', 'suivi', 'equipe'] as const) {
    expect(apres[cle], cle).not.toBe(avant[cle]);
    expect(apres[cle], cle).not.toEqual(avant[cle]);
  }
  expect(avant.statistiques).toEqual(statistiques);
  expect(avant.suivi).toEqual(suivi);
  expect(avant.equipe).toEqual(equipe);
  store.getState().allerVers('kanto.bourg-palette');
  expect(store.getState().carte).not.toBe(apres.carte);
  expect(store.getState().carte).not.toEqual(apres.carte);
});

it('conserve un instantané de la clé de progression malgré les mutations des tableaux', () => {
  const region = { badges: [] as string[], jalonsRecus: [] as number[] };
  const pokedex = [1];
  const initial = afficherProgression(region, pokedex);
  region.badges.push('roche');
  const badge = afficherProgression(region, pokedex);
  expect(badge).not.toBe(initial);
  expect(badge.obtenus).toBe(initial.obtenus + 1);
  region.jalonsRecus.push(10);
  const jalon = afficherProgression(region, pokedex);
  expect(jalon).not.toBe(badge);
  expect(jalon.paliers.find(p => p.palier === 10)?.recu).toBe(true);
  pokedex.push(4);
  const dex = afficherProgression(region, pokedex);
  expect(dex).not.toBe(jalon);
  expect(dex.pokedex.nombre).toBe(jalon.pokedex.nombre + 1);
  expect(afficherProgression(region, pokedex)).toBe(dex);
  expect(initial.obtenus).toBe(0);
  expect(initial.paliers.find(p => p.palier === 10)?.recu).toBe(false);
  expect(initial.pokedex.nombre).toBe(1);
});
