import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { routeRonflex } from '../core/evenements-kanto';
import { Etapes } from './Etapes';
import { ERREUR_CHARGEMENT, ERREUR_DONNEES } from './persistance';
import { PartieIllisible } from './PartieIllisible';
import { storeJeu, type StoreJeu } from './store';
import type { Page } from './Navigation';
import { useTelephone } from './useTelephone';
// Ordre voulu : il fixe celui des feuilles de style dans le build.
import { EquipeCombat } from './EquipeCombat';
import { PagePension } from './PagePension';
import { SceneCombat } from './SceneCombat';
import { CommandesCombat } from './CommandesCombat';
import { CombatPC } from './CombatPC';
import './Skins.css';
import './CombatTelephone.css';
import './CombatPC.css';

function Entete({ store }: { store: StoreJeu }) {
  const lieu = useStore(store, etat => etat.lieu);
  const zone = useStore(store, etat => etat.zone);
  const etape = useStore(store, etat => etat.etape);
  const telephone = useTelephone();
  // Sur téléphone, les marques d'étape sont dans la ligne de zone du bandeau du haut : cet en-tête ne garde que le titre pour les lecteurs d'écran.
  return <header className={`${telephone ? 'sr-only' : 'mb-2'} flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:col-span-3 lg:mb-0`}>
    <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
      <div className="sr-only lg:not-sr-only"><h1 className="font-titre text-2xl font-semibold">{lieu?.nom}</h1><p>{lieu && (('sousTitre' in lieu ? lieu.sousTitre : undefined) ?? lieu.nom)}</p></div>
      {zone && !telephone && <Etapes etape={etape} />}
    </div>
  </header>;
}

export function EcranCombat({ store = storeJeu, aller }: { store?: StoreJeu; aller?: (page: Page) => void }) {
  const [pensionOuverte, ouvrirPension] = useState(false);
  const cadre = useRef<HTMLDivElement>(null);
  const rendreFocus = useRef(false);
  const erreur = useStore(store, etat => etat.erreur);
  const fatale = useStore(store, etat => etat.erreurChargement);
  const sceneRonflex = useStore(store, etat => etat.lieu?.id === routeRonflex && !etat.ennemi);
  const telephone = useTelephone();
  const combatActif = useStore(store, etat => !!etat.zone && !!etat.ennemi);
  const horsZone = useStore(store, etat => !etat.zone && !!etat.lieu);
  useEffect(() => {
    if (!pensionOuverte && rendreFocus.current) {
      cadre.current?.querySelector<HTMLButtonElement>('button[aria-label="Pension Pokémon"]')?.focus();
      rendreFocus.current = false;
    }
  }, [pensionOuverte]);
  if (pensionOuverte) return <PagePension store={store} retour={() => {
    rendreFocus.current = true;
    ouvrirPension(false);
  }} />;
  if (!telephone && (combatActif || (horsZone && !sceneRonflex)) && !fatale) return <>
    {erreur && <div role="alert" className="cadre bg-surface p-4"><p>{erreur.split('\n')[0]}</p></div>}
    <CombatPC store={store} cadre={cadre} ouvrirPension={() => ouvrirPension(true)} aller={aller} />
  </>;
  return <div ref={cadre}>
    {fatale && erreur === ERREUR_DONNEES && <div className="mb-4"><PartieIllisible /></div>}
    {erreur && !(fatale && erreur === ERREUR_DONNEES) && <div role="alert" className="cadre mb-4 bg-surface p-4">
      {fatale && <p>{ERREUR_CHARGEMENT}</p>}<p>{erreur.split('\n')[0]}</p>
    </div>}
    {/* Sur PC, la colonne équipe remonte presque jusqu'en haut : on reprend 24 px du remplissage de <main> (haut et bas) pour que les 6 cartes tiennent sans défilement dès 768 px de haut. */}
    {!fatale && <div className="lg:-my-6 lg:grid lg:grid-cols-4 lg:gap-x-4 lg:gap-y-2">
      <Entete store={store} /><div className={`${sceneRonflex ? '' : `combat-grille${telephone ? ' combat-grille-tel' : ''}`} grid gap-2 lg:contents`}>
        <SceneCombat store={store} ouvrirPension={() => ouvrirPension(true)} aller={aller} />
        {telephone && <CommandesCombat store={store} />}
        <EquipeCombat store={store} />
      </div></div>}
  </div>;
}
