// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import donnees from '../../data/casino.json';
import { creerHorlogeSimulee } from '../core/clock';
import { chargerEvenements } from '../core/evenements';
import { kanto } from '../core/regions';
import { creerGestionnaire, creerStockageMemoire } from '../core/sauvegarde';
import { AccueilCasino } from './AccueilCasino';
import { creerStoreJeu, type StoreJeu } from './store';

// La maintenance est forcée : ce test reste valable quand l'interrupteur de data/casino.json repasse à false.
vi.mock('../core/casino', async importOriginal => ({ ...await importOriginal<typeof import('../core/casino')>(), casinoEnMaintenance: () => true }));

const stores: StoreJeu[] = [];
afterEach(() => { cleanup(); stores.forEach(s => s.getState().arreter()); stores.length = 0; vi.useRealTimers(); vi.unstubAllGlobals(); });

it('montre la pancarte sans entrer au casino : ni jeu ni échange, jetons et partie en cours gardés', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const stockage = creerStockageMemoire(), horloge = creerHorlogeSimulee();
  const gestionnaire = creerGestionnaire({ stockage, horloge, genererId: () => 'test' });
  gestionnaire.creerPartie('Test', 'kanto.bourg-palette');
  const region = gestionnaire.chargerRegion('test', 'kanto')!.donnees;
  const main = { phase: 'jeu' as const, mains: [{ cartes: ['5-S', '6-H'], mise: 10, separee: false, doublee: false, statut: 'en-cours' as const }], active: 0, croupier: ['10-D', '7-C'], assurance: 0 };
  gestionnaire.ecrireRegion('test', 'kanto', { ...region, argent: 2000, jetons: 20, bossVaincus: ['kanto.tour-pokemon'], blackjackEnCours: main, sabotBlackjack: ['2-S'] });
  const store = creerStoreJeu({ stockage, horloge, alea: () => .999, genererId: () => 'achat',
    evenements: chargerEvenements({ test: { version: 1, evenements: [] } }, kanto) });
  stores.push(store); store.getState().demarrer();
  const avant = gestionnaire.chargerRegion('test', 'kanto')!.donnees;
  const retour = vi.fn();
  render(<AccueilCasino store={store} retour={retour} />);

  const titre = screen.getByRole('heading', { level: 1, name: donnees.maintenance.titre });
  expect(document.activeElement).toBe(titre);
  expect(screen.getByText(donnees.maintenance.texte)).toBeTruthy();
  expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Retour']);
  expect(screen.getByText('20 jetons')).toBeTruthy();
  expect(store.getState().casino.jetons).toBe(20);
  expect(store.getState().casino.nouveau).toBe(false);
  const apres = gestionnaire.chargerRegion('test', 'kanto')!.donnees;
  expect(apres.casinoVu).toBeUndefined();
  expect(apres.blackjackEnCours).toEqual(avant.blackjackEnCours);
  expect(apres.blackjackEnCours).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
  expect(retour).toHaveBeenCalledTimes(1);
});

it('ancienne sauvegarde sans annoncesVues : le casino reste noté vu pour un habitué, pas pour un joueur qui n’y est jamais allé', () => {
  vi.useFakeTimers();
  const annonces = (ajout: { casinoVu?: true; jetons: number }) => {
    const stockage = creerStockageMemoire(), horloge = creerHorlogeSimulee();
    const gestionnaire = creerGestionnaire({ stockage, horloge, genererId: () => 'test' });
    gestionnaire.creerPartie('Test', 'kanto.bourg-palette');
    const region = gestionnaire.chargerRegion('test', 'kanto')!.donnees;
    delete region.annoncesVues;
    gestionnaire.ecrireRegion('test', 'kanto', { ...region, bossVaincus: ['kanto.tour-pokemon'], ...ajout });
    const store = creerStoreJeu({ stockage, horloge, alea: () => .999, genererId: () => 'id',
      evenements: chargerEvenements({ test: { version: 1, evenements: [] } }, kanto) });
    stores.push(store); store.getState().demarrer(); store.getState().arreter();
    return gestionnaire.chargerRegion('test', 'kanto')!.donnees.annoncesVues;
  };
  expect(annonces({ jetons: 20 })).toContain('casino');
  expect(annonces({ casinoVu: true, jetons: 0 })).toContain('casino');
  expect(annonces({ jetons: 0 })).not.toContain('casino');
});
