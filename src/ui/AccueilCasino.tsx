import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { casinoEnMaintenance } from '../core/casino';
import { PageCasino } from './PageCasino';
import { PancarteCasino } from './PancarteCasino';
import { storeJeu, type StoreJeu } from './store';
import { surPremiereEntreeCasino } from './store-casino';

/**
 * Page du casino avec l'accueil de la première visite : l'ouverture déclenche `entrerAuCasino` (jetons offerts une seule fois,
 * pastille retirée) et la salle affiche le cadeau de bienvenue. Les deux entrées (Menu et Carte) passent par ici ;
 * l'habillage de la page elle-même reste dans `PageCasino`.
 * En maintenance, un casino débloqué montre la pancarte sans entrer : le cadeau de première visite reste à donner.
 */
export function AccueilCasino({ retour, store = storeJeu }: { retour(): void; store?: StoreJeu }) {
  const ouvert = useStore(store, e => e.casino.acces.ouvert);
  if (casinoEnMaintenance() && ouvert) return <PancarteCasino retour={retour} store={store} />;
  return <Salle retour={retour} store={store} />;
}

function Salle({ retour, store }: { retour(): void; store: StoreJeu }) {
  const [offerts, noter] = useState(0);
  // Le message vient du crochet de première entrée : l'effet n'écrit pas l'état lui-même, et le double passage du mode strict
  // ne perd rien (le second `entrerAuCasino` renvoie 0 sans rien signaler, le message du premier reste).
  useEffect(() => {
    const retirer = surPremiereEntreeCasino(noter);
    store.getState().entrerAuCasino();
    return retirer;
  }, [store]);
  return <PageCasino retour={retour} store={store} offerts={offerts} />;
}
