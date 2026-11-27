import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { creerHorlogeSimulee } from '../core/clock';
import { kanto } from '../core/regions';
import { compteInitial, creerGestionnaire, creerStockageMemoire } from '../core/sauvegarde';
import { creerStoreJeu } from './store';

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
  gestionnaire.ecrireRegion('test', 'kanto', {
    ...initial, zoneId: 'kanto.route-1', etape: 1,
    bossVaincus: kanto.zones.map(z => z.id), inventaire: { bonbon: 3 },
    equipe: [{ ...initial.equipe[0]!, uid: 'a', numero: 1, niveau: 5 }],
  });
  return ouvrir();
}

it('relit le stock après chaque application répétable, avec la quantité par défaut ou explicite', () => {
  const store = preparer();
  const objet = { type: 'bonbon', cle: 'candy' } as const;
  expect(store.getState().appliquerObjet(objet, 'a')).toEqual({ message: null, reste: 2 });
  expect(store.getState().appliquerObjet(objet, 'a', 2)).toEqual({ message: null, reste: 0 });
});

it('retourne le message d’échec et le stock intact', () => {
  const store = preparer();
  expect(store.getState().appliquerObjet({ type: 'bonbon', cle: 'candy' }, 'absent'))
    .toEqual({ message: 'Pokémon invalide !', reste: 3 });
});
