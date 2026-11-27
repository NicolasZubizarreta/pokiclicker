import { useStore } from 'zustand';
import type { StoreJeu } from './store';
import { useSkin } from './skins';
import { LigneCapture } from './LigneCapture';
import { BoutonFauchage } from './BoutonFauchage';
import { ActionsCombat } from './ActionsCombat';
import { ouvrirSac as ouvrirSacFenetre } from './sacContexte';

// PC et téléphone : ligne de capture (Fauchage à droite de Capturer une fois débloqué), puis quatre boutons.
export function CommandesCombat({ store }: { store: StoreJeu }) {
  const zone = useStore(store, etat => etat.zone);
  const capture = useStore(store, etat => etat.capture);
  const skinBalle = useSkin('cadre-balle', store);
  const capturer = useStore(store, etat => etat.capturer);
  const choisirBalle = useStore(store, etat => etat.choisirBalle);
  const autoAttaque = useStore(store, etat => etat.autoAttaque);
  const basculerAutoAttaque = useStore(store, etat => etat.basculerAutoAttaque);
  const arret = useStore(store, etat => etat.arretAuto);
  const reglerArret = useStore(store, etat => etat.reglerArretAuto);
  const fauchage = useStore(store, etat => etat.fauchage);
  const faucher = useStore(store, etat => etat.faucher);
  const sac = useStore(store, etat => etat.sac);
  const autoClicLie = useStore(store, etat => etat.autoClicLie);
  const reglerAutoClicLie = useStore(store, etat => etat.reglerAutoClicLie);
  if (!zone) return null;
  return <div className="actions-telephone">
    <LigneCapture {...capture} capturer={capturer} choisir={choisirBalle} skin={skinBalle}
      outil={fauchage.possede ? <BoutonFauchage fauchage={fauchage} faucher={faucher} /> : undefined} />
    <ActionsCombat autoAttaque={autoAttaque} basculerAutoAttaque={basculerAutoAttaque} arret={arret} reglerArret={reglerArret}
      lienAutoClic={{ lie: autoClicLie, regler: reglerAutoClicLie }}
      sac={{ accessible: sac.acces.ouvert, total: sac.entrees.reduce((total, entree) => total + entree.quantite, 0), ouvrir: ouvrirSacFenetre }} />
  </div>;
}
