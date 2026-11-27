import { useStore } from 'zustand';
import { useAccesPension } from './useAccesPension';
import { IconeSortie } from './icones-menu';
import { entreesNavigation, attributsEntree, type Page } from './entrees-navigation';
import type { EtatSynchro } from './synchro';
import { EtatSynchronisation } from './EtatSynchronisation';
import { estProbleme } from './synchronisations';
import { storeJeu } from './store';
import { PastilleCasino, useCasinoNouveau } from './PastilleCasino';
import { PastillePension, PastilleOeufsPension, usePensionNouveau } from './PastillePension';
import { evolutionProposee } from './evolution-proposee';
import { erreurRetourMenu, useRetourMenuPrincipal } from './useRetourMenuPrincipal';

export type InfosPartie = { nomPartie?: string; etatSynchro?: EtatSynchro; quandMenuPrincipal?: () => Promise<boolean> };

export function BarreLaterale({ page, choisir, signalCarte, inerte, origineMonde = 'Menu', nomPartie, etatSynchro, quandMenuPrincipal }: InfosPartie & {
  page: Page; choisir(page: Page): void; signalCarte?: boolean; inerte?: boolean; origineMonde?: 'Menu' | 'Carte';
}) {
  const equipe = useStore(storeJeu, e => e.equipe);
  const sac = useStore(storeJeu, e => e.sac);
  const evolution = equipe.some(c => c && evolutionProposee(c.pokemon, sac.entrees));
  const { retourEnCours, retourEchoue, revenirAuMenuPrincipal } = useRetourMenuPrincipal(quandMenuPrincipal);
  const casinoNouveau = useCasinoNouveau();
  const pensionNouveau = usePensionNouveau();
  const pension = useAccesPension();
  const active = page === 'Centre' ? 'Combat' : page === 'Monde' ? origineMonde : page === 'Casino' || page === 'Safari' ? 'Menu' : page;
  return <aside inert={inerte} className="barre-laterale hidden min-h-0 flex-col gap-4 border-r border-bordure bg-surface p-4 lg:flex">
    <div className="marque-pc py-4"><b className="font-titre text-xl text-region-accent">PokiClicker</b><span className="sous-titre-pc block text-sm text-texte-doux">Kanto</span></div>
    <nav aria-label="Navigation principale" className="grid gap-1">
      {entreesNavigation.map(({ titre, Icone }, index) => <button key={titre} type="button" data-tuto={titre === 'PC' ? 'onglet-pc' : undefined}
        {...attributsEntree(titre, active, choisir, pension, signalCarte,
          'entree-pc relative flex min-h-14 items-center gap-3 border border-transparent px-3 text-left text-lg')}>
        {active === titre && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-region-accent" />}
        <Icone /><span>{titre}</span><kbd aria-hidden="true" className="touche-pc ml-auto">{index + 1}</kbd>
        {titre === 'PC' && evolution && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-succes-base" />}
        {(titre === 'Menu' || titre === 'Carte') && (casinoNouveau ? <PastilleCasino /> : pensionNouveau && <PastillePension />)}
        {titre === 'Pension' && <PastilleOeufsPension />}
      </button>)}
    </nav>
    <span id={pension.description} className="sr-only">{pension.raison}</span>
    {pension.message && <p role="status" className="cadre p-2 text-sm">{pension.message}</p>}
    {(nomPartie || (quandMenuPrincipal && etatSynchro)) && <div className="bas-pc mt-auto grid gap-2 border border-bordure bg-surface-2 p-3 text-sm"><b>{nomPartie}</b>{quandMenuPrincipal && etatSynchro && estProbleme(etatSynchro) && <EtatSynchronisation etat={etatSynchro} />}</div>}
    {quandMenuPrincipal && <button type="button" className="entree-pc flex min-h-14 items-center gap-3 p-3 text-left" disabled={retourEnCours} onClick={revenirAuMenuPrincipal}><IconeSortie /><span>Menu principal</span></button>}
    {retourEchoue && <p role="alert">{erreurRetourMenu}</p>}
  </aside>;
}
