import { useEffect, useRef, useState, type CSSProperties } from 'react';
import piedsSprites from './pieds-sprites.json';
import { useStore } from 'zustand';
import { chargerPokemon } from '../core/pokemon';
import { routeRonflex } from '../core/evenements-kanto';
import { multiplicateurChaine } from '../core/chaines';
import { ECLAT, SECOUSSE } from './animations';
import { rejouer } from './rejouer';
import { BarrePv } from './BarrePv';
import { BarreTemps } from './BarreTemps';
import { IconeShiny } from './IconeShiny';
import { PastilleCapture } from './icones';
import { DegatsFlottants } from './DegatsFlottants';
import { GainsFlottants } from './GainsFlottants';
import { ScenesBourgPalette } from './ScenesBourgPalette';
import { SceneRonflex } from './SceneRonflex';
import { kanto } from '../core/regions';
import { Image, imageConnue } from './Image';
import { cheminDecor, cheminSprite, precharger, prechargerZone } from './precharger';
import { ObjectifPermanent } from './ObjectifPermanent';
import type { Page } from './Navigation';
import { PastillesEffets } from './PastillesEffets';
import { FenetreRadar } from './FenetreRadar';
import { entreesRadar } from './store-objets';
import type { StoreJeu } from './store';
import { useTelephone } from './useTelephone';
import { couleursAvantage, libelleMultiplicateur, moyenneAvantage, nature } from './avantage-type';
import { useAlerteArret } from './useAlerteArret';
import { attributsSkin, useSkin } from './skins';
import { PluieBalles } from './PluieBalles';
import { JaugeCadence } from './JaugeCadence';

const catalogue = chargerPokemon();
/** Les sprites font 96 lignes ; `pieds-sprites.json` donne, par numéro, les lignes vides sous les pieds (mesurées sur les images).
 *  Le cadre est descendu de cette part pour que les pieds touchent le bas du conteneur, au centre du cercle (téléphone). */
const piedsSprite = (numero: number) => ({ '--pieds': `${(piedsSprites[numero - 1] ?? 0) / 96 * 100}%` }) as CSSProperties;

