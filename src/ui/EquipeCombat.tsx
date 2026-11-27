import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { reglages } from '../core/reglages';
import { evolutionProposee } from './evolution-proposee';
import { CarteEquipe } from './CarteEquipe';
import { formaterDps } from './nombres';
import type { StoreJeu } from './store';
import { useTelephone } from './useTelephone';
import { useFicheEquipe } from './useFicheEquipe';

export function EquipeCombat({ store }: { store: StoreJeu }) {
  const equipe = useStore(store, etat => etat.equipe);
  const dps = useStore(store, etat => etat.dps);
  const sac = useStore(store, etat => etat.sac);
  const animation = useStore(store, etat => etat.evolution);
  const { ouvrirFiche, fichePokemon } = useFicheEquipe();
  // Objet, et non chaîne : deux messages identiques de suite doivent relancer le minuteur et être annoncés de nouveau.
  const [retour, fixerRetour] = useState<{ texte: string; id: number } | null>(null);
  const numeroRetour = useRef(0);
  const signaler = (texte: string) => fixerRetour({ texte, id: ++numeroRetour.current });
  const telephone = useTelephone();
  useEffect(() => {
    if (retour === null) return;
    const minuterie = setTimeout(() => fixerRetour(null), reglages.interface.annonceMs);
    return () => clearTimeout(minuterie);
  }, [retour]);
  return <section aria-label="Ton équipe" className="min-w-0 lg:col-start-4 lg:row-start-1 lg:row-end-4">
    {/* Téléphone : le titre « Ton équipe » et les DPS (déjà dans le bandeau du haut) ne s'affichent que pour signaler un résultat. */}
    <div className={telephone && retour === null ? 'sr-only' : 'bandeau-action'}>
      <h2 aria-live="polite" className="flex items-center justify-between gap-2 font-titre text-xl">
        <span key={retour?.id ?? 'equipe'} className="min-w-0 truncate">{retour?.texte ?? 'Ton équipe'}</span>
        {!telephone && <span>{formaterDps(dps)} DPS</span>}
      </h2>
    </div>
    <div className="grid grid-cols-6 gap-1 lg:grid-cols-1">{equipe.map((membre, i) => {
      const evolution = membre ? evolutionProposee(membre.pokemon, sac.entrees) : null;
      return <CarteEquipe key={membre?.pokemon.uid ?? i} membre={membre} evolution={evolution}
        ouvrirFiche={telephone && membre ? bouton => ouvrirFiche(membre.pokemon.uid, bouton) : undefined}
        retirerObjet={uid => { const erreur = store.getState().retirerStase(uid); if (erreur) signaler(erreur); }}
        animation={animation?.uid === membre?.pokemon.uid ? animation : null}
        evoluer={() => {
          if (!membre || !evolution) return;
          store.getState().demanderEvolution(membre.pokemon.uid, evolution.pierre?.id);
        }} renommer={(uid, bouton) => ouvrirFiche(uid, bouton, true)} />;
    })}</div>
    {fichePokemon}
  </section>;
}
