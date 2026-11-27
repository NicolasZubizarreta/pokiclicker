import { useRef, useState } from 'react';
import { FichePokemon } from './FichePokemon';

export function useFicheEquipe() {
  const [fiche, fixerFiche] = useState<{ uid: string; ouverture: number; renommer: boolean } | null>(null);
  const [ouvert, afficher] = useState(false);
  const declencheur = useRef<HTMLButtonElement>(null);
  const ouvrirFiche = (uid: string, bouton: HTMLButtonElement, renommer = false) => {
    declencheur.current = bouton;
    fixerFiche(precedente => ({ uid, ouverture: (precedente?.ouverture ?? 0) + 1, renommer }));
    afficher(true);
  };
  const fichePokemon = fiche !== null ? <FichePokemon key={fiche.ouverture} uid={fiche.uid} renommer={fiche.renommer} ouvert={ouvert}
    fermer={() => afficher(false)} declencheur={declencheur} /> : null;
  return { ouvrirFiche, fichePokemon };
}
