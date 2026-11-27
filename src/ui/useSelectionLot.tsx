import { useRef, useState } from 'react';
import type { PokemonPossede } from '../core/sauvegarde';

export function useSelectionLot(liste: PokemonPossede[]) {
  const [selectionLot, selectionnerLot] = useState<Set<string> | null>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const [erreurLot, signalerLot] = useState<string | null>(null);
  const eligibles = liste.filter(p => !p.favori);
  const effectifs = eligibles.filter(p => selectionLot?.has(p.uid));
  const automatiques = eligibles.filter(p => !p.shiny);
  const tousCoches = automatiques.length > 0 && automatiques.every(p => selectionLot?.has(p.uid));
  const nombre = effectifs.length;
  const shiny = effectifs.filter(p => p.shiny).length;
  const uidsEffectifs = new Set(effectifs.map(p => p.uid));
  return { selectionLot, selectionnerLot, confirmation, erreurLot, signalerLot, effectifs, automatiques, tousCoches, nombre, shiny, uidsEffectifs };
}

