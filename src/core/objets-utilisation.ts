import type { TypeObjetEquipe } from './objets-equipe';
import { chargerEvolutions } from './evolution';
import { reglages } from './reglages';

export type ModeUtilisation = TypeObjetEquipe | 'pierre' | 'stase' | 'jeton' | 'direct';
export const PIERRE_STASE = 'everstone';
export const JETON_SHINY = 'shinyToken';
export const BAIE_GRENA = 'pomegBerry';
export const POKE_POUPEE = 'pokeDoll';

let modes: Map<string, ModeUtilisation> | undefined;
export function modeUtilisation(cle: string): ModeUtilisation | null {
  modes ??= new Map<string, ModeUtilisation>([
    ...chargerEvolutions().pierre.map(ligne => [ligne.pierre, 'pierre'] as const),
    ...[...Object.keys(reglages.objetsActifs.temporises), POKE_POUPEE].map(cle => [cle, 'direct'] as const),
    ['bonbon', 'bonbon'], ['calcium', 'calcium'], [BAIE_GRENA, 'baie'],
    [PIERRE_STASE, 'stase'], [JETON_SHINY, 'jeton'],
  ]);
  return modes.get(cle) ?? null;
}

export function repetable(mode: ModeUtilisation): mode is TypeObjetEquipe {
  return mode === 'bonbon' || mode === 'calcium' || mode === 'baie';
}

export function empilable(mode: ModeUtilisation | null, cle: string): boolean {
  return mode === 'direct' && cle !== POKE_POUPEE;
}

export function cleInventaire(type: TypeObjetEquipe): string {
  return type === 'baie' ? BAIE_GRENA : type;
}
