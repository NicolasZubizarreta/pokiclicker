import type { ReactNode, RefObject } from 'react';
import { dpsPc } from '../core/pc';
import type { PokemonPossede } from '../core/sauvegarde';
import { calculerMaxXp } from '../core/recompenses';
import { BarreXp } from './BarreXp';
import { Image } from './Image';
import { formaterDps } from './nombres';
import { classeSprite, nomAffiche as nomDe, progressionOeuf, spriteAffiche } from './affichage-pokemon';
import { RepereTags } from './RepereMarque';
import { storeJeu, type AffichageJeu } from './store';

type Props = Pick<AffichageJeu, 'equipe' | 'echange'> & {
  panneau: RefObject<HTMLElement | null>; placer: RefObject<HTMLButtonElement | null>;
  telephone: boolean; ouvert: boolean; pokemonChoisi: PokemonPossede | undefined; selectionLot: Set<string> | null;
  places(mobile: boolean): ReactNode; fenetreObjet(): ReactNode;
  ouvrirFiche(uid: string, bouton: HTMLButtonElement): void;
  signaler(erreur: { message: string; echange: AffichageJeu['echange'] } | null): void;
};

export function PanneauPc({ panneau, telephone, equipe, places, pokemonChoisi, ouvert, placer, selectionLot, ouvrirFiche, signaler, echange, fenetreObjet }: Props) {
  return <aside ref={panneau} className="pc-panneau cadre sticky top-8 hidden min-w-0 space-y-4 bg-surface p-4 lg:block">
        <h2 className={`font-titre text-xl font-semibold${telephone ? '' : ' text-region-accent'}`}>{telephone ? 'Équipe' : 'Ton équipe'} · {equipe.filter(Boolean).length} / 6</h2>
        {!telephone && <div className="pc-places grid gap-2">{places(false)}</div>}
        {telephone && (pokemonChoisi ? <>
          <Image src={spriteAffiche(pokemonChoisi)} genre="sprite" alt="" className={`mx-auto size-24 max-w-full ${pokemonChoisi.shiny && !pokemonChoisi.oeuf ? 'halo-shiny' : ''} ${classeSprite(pokemonChoisi)}`} />
          <h2 className="break-words font-titre text-xl font-semibold">{nomDe(pokemonChoisi)}<RepereTags pokemon={pokemonChoisi} /></h2>
          <p>{pokemonChoisi.oeuf ? progressionOeuf(pokemonChoisi.oeuf) : `N° ${pokemonChoisi.numero} · Niveau ${pokemonChoisi.niveau}`}</p>
          {!pokemonChoisi.oeuf && <p className="text-region-accent">{formaterDps(dpsPc(pokemonChoisi))} DPS</p>}
          {!pokemonChoisi.oeuf && <BarreXp xp={pokemonChoisi.xp} maximum={calculerMaxXp(pokemonChoisi.numero, pokemonChoisi.niveau)} nom={nomDe(pokemonChoisi)} />}
          <button type="button" aria-pressed={pokemonChoisi.favori} className="min-h-11 bg-surface-2 px-4 py-2 hover:bg-selection"
            onClick={() => {
              const message = storeJeu.getState().basculerFavori(pokemonChoisi.uid);
              signaler(message ? { message, echange } : null);
            }}>{pokemonChoisi.favori ? 'Retire des favoris' : 'Ajoute aux favoris'}</button>
        </> : <h2 className="font-titre text-xl font-semibold">Aucune sélection</h2>)}
        {telephone && !ouvert && <button ref={placer} type="button" disabled={!pokemonChoisi || selectionLot !== null}
          className="min-h-11 bg-action px-4 py-2 text-action-texte hover:bg-action-survol disabled:text-texte-doux"
          onClick={() => {
            if (!pokemonChoisi) return;
            const message = storeJeu.getState().placerDansEquipe(pokemonChoisi.uid);
            signaler(message ? { message, echange } : null);
          }}>Placer dans l'équipe</button>}
        {telephone && pokemonChoisi && <button type="button" className="min-h-11 bg-surface-2 px-4 py-2 text-lien hover:bg-selection"
          onClick={event => ouvrirFiche(pokemonChoisi.uid, event.currentTarget)}>Ouvre la fiche</button>}
        {!telephone && fenetreObjet()}
      </aside>;
}

