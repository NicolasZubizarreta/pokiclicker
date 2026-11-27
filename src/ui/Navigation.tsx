import { useAccesPension } from './useAccesPension';
import { useTelephone } from './useTelephone';
import { BarreLaterale, type InfosPartie } from './BarreLaterale';
import { entreesNavigation, attributsEntree, type Page } from './entrees-navigation';
import { PastilleCasino, useCasinoNouveau } from './PastilleCasino';
import { PastillePension, PastilleOeufsPension, usePensionNouveau } from './PastillePension';

export type { Page } from './entrees-navigation';

export function Navigation({ page, choisir, signalCarte = false, inerte = false, origineMonde = 'Menu', ...infos }:  {
  page: Page; choisir: (page: Page) => void; signalCarte?: boolean; inerte?: boolean;
  origineMonde?: 'Menu' | 'Carte';
} & InfosPartie) {
  const telephone = useTelephone();
  const casinoNouveau = useCasinoNouveau();
  const pensionNouveau = usePensionNouveau();
  const pension = useAccesPension();
  if (!telephone) return <BarreLaterale page={page} choisir={choisir} signalCarte={signalCarte} inerte={inerte} origineMonde={origineMonde} {...infos} />;
  const active = page === 'Centre' ? 'Combat' : page === 'Monde' ? origineMonde : page === 'Casino' || page === 'Safari' || page === 'Pokédex' ? 'Menu' : page;
  return (
    <nav aria-label="Navigation principale" inert={inerte}
      className="fixed inset-x-0 bottom-0 z-10 box-content border-t border-bordure bg-surface pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-1 pb-[env(safe-area-inset-bottom)]">
      <span id={pension.description} className="sr-only">{pension.raison}</span>
      {pension.message && <p role="status" className="fixed bottom-[calc(var(--spacing)*16+env(safe-area-inset-bottom))] inset-x-4 z-10 cadre bg-surface p-2 text-center">{pension.message}</p>}
      <div className="flex h-full gap-0">
        {entreesNavigation.filter(entree => !entree.lateraleSeulement).map(({ titre, Icone }) => (
          <button key={titre} type="button" data-tuto={titre === 'PC' ? 'onglet-pc' : undefined} {...attributsEntree(titre, active, choisir, pension, signalCarte,
            'relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center text-sm')}>
            {active === titre && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-region-accent" />}
            <Icone />
            <span>{titre}</span>
            {(titre === 'Menu' || titre === 'Carte') && (casinoNouveau ? <PastilleCasino className="absolute right-4 top-2" />
              : pensionNouveau && <PastillePension className="absolute right-4 top-2" />)}
            {titre === 'Pension' && <PastilleOeufsPension className="absolute right-4 top-2" />}
          </button>
        ))}
      </div>
    </nav>
  );
}