export function SceneCombat({ store, ouvrirPension, aller }: { store: StoreJeu; ouvrirPension(): void; aller?: (page: Page) => void }) {
  const secousse = useRef<HTMLDivElement>(null);
  const attaquer = () => {
    if (!store.getState().attaquer()) return;
    const element = secousse.current;
    // Secousse et éclat de la V1 par l'API d'animation (composition hors du fil principal) ;
    // un changement de classe CSS à chaque appui coûtait plus de 400 tâches longues par minute.
    if (typeof element?.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    rejouer(element, SECOUSSE);
    // Seul l'éclat du sprite affiché (selon le point de rupture) est animé.
    const grand = window.matchMedia?.('(min-width: 1024px)').matches ?? false;
    const eclat = element.querySelectorAll('.eclat-touche')[grand ? 1 : 0];
    if (eclat) rejouer(eclat, ECLAT);
  };
  const lieu = useStore(store, etat => etat.lieu);
  const zone = useStore(store, etat => etat.zone);
  const ennemi = useStore(store, etat => etat.ennemi);
  const commande = useStore(store, etat => etat.evenement);
  const objetsCles = useStore(store, etat => etat.objetsCles);
  const reussirSouffle = useStore(store, etat => etat.reussirSouffle);
  const nomAdversaire = useStore(store, etat => etat.nomAdversaire);
  const minuteur = useStore(store, etat => etat.minuteur);
  const enRecherche = useStore(store, etat => etat.enRecherche);
  const cache = useStore(store, etat => etat.cache);
  const banniere = useStore(store, etat => etat.banniere);
  useAlerteArret(zone && ennemi ? banniere : null);
  const avantage = useStore(store, etat => moyenneAvantage(etat.equipe));
  const accesPension = useStore(store, etat => etat.pension.acces);
  const blue = useStore(store, etat => etat.blue);
  const chen = useStore(store, etat => etat.chen);
  const skinFond = attributsSkin(useSkin('fond-scene', store));
  const skinCapture = attributsSkin(useSkin('effet-capture', store));
  const captureEnCours = useStore(store, etat => etat.capture.enCours);
  const radar = useStore(store, etat => etat.radar);
  const [declencheurRadar, ouvrirRadar] = useState<HTMLButtonElement | null>(null);
  const telephone = useTelephone();
  const effets = useStore(store, etat => etat.effets);
  const pokedex = useStore(store, etat => etat.pokedex);
  const chaine = useStore(store, etat => etat.suivi.chaine);
  const facteurChaine = chaine ? multiplicateurChaine(chaine.longueur) : 1;
  const numeroEnnemi = ennemi?.numero;
  const shinyEnnemi = ennemi?.shiny;
  useEffect(() => {
    if (zone) void prechargerZone(zone);
    if (lieu && imageConnue(cheminDecor(lieu))) void precharger([cheminDecor(lieu)]);
  }, [zone, lieu]);
  useEffect(() => {
    if (numeroEnnemi !== undefined) void precharger([cheminSprite(numeroEnnemi, shinyEnnemi)]);
  }, [numeroEnnemi, shinyEnnemi]);
  // Bourg Palette et le labo (retour de Chen) : scène carrée entière, jamais rognée, avec ses zones cliquables.
  // Le labo clignote sur sa « Sortie » (V1 : visitedLab && !hasExitedLab) et y ramène le joueur à Bourg Palette.
  const auLabo = lieu?.id === 'kanto.labo' && !zone && !ennemi;
  if (lieu && ((lieu.id === kanto.depart && !ennemi) || auLabo)) {
    const scenes = <ScenesBourgPalette key={lieu.id} accesPension={accesPension} quandPension={ouvrirPension} remplir={!telephone}
      blue={blue} quandBlue={() => store.getState().defierBlue()}
      chen={chen} quandRejouer={() => store.getState().rejouerDefiChen()}
      sceneInitiale={auLabo ? lieu.id : undefined} sortieLaboClignote={auLabo}
      quandScene={auLabo ? id => { if (id === kanto.depart) store.getState().allerVers(id); } : undefined} />;
    const message = 'message' in lieu && lieu.message ? lieu.message : null;
    // PC : la scène remplit toute la zone de gauche (le message devient un texte pour lecteurs d'écran, « Suivant » est dans la ligne de zone).
    if (!telephone) return <div className="scene-limitee scene-depart relative bg-surface-2">{scenes}{message && <p className="sr-only">{message}</p>}</div>;
    return <div className="scene-limitee scene-depart relative grid bg-surface-2">
      <div className="min-h-0 [&_section>p:not([role])]:sr-only">{scenes}</div>
      {message && <p className="bg-surface p-2">{message}</p>}
    </div>;
  }
  if (lieu?.id === routeRonflex && !ennemi) return <SceneRonflex decor={cheminDecor(lieu)}
    commande={commande} possedeFlute={objetsCles.includes('pokeflute')} reussirSouffle={reussirSouffle} />;
  if (!zone && !ennemi && lieu) return <section aria-label={lieu.nom}
    className="scene-limitee relative isolate flex h-76 items-end bg-surface-2 p-4 lg:col-span-3 lg:aspect-video lg:h-auto">
    {imageConnue(cheminDecor(lieu)) && <Image src={cheminDecor(lieu)} genre="decor" alt="" couvrir className="absolute inset-0 -z-10 size-full" />}
    {'message' in lieu && lieu.message && <p className="cadre bg-surface/82 p-3">{lieu.message}</p>}
  </section>;
  if (!zone || !ennemi) return null;
  const nom = nomAdversaire ?? catalogue.parNumero(ennemi.numero).nom;
  return <section aria-label={enRecherche ? 'Combat contre un Pokémon en approche' : `Combat contre ${nom}`} className="scene-limitee relative isolate h-76 bg-surface-2 lg:col-span-3 lg:aspect-video lg:h-auto">
    <PluieBalles store={store} />
    <JaugeCadence store={store} />
    <Image src={cheminDecor(zone)} genre="decor" alt="" couvrir className="absolute inset-0 -z-10 size-full" />
    {skinFond.className && <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${skinFond.className}`} style={skinFond.style} />}
    <ObjectifPermanent store={store} aller={aller} />
    <div aria-hidden={cache} className={`pointer-events-none cadre absolute top-4 left-4 z-10 w-3/5 bg-surface/82 p-3 ${cache ? 'opacity-0' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="font-titre text-xl">{nom}{nomAdversaire === null && pokedex.includes(ennemi.numero) && <PastilleCapture />} {ennemi.shiny && <IconeShiny />}{ennemi.boss && nomAdversaire === null ? <> <abbr title="Boss de zone : il a plus de PV.">(Géant)</abbr></> : ''}</h2><span>Niv. {ennemi.niveau}</span>
      </div>
      {ennemi.shiny && <p>Chromatique</p>}
      {!cache && avantage !== null && <p className={`text-sm tabular-nums ${couleursAvantage[nature(avantage)]}`}>Tes Pokémon font {libelleMultiplicateur(avantage)} en moyenne</p>}
      {!cache && !ennemi.boss && chaine && chaine.longueur >= 2 && chaine.numero === ennemi.numero
        && <p className="text-sm tabular-nums">Chaîne de {chaine.longueur}{facteurChaine > 1 ? ` : chance chromatique ×${String(facteurChaine).replace('.', ',')}` : ''}</p>}
      {ennemi.boss && <p className="text-sm text-texte-doux">Boss : non capturable</p>}
      <BarrePv tuto="pv-ennemi" key={`${ennemi.numero}-${ennemi.niveau}-${ennemi.boss}`} pv={ennemi.pv} maximum={ennemi.pvMax} nom={nom} />
      {telephone && effets.length > 0 && <PastillesEffets effets={effets} />}
      {minuteur && <BarreTemps restantMs={minuteur.restantMs} totalMs={minuteur.totalMs} />}
    </div>
    <div aria-hidden={cache} className={`pointer-events-none absolute right-1 bottom-30 flex will-change-transform size-48 max-lg:w-32 items-end lg:right-2 justify-center lg:bottom-8 lg:size-72 ${cache ? 'opacity-0' : ''}`}>
      <div aria-hidden="true" className="socle absolute -bottom-5 h-10 w-28 bg-region-socle lg:bottom-16 lg:h-16 lg:w-3/4" />
      <div className={captureEnCours ? '' : 'motion-safe:flottement'}>
        <div ref={secousse}>
          {[['block size-32 max-lg:translate-y-(--pieds) lg:hidden', 128], ['hidden size-72 lg:block', 288]].map(([taille, largeur]) => <span key={largeur} style={captureEnCours ? { ...piedsSprite(ennemi.numero), ...skinCapture.style } : piedsSprite(ennemi.numero)} className={`relative ${taille}`}>
            <Image src={cheminSprite(ennemi.numero, ennemi.shiny)} genre="sprite" alt={nom} largeurDisponible={largeur as number}
              className={`relative size-full max-w-none ${captureEnCours ? `capture-en-cours ${skinCapture.className}` : ''} ${ennemi.shiny ? 'halo-shiny' : ''}`} />
            <Image src={cheminSprite(ennemi.numero, ennemi.shiny)} genre="sprite" alt="" largeurDisponible={largeur as number}
              className="eclat-touche will-change-[opacity] absolute inset-0 size-full max-w-none" />
          </span>)}
        </div>
      </div>
    </div>
    {enRecherche && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="contour-texte p-2 text-neutre-50 motion-safe:animate-pulse">Recherche en cours…</span>
    </div>}
    {banniere !== null && <div aria-hidden="true"
      className="pointer-events-none cadre absolute inset-x-4 top-20 z-20 bg-alerte-base p-2 text-center text-texte-inverse">{banniere}</div>}
    <button data-tuto="ennemi" data-raccourci="attaquer" type="button" aria-label={enRecherche ? 'Attaquer (recherche en cours)' : `Attaquer ${nom}`}
      className="cible-combat cadre absolute inset-0 z-10 touch-manipulation select-none"
      onContextMenu={event => event.preventDefault()}
      onPointerDown={event => { if (event.button === 0) attaquer(); }}
      onClick={event => { if (event.detail === 0) attaquer(); }} />
    <DegatsFlottants store={store} />
    <GainsFlottants store={store} />
    {/* La capture (avec Fauchage) et les actions sont sous la scène (CommandesCombat) ; le Poké-Radar reste dans la scène. */}
    {radar && <button data-tuto="radar" data-raccourci="radar" type="button" aria-label="Poké-Radar" disabled={zone.type === 'ligue'}
      title={zone.type === 'ligue' ? 'Inutile à la Ligue : il n’y a que des boss, aucun Pokémon à capturer.' : undefined}
      className="radar-rond cadre absolute right-2 bottom-2 z-20 flex size-12 items-center justify-center rounded-full bg-surface shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:grayscale lg:right-4 lg:bottom-4 lg:size-16"
      onClick={event => ouvrirRadar(event.currentTarget)}>
      <img src="img/objets/PokeRadar.png" alt="" className="size-7 image-rendering-pixelated lg:size-9" />
    </button>}
    <FenetreRadar ouvert={declencheurRadar !== null} nomZone={lieu?.nom ?? zone.nom}
      especes={entreesRadar(zone, pokedex)}
      fermer={() => ouvrirRadar(null)} declencheur={declencheurRadar} />
  </section>;
}
