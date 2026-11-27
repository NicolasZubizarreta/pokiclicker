import { Carte, Combat, Menu, PC, Shop } from './icones';
import { IconePension, IconePokedex } from './icones-menu';
import type { useAccesPension } from './useAccesPension';

/** `Pokédex` n'a d'entrée que dans la barre latérale du PC (le téléphone le garde dans le Menu). `Pension` a une entrée entre `Carte` (ou `Pokédex` sur PC) et `Menu` même verrouillée. `Casino` n'a pas d'onglet : il s'ouvre depuis le Menu, la Carte ou l'annonce de déblocage, et l'onglet Menu reste actif. */
export type Page = 'Combat' | 'PC' | 'Shop' | 'Carte' | 'Pokédex' | 'Menu' | 'Monde' | 'Casino' | 'Safari' | 'Pension' | 'Centre';

export const entreesNavigation = [
  { titre: 'Combat', Icone: Combat, lateraleSeulement: false },
  { titre: 'PC', Icone: PC, lateraleSeulement: false },
  { titre: 'Shop', Icone: Shop, lateraleSeulement: false },
  { titre: 'Carte', Icone: Carte, lateraleSeulement: false },
  { titre: 'Pokédex', Icone: IconePokedex, lateraleSeulement: true },
  { titre: 'Pension', Icone: IconePension, lateraleSeulement: false },
  { titre: 'Menu', Icone: Menu, lateraleSeulement: false },
] as const;

export function attributsEntree(titre: typeof entreesNavigation[number]['titre'], active: Page, choisir: (page: Page) => void,
  pension: ReturnType<typeof useAccesPension>, signalCarte: boolean | undefined, classe: string) {
  const verrouillee = titre === 'Pension' && !pension.ouverte;
  const signal = titre === 'Carte' && signalCarte;
  return {
    'aria-current': active === titre ? 'page' as const : undefined,
    'aria-disabled': verrouillee ? true as const : undefined,
    'aria-describedby': verrouillee ? pension.description : undefined,
    'data-signal': signal ? 'true' : undefined,
    onClick: () => verrouillee ? pension.expliquer() : choisir(titre),
    className: `${classe} ${verrouillee ? 'opacity-60 ' : ''}${active === titre ? 'bg-selection font-bold text-region-accent' : 'text-texte-doux'}${signal ? ' ring-4 ring-succes-base rebond-signal' : ''}`,
  };
}
