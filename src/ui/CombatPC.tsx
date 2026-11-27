import type { RefObject } from 'react';
import { useStore } from 'zustand';
import { evolutionProposee } from './evolution-proposee';
import { ZoneLigne } from './ZoneLigne';
import { RangEquipe } from './RangEquipe';
import type { Page } from './Navigation';
import { PastillesEffets } from './PastillesEffets';
import type { StoreJeu } from './store';
import { SceneCombat } from './SceneCombat';
import { CommandesCombat } from './CommandesCombat';
import { useFicheEquipe } from './useFicheEquipe';

export function CombatPC({ store, cadre, ouvrirPension, aller }: { store: StoreJeu; cadre: RefObject<HTMLDivElement | null>; ouvrirPension(): void; aller?: (page: Page) => void }) {
  const lieu = useStore(store, etat => etat.lieu);
  const etape = useStore(store, etat => etat.etape);
  const zone = useStore(store, etat => etat.zone);
  const zonePrecedente = useStore(store, etat => etat.zonePrecedente);
  const zoneSuivante = useStore(store, etat => etat.zoneSuivante);
  const allerVers = useStore(store, etat => etat.allerVers);
  const equipe = useStore(store, etat => etat.equipe);
  const evolution = useStore(store, etat => etat.evolution);
  const entrees = useStore(store, etat => etat.sac.entrees);
  const effets = useStore(store, etat => etat.effets);
  const { ouvrirFiche, fichePokemon } = useFicheEquipe();
  return <div ref={cadre} className="combat-pc">
    <h1 className="sr-only">{lieu?.nom}</h1>
    <div className="combat-pc-gauche">
      <ZoneLigne nom={lieu?.nom} etape={zone ? etape : null} etapes={zone?.etapes} precedente={zonePrecedente} suivante={zoneSuivante} aller={allerVers} />
      <div className="scene-boite"><SceneCombat store={store} ouvrirPension={ouvrirPension} aller={aller} /></div>
      <CommandesCombat store={store} />
    </div>
    <div className="combat-pc-droite">
      <section aria-label="Ton équipe" className="combat-pc-equipe cadre bg-surface p-2">
        <h2 className="font-titre text-xl flex justify-between">Ton équipe <span>{equipe.filter(Boolean).length} / 6</span></h2>
        <ul className="min-h-0 grid gap-2">{equipe.map((membre, i) => <li key={membre?.pokemon.uid ?? i}><RangEquipe membre={membre}
          evolution={membre ? evolutionProposee(membre.pokemon, entrees) : null}
          animation={evolution?.uid === membre?.pokemon.uid ? evolution : null}
          ouvrirFiche={bouton => { if (!membre) return; ouvrirFiche(membre.pokemon.uid, bouton); }} /></li>)}</ul>
      </section>
      <section aria-label="Effets actifs" className="cadre bg-surface p-2"><h2 className="font-titre text-xl">Effets actifs</h2>
        {effets.length ? <PastillesEffets effets={effets} /> : <p className="text-texte-doux">Aucun effet actif.</p>}
      </section>
    </div>
    {fichePokemon}
  </div>;
}
