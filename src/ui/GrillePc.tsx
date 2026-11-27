import type { DragEvent, HTMLAttributes, MouseEvent, RefObject } from 'react';
import { dpsPc, type TriPc } from '../core/pc';
import { chargerPokemon, nomType } from '../core/pokemon';
import type { PokemonPossede } from '../core/sauvegarde';
import { SpriteEvolution } from './SpriteEvolution';
import { IconeSexe } from './IconeSexe';
import { Image } from './Image';
import { formaterDps } from './nombres';
import { classeSprite, libelleOeuf, nomAffiche as nomDe, progressionOeuf, spriteAffiche } from './affichage-pokemon';
import { RepereTags } from './RepereMarque';
import type { AffichageJeu } from './store';
import type { useModeObjet } from './useModeObjet';

const catalogue = chargerPokemon();
type Props = Pick<AffichageJeu, 'pc' | 'evolution'> &
  Pick<ReturnType<typeof useModeObjet>, 'mode' | 'objetAQuantite' | 'etatObjet' | 'classeObjet' | 'toucherAvecObjet'> & {
    liste: PokemonPossede[]; recherche: string; actif: boolean; telephone: boolean; tri: TriPc;
    cibleGrille: HTMLAttributes<HTMLElement>; selectionLot: Set<string> | null; uidsEffectifs: Set<string>;
    selection: string | undefined; glissable: boolean; panneau: RefObject<HTMLElement | null>;
    glisser(uid: string | null): void; survoler(index: number | null): void;
    ouvrirMenu(pokemon: PokemonPossede): (event: MouseEvent<HTMLButtonElement>) => void;
    ouvrirFiche(uid: string, bouton: HTMLButtonElement): void;
    selectionnerLot(selection: Set<string>): void; choisir(uid: string): void;
  };

