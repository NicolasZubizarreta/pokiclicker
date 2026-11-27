import type { DonneesRegion } from './sauvegarde-types';
import { tirerSexe } from './sexe';
import { noterObtention } from './dex';

type Pokemon = DonneesRegion['equipe'][number];

export const STARTERS = [1, 4, 7] as const;
export type Starter = typeof STARTERS[number];

export function tirerStarters(alea: () => number, chance: number): Record<Starter, boolean> {
  return Object.fromEntries(STARTERS.map(numero => [numero, alea() < chance])) as Record<Starter, boolean>;
}

export function creerStarter(
  numero: number, shiny: boolean, alea: () => number, genererId: () => string,
): Pokemon {
  return {
    uid: genererId(), numero, niveau: 5, xp: 0, shiny,
    bonheur: 0, pierreEternelle: false, calcium: 0,
    sexe: tirerSexe(numero, alea), favori: false,
  };
}

export function choisirStarter(region: DonneesRegion, pokemon: Pokemon): DonneesRegion {
  if (!STARTERS.includes(pokemon.numero as Starter)) return region;
  return noterObtention({
    ...region,
    equipe: [pokemon],
    starterId: pokemon.numero,
    drapeaux: region.drapeaux.includes('starter-choisi')
      ? [...region.drapeaux] : [...region.drapeaux, 'starter-choisi'],
  }, pokemon.numero, { shiny: pokemon.shiny });
}
