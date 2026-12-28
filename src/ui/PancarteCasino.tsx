import { useEffect, useRef } from 'react';
import { useStore } from 'zustand';
import { chargerCasino } from '../core/casino';
import { storeJeu, type StoreJeu } from './store';
import { Image, imageConnue } from './Image';
import { Jeton, jetonsTexte } from './casino-interface';
import './PageCasino.css';

const { titre, texte } = chargerCasino().maintenance;

/** Casino fermé pour travaux : la salle reste visible derrière la pancarte, les jetons sont gardés. */
export function PancarteCasino({ retour, store = storeJeu }: { retour(): void; store?: StoreJeu }) {
  const jetons = useStore(store, e => e.casino.jetons);
  const entete = useRef<HTMLHeadingElement>(null);
  useEffect(() => { entete.current?.focus(); }, []);
  return <section className="casino cs-page">
    <figure className="cs-scene cs-scene-affiche">
      {imageConnue('img/decors/casino.webp') && <Image src="img/decors/casino.webp" genre="decor" couvrir className="cs-scene-img"
        alt="La salle du casino de Céladopole : machines à sous, comptoir de la boutique et tapis à l’emblème Poké Ball" />}
      <div className="cs-pancarte"><h1 ref={entete} tabIndex={-1}>{titre}</h1><p>{texte}</p></div>
    </figure>
    <div className="cs-accueil"><span className="cs-pastille"><Jeton /><b data-jetons>{jetonsTexte(jetons)}</b></span>
      <button type="button" className="plaque" onClick={retour}>Retour</button></div>
  </section>;
}