export function GrillePc({ pc, liste, recherche, actif, cibleGrille, telephone, etatObjet, objetAQuantite, ouvrirMenu, selectionLot, uidsEffectifs, selection, glissable, glisser, survoler, classeObjet, selectionnerLot, mode, toucherAvecObjet, choisir, panneau, ouvrirFiche, evolution, tri }: Props) {
  return pc.length === 0 ? <p {...cibleGrille}>Ton PC est vide. Capture des Pokémon pour les ranger ici.</p>
          : liste.length === 0 ? <p role="status" {...cibleGrille}>{!recherche && actif ? 'Aucun Pokémon ne correspond à ces filtres.' : `Aucun Pokémon ne correspond à « ${recherche} ».`}</p>
            : <ul {...cibleGrille} className={telephone ? 'grid min-w-0 auto-rows-fr grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(calc(var(--spacing)*36),1fr))] gap-4' : 'pc-grille cadre'}>
              {liste.map(pokemon => {
                const nom = nomDe(pokemon);
                const { valide } = etatObjet(pokemon);
                return <li key={pokemon.uid} className="min-w-0">
                  <button type="button" data-uid={pokemon.uid} disabled={objetAQuantite && !valide} onContextMenu={ouvrirMenu(pokemon)} aria-label={pokemon.oeuf ? `${nom}, ${libelleOeuf(pokemon.oeuf)}` : `${nom}, niveau ${pokemon.niveau}`} aria-pressed={selectionLot !== null ? uidsEffectifs.has(pokemon.uid) : selection === pokemon.uid}
                    aria-disabled={selectionLot !== null && pokemon.favori ? true : undefined}
                    {...(glissable ? {
                      draggable: true,
                      onDragStart: (event: DragEvent<HTMLElement>) => { event.dataTransfer.setData('text/plain', pokemon.uid); event.dataTransfer.effectAllowed = 'move'; glisser(pokemon.uid); },
                      onDragEnd: () => { glisser(null); survoler(null); },
                    } : {})}
                    className={`${glissable ? 'cursor-grab ' : ''}cadre relative flex overflow-hidden h-full min-h-11 w-full items-center gap-2 p-2 text-left lg:grid lg:grid-rows-[auto_1fr_auto] lg:justify-items-center lg:p-4 lg:text-center hover:bg-selection ${(selectionLot !== null ? uidsEffectifs.has(pokemon.uid) : selection === pokemon.uid) ? 'bg-selection' : 'bg-surface'}${classeObjet(pokemon)}`}
                    onClick={event => {
                      if (selectionLot !== null) {
                        if (pokemon.favori) return;
                        const prochaine = new Set(selectionLot);
                        if (prochaine.has(pokemon.uid)) prochaine.delete(pokemon.uid); else prochaine.add(pokemon.uid);
                        selectionnerLot(prochaine);
                        return;
                      }
                      if (mode) { toucherAvecObjet(pokemon); return; }
                      choisir(pokemon.uid);
                      if (!telephone || !panneau.current?.getClientRects().length) ouvrirFiche(pokemon.uid, event.currentTarget);
                    }}>
                    <span className="relative isolate grid size-12 shrink-0 max-w-full overflow-hidden place-items-center lg:size-24">
                      {telephone && <span aria-hidden="true" className="socle absolute bottom-2 -z-10 hidden h-4 w-20 bg-region-socle lg:block" />}
                      {evolution?.uid === pokemon.uid
                        ? <SpriteEvolution ancien={spriteAffiche({ ...pokemon, numero: evolution.ancien })}
                          nouveau={spriteAffiche({ ...pokemon, numero: evolution.nouveau })} nom={nom} actif shiny={pokemon.shiny} />
                        : <Image src={spriteAffiche(pokemon)} genre="sprite" alt="" className={`size-12 lg:size-24 max-h-full max-w-full ${pokemon.shiny && !pokemon.oeuf ? 'halo-shiny' : ''} ${classeSprite(pokemon)}`} />}
                    </span>
                    <span className="grid min-w-0 gap-1 lg:contents"><strong className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1 lg:justify-center">
                      <span className="min-w-0 break-words">{nom}</span><RepereTags pokemon={pokemon} decoratif={false} />
                      {!pokemon.oeuf && (pokemon.sexe === 'femelle' || pokemon.sexe === 'male') && <IconeSexe sexe={pokemon.sexe} className="size-4" />}
                      {pokemon.favori && <><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5 shrink-0 fill-current text-lien">
                        <path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z" />
                      </svg><span className="sr-only">Favori</span></>}
                    </strong>
                    {(!telephone || tri === 'dps') && !pokemon.oeuf && <span className="whitespace-nowrap text-region-accent font-bold">{formaterDps(dpsPc(pokemon))} DPS</span>}
                    {!pokemon.oeuf && <span className="flex flex-wrap gap-1">{catalogue.parNumero(pokemon.numero).types.map(t => <span key={t} className={`pastille-type pastille-type-${t} px-1`}>{nomType(t)}</span>)}</span>}
                    {pokemon.oeuf ? <span>{progressionOeuf(pokemon.oeuf)}</span>
                      : <span className={telephone ? 'grid text-sm text-texte-doux' : 'text-sm text-texte-doux'}><span>N° {pokemon.numero}</span>{!telephone && ' · '}<span>Niv. {pokemon.niveau}</span></span>}{selectionLot !== null && (pokemon.favori ? <><svg aria-hidden="true" viewBox="0 0 24 24" className="absolute bottom-2 right-2 size-5" fill="none" stroke="currentColor"><rect x="5" y="10" width="14" height="11" /><path d="M8 10V6a4 4 0 0 1 8 0v4" /></svg><span className="sr-only">Favori verrouillé</span></> : selectionLot.has(pokemon.uid) && <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute bottom-2 right-2 size-5" fill="none" stroke="currentColor"><path d="m4 12 5 5L20 6" /></svg>)}</span>
                  </button>
                </li>;
              })}
            </ul>;
}

