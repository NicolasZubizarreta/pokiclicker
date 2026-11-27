import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { filtrerParAttributs, filtrerPc, trierPc, type FiltrePc, type TriPc } from '../core/pc';
import { chargerPokemon, nomType } from '../core/pokemon';
import { creerStockageLocal } from './stockage-local';
import type { PokemonPossede } from '../core/sauvegarde';
import { nomAffiche as nomDe } from './affichage-pokemon';
import { ListeDeroulante } from './ListeDeroulante';
import { storeJeu } from './store';
import { notifier } from './pileNotifications';
import type { useModeObjet } from './useModeObjet';

const catalogue = chargerPokemon();
const typesPc = [...new Set(catalogue.liste.flatMap(p => p.types))];
const stockagePc = creerStockageLocal();
const clePreferencesPc = 'pokiclicker:preferences-pc';
function lirePreferencesPc(): { tri: TriPc; filtre: FiltrePc; type: string } {
  try {
    const p = JSON.parse(stockagePc.lire(clePreferencesPc) ?? '{}');
    return { tri: optionsTri.some(([cle]) => cle === p?.tri) ? p.tri : 'dps',
      filtre: optionsFiltre.some(([cle]) => cle === p?.filtre) ? p.filtre : 'tous', type: typesPc.includes(p?.type) ? p.type : '' };
  } catch { return { tri: 'dps', filtre: 'tous', type: '' }; }
}
const nomEspece = (pokemon: PokemonPossede) => pokemon.oeuf ? nomDe(pokemon) : catalogue.parNumero(pokemon.numero).nom;

const optionsTri: [TriPc, string][] = [['dps', 'DPS'], ['numero', 'Numéro du Pokédex'], ['nom', 'Nom, de A à Z'], ['niveau', 'Niveau'], ['favori', "Favoris d'abord"], ['shiny', "Shiny d'abord"]];
const optionsFiltre: [FiltrePc, string][] = [['tous', 'Tous'], ['favori', 'Favoris'], ['shiny', 'Shiny'], ['oeuf', 'Œufs'], ['evolution', 'Évolution à découvrir']];

export function useFiltresPc() {
  const pc = useStore(storeJeu, etat => etat.pc);
  const [preferences] = useState(lirePreferencesPc);
  const [tri, trier] = useState<TriPc>(preferences.tri);
  const [type, filtrerType] = useState(preferences.type);
  const [filtresOuverts, ouvrirFiltres] = useState(false);
  const [recherche, rechercher] = useState('');
  const [filtre, filtrer] = useState<FiltrePc>(preferences.filtre);
  useEffect(() => {
    try { stockagePc.ecrire(clePreferencesPc, JSON.stringify({ tri, filtre, type })); }
    catch { notifier('Tes filtres restent disponibles jusqu’à la fermeture de ce PC. Le stockage local est bloqué.'); }
  }, [tri, filtre, type]);
  const pokedex = useStore(storeJeu, etat => etat.pokedex);
  const actif = filtre !== 'tous' || type !== '';
  const liste = useMemo(() => trierPc(filtrerParAttributs(filtrerPc(pc, recherche, nomDe, nomEspece), filtre, new Set(pokedex)).filter(p => !type || !p.oeuf && catalogue.parNumero(p.numero).types.includes(type)), tri, nomDe), [pc, tri, recherche, filtre, type, pokedex]);
  function barre(telephone: boolean, selectionLot: Set<string> | null, mode: ReturnType<typeof useModeObjet>['mode'], selectionnerLot: (selection: Set<string>) => void, glisser: (uid: string | null) => void, survoler: (index: number | null) => void) {
    return <div className={telephone ? 'pc-outils-mobile' : 'pc-barre'}>
          {telephone && <button type="button" aria-expanded={filtresOuverts} aria-controls="options-pc" className="min-h-11 bg-surface-2 px-3" onClick={() => ouvrirFiltres(!filtresOuverts)}>Filtres{actif ? ' actifs' : ''}</button>}
          <div id="options-pc" className={telephone ? (filtresOuverts ? 'pc-options-mobile' : 'hidden') : 'contents'}>
          <div className={!telephone ? 'pc-tri' : undefined}>
            <ListeDeroulante<TriPc> id="tri-pc" libelle="Trie par" valeur={tri} options={optionsTri} changer={trier} compacte={!telephone} />
          </div>
          <ListeDeroulante id="type-pc" libelle="Type" valeur={type} options={[[ '', 'Tous les types' ], ...typesPc.map(t => [t, nomType(t)] as [string, string])]} changer={filtrerType} compacte={!telephone} />
          </div>
          <div className={!telephone ? 'pc-filtre' : undefined}>
            <ListeDeroulante<FiltrePc> id="filtre-pc" libelle="Filtre" valeur={filtre} options={optionsFiltre} changer={filtrer} compacte={!telephone} />
          </div>
          <div className={`grid min-w-0 gap-2${telephone ? '' : ' pc-recherche'}`}>
            <label htmlFor="recherche-pc">Nom ou numéro{!telephone && <> <kbd aria-hidden="true">/</kbd></>}</label>
            <input id="recherche-pc" type="search" aria-label={!telephone ? 'Nom ou numéro' : undefined} value={recherche} onChange={event => rechercher(event.target.value)}
              className="min-h-11 min-w-0 w-full border border-bordure bg-surface px-4 py-2 text-texte" />
          </div>
          {pc.length > 0 && selectionLot === null && !mode && (!telephone || filtresOuverts) && <button type="button" className="min-h-11 bg-surface-2 px-3 text-erreur-base" onClick={() => {
            selectionnerLot(new Set()); glisser(null); survoler(null); storeJeu.getState().annulerEchange();
          }}>Relâcher</button>}
        </div>;
  }
  return { liste, tri, recherche, actif, rechercher, filtrer, filtrerType, barre };
}

