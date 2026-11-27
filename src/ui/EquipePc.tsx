import type { DragEvent, HTMLAttributes, MouseEvent } from 'react';
import { dpsPc } from '../core/pc';
import { chargerPokemon, nomType } from '../core/pokemon';
import type { PokemonPossede } from '../core/sauvegarde';
import { SpriteEvolution } from './SpriteEvolution';
import { Image } from './Image';
import { formaterDps } from './nombres';
import { classeSprite, libelleOeuf, nomAffiche as nomDe, progressionOeuf, spriteAffiche } from './affichage-pokemon';
import { RepereTags } from './RepereMarque';
import { storeJeu, type AffichageJeu } from './store';
import type { useModeObjet } from './useModeObjet';

const catalogue = chargerPokemon();
type Props = Pick<AffichageJeu, 'equipe' | 'pc' | 'echange' | 'evolution'> &
  Pick<ReturnType<typeof useModeObjet>, 'mode' | 'objetAQuantite' | 'etatObjet' | 'classeObjet' | 'toucherAvecObjet'> & {
    mobile: boolean; telephone: boolean; selectionLot: Set<string> | null; glissable: boolean;
    cibleDepot(index: number): HTMLAttributes<HTMLElement>;
    glisser(uid: string | null): void; survoler(index: number | null): void;
    ouvrirMenu(pokemon: PokemonPossede): (event: MouseEvent<HTMLButtonElement>) => void;
    ouvrirFiche(uid: string, bouton: HTMLButtonElement): void;
    signaler(erreur: { message: string; echange: AffichageJeu['echange'] } | null): void;
  };

export function EquipePc({ mobile, telephone, equipe, pc, echange, evolution, mode, objetAQuantite, etatObjet, classeObjet, toucherAvecObjet, selectionLot, glissable, cibleDepot, glisser, survoler, ouvrirMenu, ouvrirFiche, signaler }: Props) {
  return Array.from({ length: 6 }, (_, index) => {
    const membre = equipe[index];
    const classe = mobile ? 'flex min-h-16 min-w-0 items-center gap-2 border border-bordure bg-surface text-left' : 'flex min-h-14 w-full items-center gap-2 bg-surface-2 text-left';
    if (!membre) return <div key={index} {...cibleDepot(index)} className={telephone ? classe : `${classe} pc-libre`}>
      {mobile && !echange && !mode
        ? <><span aria-hidden="true" className="w-full text-center text-texte-doux">—</span><span className="sr-only">Emplacement libre</span></>
        : <span className="p-2 text-texte-doux">Emplacement libre</span>}
    </div>;
    const { pokemon, dps } = membre;
    const entrant = echange ? pc.find(p => p.uid === echange.uid) : undefined;
    const ecart = entrant ? dpsPc(entrant) - dpsPc(pokemon) : null;
    const nom = nomDe(pokemon);
    const taille = mobile ? 'size-16' : 'size-14';
    const classeImage = `${taille} shrink-0 ${pokemon.shiny && !pokemon.oeuf ? 'halo-shiny' : ''} ${classeSprite(pokemon)}`;
    const contenu = <>
      {evolution?.uid === pokemon.uid
        ? <span className={`grid ${taille} shrink-0 max-w-full place-items-center overflow-hidden [&_img]:max-h-full [&_img]:max-w-full`}><SpriteEvolution ancien={spriteAffiche({ ...pokemon, numero: evolution.ancien })}
          nouveau={spriteAffiche({ ...pokemon, numero: evolution.nouveau })} nom={nom} actif shiny={pokemon.shiny} /></span>
        : <Image src={spriteAffiche(pokemon)} genre="sprite" alt="" className={classeImage} />}
      <span className={`grid min-w-0 gap-1 break-words${mobile && !echange && !mode ? ' sr-only' : ''}`}>
        <strong>{nom}<RepereTags pokemon={pokemon} /></strong><span>{pokemon.oeuf ? progressionOeuf(pokemon.oeuf) : `Niv. ${pokemon.niveau}`}</span>{!mobile && !pokemon.oeuf && <span>{formaterDps(dps)} DPS</span>}
        {entrant && ecart !== null && <>
          <span className={ecart < 0 ? 'text-erreur-base' : 'text-succes-base'}>{ecart < 0 ? '−' : '+'}{formaterDps(Math.abs(ecart))} DPS hors type</span>
          <span>Types : {pokemon.oeuf ? 'Œuf' : catalogue.parNumero(pokemon.numero).types.map(nomType).join(' / ')} → {entrant.oeuf ? 'Œuf' : catalogue.parNumero(entrant.numero).types.map(nomType).join(' / ')}</span>
        </>}
      </span>
    </>;
    const { valide } = etatObjet(pokemon);
    return <button key={index} type="button" data-uid={pokemon.uid} aria-label={pokemon.oeuf ? `${nom}, ${libelleOeuf(pokemon.oeuf)}` : `${nom}, niveau ${pokemon.niveau}`}
      disabled={objetAQuantite && !valide} {...cibleDepot(index)}
      {...(glissable ? {
        draggable: true,
        onDragStart: (event: DragEvent<HTMLElement>) => { event.dataTransfer.setData('text/plain', pokemon.uid); event.dataTransfer.effectAllowed = 'move'; glisser(pokemon.uid); },
        onDragEnd: () => { glisser(null); survoler(null); },
      } : {})}
      onContextMenu={ouvrirMenu(pokemon)}
      className={`${classe} ${!mode && !echange && typeof membre.evolution === 'number' ? 'pret-evoluer ' : ''}relative hover:bg-selection${glissable ? ' cursor-grab' : ''}${classeObjet(pokemon)}`}
      onClick={event => {
        if (selectionLot !== null) return;
        if (mode) { toucherAvecObjet(pokemon); return; }
        if (!echange) { ouvrirFiche(pokemon.uid, event.currentTarget); return; }
        const message = storeJeu.getState().echanger(echange.uid, pokemon.uid);
        signaler(message ? { message, echange } : null);
      }}>{contenu}</button>;
  });
}

