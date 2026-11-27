import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { useStore } from 'zustand';
import type { PokemonPossede } from '../core/sauvegarde';
import { MenuPokemon } from './MenuPokemon';
import { Sac as IconeSac } from './icones';
import { cheminSprite, precharger } from './precharger';
import { ouvrirSac } from './sacContexte';
import { useTelephone } from './useTelephone';
import { FichePokemon } from './FichePokemon';
import { EquipesEnregistrees } from './EquipesEnregistrees';
import { storeJeu } from './store';
import { notifier } from './pileNotifications';
import { useSelectionLot } from './useSelectionLot';
import { useModeObjet } from './useModeObjet';
import { EquipePc } from './EquipePc';
import { GrillePc } from './GrillePc';
import { useFiltresPc } from './useFiltresPc';
import { PanneauPc } from './PanneauPc';
import './PagePC.css';

export function PagePC({ retour, libelleRetour }: { retour?(): void; libelleRetour?: string }) {
  const telephone = useTelephone();
  const pc = useStore(storeJeu, etat => etat.pc);
  const accesPc = useStore(storeJeu, etat => etat.accesPc);
  const equipe = useStore(storeJeu, etat => etat.equipe);
  const echange = useStore(storeJeu, etat => etat.echange);
  const sac = useStore(storeJeu, etat => etat.sac);
  const evolution = useStore(storeJeu, etat => etat.evolution);
  const [menu, placerMenu] = useState<{ uid: string; x: number; y: number; carte: HTMLButtonElement } | null>(null);
  const [fiche, ouvrir] = useState<string | null>(null);
  const [ouvert, afficher] = useState(false);
  const [glisse, glisser] = useState<string | null>(null);
  const [survol, survoler] = useState<number | null>(null);
  const [erreur, signaler] = useState<{ message: string; echange: typeof echange } | null>(null);
  const glisseDepuisEquipe = glisse !== null && equipe.some(membre => membre?.pokemon.uid === glisse);
  const declencheur = useRef<HTMLButtonElement>(null);
  const panneau = useRef<HTMLElement>(null);
  const boutonSac = useRef<HTMLButtonElement>(null);
  const zoneEquipe = useRef<HTMLDivElement>(null);
  const filtres = useFiltresPc();
  const { liste, tri, recherche, actif, rechercher, filtrer, filtrerType } = filtres;
  const [choisi, choisir] = useState(() => liste[0]?.uid);
  const { selectionLot, selectionnerLot, confirmation, erreurLot, signalerLot, effectifs, automatiques, tousCoches, nombre, shiny, uidsEffectifs } = useSelectionLot(liste);
  const selection = liste.find(p => p.uid === choisi)?.uid ?? liste[0]?.uid;
  const pokemonChoisi = liste.find(p => p.uid === selection);

  useEffect(() => () => storeJeu.getState().annulerEchange(), []);

  useEffect(() => {
    for (const membre of equipe) {
      if (typeof membre?.evolution === 'number') void precharger([cheminSprite(membre.evolution, membre.pokemon.shiny)]);
    }
  }, [equipe]);

  // Le mode échange (message dans les notifications) place le focus sur « Annuler » ; à sa fin, le focus revient à l'action ou au titre.
  const placer = useRef<HTMLButtonElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const echangeAvant = useRef(echange);
  useEffect(() => {
    if (!echange && echangeAvant.current) {
      const cible = panneau.current?.getClientRects().length ? placer.current : null;
      (cible ?? titre.current)?.focus();
    }
    echangeAvant.current = echange;
  }, [echange]);

  function ouvrirFiche(uid: string, bouton: HTMLButtonElement) {
    declencheur.current = bouton;
    ouvrir(uid);
    afficher(true);
  }

  const { mode, objetAQuantite, etatObjet, classeObjet, toucherAvecObjet, fenetreObjet, bandeauObjet } = useModeObjet(telephone, zoneEquipe, boutonSac, titre);

  const ouvrirMenu = (pokemon: PokemonPossede) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (echange || mode || selectionLot !== null) return;
    placerMenu({ uid: pokemon.uid, x: event.clientX, y: event.clientY, carte: event.currentTarget });
  };
  const glissable = !telephone && selectionLot === null && !mode;

  // Glisser-déposer (PC seulement, toujours actif) : on glisse un Pokémon du PC sur une place de l'équipe.
  // Place occupée : échange ; place libre : il entre dans l'équipe.
  function deposer(index: number, event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const uid = event.dataTransfer.getData('text/plain') || glisse;
    survoler(null);
    glisser(null);
    if (!uid || !pc.some(p => p.uid === uid)) return;
    const membre = equipe[index];
    const message = membre ? storeJeu.getState().echanger(uid, membre.pokemon.uid) : storeJeu.getState().placerDansEquipe(uid);
    signaler(message ? { message, echange } : null);
  }
  const cibleDepot = (index: number) => glissable ? {
    onDragOver: (event: DragEvent<HTMLElement>) => { event.preventDefault(); survoler(index); },
    onDragLeave: () => survoler(null),
    onDrop: (event: DragEvent<HTMLElement>) => deposer(index, event),
    'data-depot': glisse && !glisseDepuisEquipe ? (survol === index ? 'actif' : 'possible') : undefined,
  } : {};
  // Sens inverse : on glisse un Pokémon de l'équipe sur la grille du PC (il en sort, sauf le dernier).
  function deposerSurPc(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const uid = event.dataTransfer.getData('text/plain') || glisse;
    survoler(null);
    glisser(null);
    if (!uid || !equipe.some(membre => membre?.pokemon.uid === uid)) return;
    notifier(storeJeu.getState().envoyerAuPc(uid));
  }
  const cibleGrille = glissable ? {
    onDragOver: (event: DragEvent<HTMLElement>) => { event.preventDefault(); survoler(-1); },
    onDragLeave: () => survoler(null),
    onDrop: deposerSurPc,
    'data-depot': glisseDepuisEquipe ? (survol === -1 ? 'actif' : 'possible') : undefined,
  } : {};

  const places = (mobile: boolean) => <EquipePc {...{ mobile, telephone, equipe, pc, echange, evolution, mode, objetAQuantite, etatObjet, classeObjet, toucherAvecObjet, selectionLot, glissable, cibleDepot, glisser, survoler, ouvrirMenu, ouvrirFiche, signaler }} />;

  return <section className={telephone ? 'mx-auto max-w-screen-xl text-base' : 'pc-pc text-base'}>
    {retour && telephone && <button type="button" aria-label={libelleRetour} className="mb-4 min-h-11 bg-surface-2 px-4 py-2 hover:bg-selection" onClick={retour}>Retour</button>}
    <h1 ref={titre} data-tuto="page-pc" tabIndex={-1} className="font-titre text-2xl font-semibold">PC de Léo</h1>
    <div className={telephone ? 'mt-2 flex items-center justify-between gap-4' : 'pc-compteur'}>
      {!telephone && <EquipesEnregistrees />}
      {accesPc.ouvert ? <p className="text-region-accent">{liste.length < pc.length ? `${liste.length} sur ${pc.length}` : pc.length} Pokémon</p> : <span />}
      {sac.acces.ouvert && selectionLot === null && <button ref={boutonSac} data-tuto="sac" type="button" aria-label="Sac" title="Sac" disabled={!!echange}
        className="cadre relative grid min-h-11 min-w-11 place-items-center bg-surface hover:bg-selection disabled:opacity-50" onClick={ouvrirSac}>
        <IconeSac />
        {sac.entrees.some(entree => entree.quantite > 0) && <span aria-hidden="true"
          className="absolute -right-2 -top-2 rounded-full bg-selection px-1 text-xs tabular-nums text-texte">
          {sac.entrees.reduce((total, entree) => total + entree.quantite, 0)}
        </span>}
      </button>}
    </div>
    {telephone && <EquipesEnregistrees />}
    {telephone && <div ref={zoneEquipe} role="group" aria-label="Équipe mobile" className="relative mt-4">
      <p>Ton équipe · {equipe.filter(Boolean).length} / 6</p><div className={`mt-2 grid gap-2 ${echange || mode ? 'grid-cols-2' : 'pc-miniatures grid-cols-6'}`}>{places(true)}</div>{fenetreObjet()}
    </div>}
    {erreur && erreur.echange === echange && <p role="alert" className="mt-4 text-erreur-base">{erreur.message}</p>}
    <div className={`mt-4 grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]${telephone ? '' : ' pc-corps'}`}>
      <div className={`grid min-w-0 gap-4${telephone ? '' : ' pc-liste'}`}>
        {!accesPc.ouvert ? <>{bandeauObjet}<p className="mt-4">{accesPc.raison}</p></> : <>
        {filtres.barre(telephone, selectionLot, mode, selectionnerLot, glisser, survoler)}
        {bandeauObjet}
        {selectionLot !== null && <div className="bandeau-choix flex flex-wrap items-center gap-2 p-4">
          <p role="status">{nombre === 0 ? 'Aucun Pokémon sélectionné' : `${nombre} Pokémon sélectionné${nombre > 1 ? 's' : ''}`}</p>
          <p>Favoris exclus. Shiny exclus de la sélection automatique.</p>
          <button type="button" className="min-h-11 bg-surface-2 px-3" onClick={() => selectionnerLot(tousCoches ? new Set() : new Set(automatiques.map(p => p.uid)))}>{tousCoches ? 'Tout désélectionner' : 'Tout sélectionner'}</button>
          <button type="button" className="min-h-11 bg-surface-2 px-3" onClick={() => selectionnerLot(new Set(automatiques.filter(p => !selectionLot.has(p.uid)).map(p => p.uid)))}>Inverser</button>
          <button type="button" className="min-h-11 bg-surface-2 px-3 text-erreur-base" disabled={!nombre} aria-describedby={!nombre ? 'selection-vide' : undefined} onClick={() => { signalerLot(null); confirmation.current?.showModal(); }}>Relâcher la sélection</button>
          {!nombre && <p id="selection-vide">Sélectionne au moins un Pokémon non favori.</p>}
          <button type="button" className="min-h-11 bg-surface-2 px-3" onClick={() => { confirmation.current?.close(); selectionnerLot(null); }}>Annuler</button>
        </div>}
        {(recherche || actif) && <button type="button" className="min-h-11 bg-surface-2 px-3" onClick={() => { rechercher(''); filtrer('tous'); filtrerType(''); }}>Effacer la recherche et les filtres</button>}
        <GrillePc {...{ pc, liste, recherche, actif, cibleGrille, telephone, etatObjet, objetAQuantite, ouvrirMenu, selectionLot, uidsEffectifs, selection, glissable, glisser, survoler, classeObjet, selectionnerLot, mode, toucherAvecObjet, choisir, panneau, ouvrirFiche, evolution, tri }} />
        </>}
      </div>
      <PanneauPc {...{ panneau, telephone, equipe, places, pokemonChoisi, ouvert, placer, selectionLot, ouvrirFiche, signaler, echange, fenetreObjet }} />
      </div>
    {!mode && !echange && menu && <MenuPokemon x={menu.x} y={menu.y} declencheur={menu.carte} fermer={() => placerMenu(null)}
      retirerObjet={[...equipe.map(membre => membre?.pokemon), ...pc].find(p => p?.uid === menu.uid)?.pierreEternelle
        ? () => notifier(storeJeu.getState().retirerStase(menu.uid)) : undefined}
      resumer={() => { choisir(menu.uid); ouvrirFiche(menu.uid, menu.carte); }} />}
    {fiche !== null && <FichePokemon uid={fiche} ouvert={ouvert} fermer={() => afficher(false)} declencheur={declencheur} />}
    {selectionLot !== null && <dialog ref={confirmation} aria-labelledby="titre-relacher-lot" className="fiche-pokemon cadre w-full max-w-xl bg-surface p-4 text-base text-texte lg:p-8">
      <h2 id="titre-relacher-lot">Relâcher {nombre} Pokémon ?</h2>
      {shiny > 0 && <p>Attention : {shiny} shiny en {shiny === 1 ? 'fait partie' : 'font partie'}.</p>}
      <p>Ils partent pour toujours.</p>
      {erreurLot && <p role="alert">{erreurLot}</p>}
      <button type="button" autoFocus className="min-h-11 bg-surface-2 px-3" onClick={() => confirmation.current?.close()}>Annuler</button>
      <button type="button" className="min-h-11 bg-action px-3 text-action-texte" onClick={() => {
        const raison = storeJeu.getState().relacherLot(effectifs.map(p => p.uid));
        if (raison) { signalerLot(raison); return; }
        confirmation.current?.close(); selectionnerLot(null);
        notifier(`${nombre} Pokémon relâché${nombre > 1 ? 's' : ''}.`);
        titre.current?.focus();
      }}>Relâche définitivement</button>
    </dialog>}
  </section>;
}
