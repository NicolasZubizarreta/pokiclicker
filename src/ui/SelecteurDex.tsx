import { useStore } from 'zustand';
import { useState } from 'react';
import { chargerPokemon } from '../core/pokemon';
import { etatPokedex, pokedexDeKanto } from '../core/pokedex';
import { storeJeu } from './store';
import { IconeShiny } from './IconeShiny';
import { RepereMarque } from './RepereMarque';

export type CleDex = 'pokedex' | 'shiny' | 'oeuf' | 'oeufShiny';
const libelles: Record<CleDex, string> = { pokedex: 'Pokédex', shiny: 'Shiny', oeuf: 'Œuf', oeufShiny: 'Œuf shiny' };
const catalogue = chargerPokemon();
const normaliser = (texte: string) => texte.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();

export function useFiltreDex(total: number, captures: ReadonlySet<number>, vus: ReadonlySet<number>) {
  const [saisie, saisir] = useState('');
  const [filtre, filtrer] = useState('tous');
  const [dex, definirDex] = useState<CleDex>('pokedex');
  const listes = useListesDex();
  const obtenus = listes[dex].captures;
  const recherche = normaliser(saisie);
  const numeroRecherche = /^(?:#|n°|n)?\s*(\d+)$/.exec(recherche);
  const numeros = Array.from({ length: total }, (_, i) => i + 1).filter(n =>
    !(filtre === 'obtenus' && !obtenus.has(n) || filtre === 'manquants' && obtenus.has(n)) &&
    (!recherche || (numeroRecherche ? n === Number(numeroRecherche[1]) : etatPokedex(n, captures, vus) !== 'inconnu' && normaliser(catalogue.parNumero(n).nom).includes(recherche))));
  const choisirDex = (cle: CleDex) => { definirDex(cle); filtrer('tous'); };
  return { saisie, saisir, filtre, filtrer, dex, choisirDex, listes, recherche, numeros };
}

export function donneesCaseDex(numero: number, dex: CleDex, listes: ReturnType<typeof useListesDex>, captures: ReadonlySet<number>, vus: ReadonlySet<number>) {
  const etat = etatDansDex(numero, listes[dex].captures, captures, vus);
  return { etat, shiny: dex === 'pokedex' && listes.shiny.captures.has(numero),
    eclos: dex === 'pokedex' && listes.oeuf.captures.has(numero), capture: etat === 'capture',
    nom: etat !== 'inconnu' ? catalogue.parNumero(numero).nom : '???' } as const;
}

export function useFicheDex(numero: number, etat: ReturnType<typeof etatPokedex>) {
  const equipe = useStore(storeJeu, e => e.equipe);
  const pc = useStore(storeJeu, e => e.pc);
  const espece = catalogue.parNumero(numero);
  const capture = etat === 'capture';
  return { espece, capture, nom: etat !== 'inconnu' ? espece.nom : '???',
    silhouette: capture ? '' : etat === 'vu' ? 'grayscale opacity-60' : 'brightness-0 opacity-50',
    emplacement: equipe.some(c => c?.pokemon.numero === numero) ? 'Dans ton équipe' : pc.some(p => p.numero === numero) ? 'Rangé dans ton PC' : 'Enregistré au Pokédex' };
}
export function useListesDex() {
  const pokedex = useStore(storeJeu, e => e.pokedex);
  const shiny = useStore(storeJeu, e => e.especesShiny);
  const oeuf = useStore(storeJeu, e => e.pension.especesEcloses);
  const oeufShiny = useStore(storeJeu, e => e.pension.especesEclosesShiny);
  return { pokedex: pokedexDeKanto(pokedex, catalogue), shiny: pokedexDeKanto(shiny, catalogue),
    oeuf: pokedexDeKanto(oeuf, catalogue), oeufShiny: pokedexDeKanto(oeufShiny, catalogue) };
}
export function BoutonsDex({ listes, dex, choisir }: { listes: ReturnType<typeof useListesDex>; dex: CleDex; choisir(dex: CleDex): void }) {
  return <div role="group" aria-label="Choisir le dex" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {(Object.keys(libelles) as CleDex[]).map(cle => <button key={cle} type="button" aria-pressed={dex === cle}
      onClick={() => choisir(cle)} className="plaque min-h-11 px-3 aria-pressed:bg-selection">
      {libelles[cle]} {listes[cle].nombre} / {listes[cle].total}
    </button>)}
  </div>;
}
export function FiltreDex({ dex, filtre, filtrer, feminin = false }: { dex: CleDex; filtre: string; filtrer(filtre: string): void; feminin?: boolean }) {
  return <label>Afficher<div><select value={filtre} onChange={e => filtrer(e.target.value)}
    className="min-h-12 w-full border border-bordure bg-fond px-3 font-bold text-texte">
    <option value="tous">{feminin ? 'Toutes' : 'Tous'}</option>
    <option value="obtenus">{dex === 'pokedex' ? feminin ? 'Capturées' : 'Capturés' : feminin ? 'Obtenues' : 'Obtenus'}</option>
    <option value="manquants">À trouver</option>
  </select></div></label>;
}
export function etatDansDex(numero: number, obtenus: ReadonlySet<number>, captures: ReadonlySet<number>, vus: ReadonlySet<number>) {
  return obtenus.has(numero) ? 'capture' : etatPokedex(numero, captures, vus) === 'inconnu' ? 'inconnu' : 'vu';
}
export function TagsDex({ shiny, eclos }: { shiny: boolean; eclos: boolean }) {
  return <span className="absolute right-1 top-1 flex items-center gap-1">
    {shiny && eclos ? <RepereMarque shiny /> : <>{shiny && <IconeShiny decoratif={false} />}{eclos && <RepereMarque />}</>}
  </span>;
}
export function libelleCaseDex(nom: string, numero: number, etat: ReturnType<typeof etatDansDex>, dex: CleDex, shiny: boolean, eclos: boolean) {
  const action = dex === 'pokedex' ? 'capturé' : 'obtenu';
  return (etat === 'capture' ? `${nom}, numéro ${numero}, déjà ${action}` : etat === 'vu' ? `${nom}, numéro ${numero}, vu, pas encore ${action}` : `Pokémon inconnu, numéro ${numero}`)
    + (shiny ? ', chromatique' : '') + (eclos ? ', éclos' : '');
}
