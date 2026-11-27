import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { positionFiche } from './carte-geometrie';
import type { Vue } from './carte-geometrie';
import { centreDe, formeDepart, ZONE_CELADOPOLE } from './carte-lieux';
import { storeJeu } from './store';
import type { EtatForme } from './store';
import { kanto } from '../core/regions';
import { Image, imageConnue } from './Image';
import { cheminDecor } from './precharger';
import type { useVol } from './VolGen1';

export function retenirTab(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const boutons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const premier = boutons[0], dernier = boutons[boutons.length - 1];
  if (event.shiftKey && document.activeElement === premier) { event.preventDefault(); dernier?.focus(); }
  else if (!event.shiftKey && document.activeElement === dernier) { event.preventDefault(); premier?.focus(); }
}

export function FicheZone({ choisie, actuelle, vue, largeur, svg, origineFocus, vol, centreOuvert, raisonCentre, raisonCasino, casinoOuvert, quandArrive, quandCentre, quandCasino, lancer, selectionner }: {
  choisie: EtatForme;
  actuelle: EtatForme | undefined;
  vue: Vue;
  largeur: number;
  svg: RefObject<SVGSVGElement | null>;
  origineFocus: RefObject<HTMLElement | SVGElement | null>;
  vol: ReturnType<typeof useVol>['etat'];
  centreOuvert: boolean;
  raisonCentre: string | null | undefined;
  raisonCasino: string | null | undefined;
  casinoOuvert: boolean;
  quandArrive: () => void;
  quandCentre?: () => void;
  quandCasino?: () => void;
  lancer: ReturnType<typeof useVol>['lancer'];
  selectionner: (zone: string | null) => void;
}) {
  const fiche = useRef<HTMLElement>(null);
  const decor = choisie.zone ? cheminDecor(kanto.zone(choisie.zone)) : null;

  useLayoutEffect(() => {
    const element = fiche.current;
    if (!element || !svg.current) return;
    const style = getComputedStyle(element);
    if (style.getPropertyValue('--fiche-ancree').trim() !== '1') return;
    const rect = svg.current.getBoundingClientRect();
    const position = positionFiche(centreDe(choisie), vue,
      { largeur: rect.width, hauteur: rect.height },
      { largeur: element.offsetWidth, hauteur: element.offsetHeight }, parseFloat(style.paddingLeft));
    element.style.setProperty('--fiche-x', `${position.x}px`);
    element.style.setProperty('--fiche-y', `${position.y}px`);
  }, [choisie, vue, largeur, vol.actif, centreOuvert, raisonCentre, raisonCasino, svg]);

  useEffect(() => {
    // Le déclencheur est lu au nettoyage, pas au montage.
    const origine = origineFocus;
    fiche.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => origine.current?.focus();
  }, [choisie, origineFocus]);

  return <section ref={fiche} aria-label="Zone sélectionnée" className="carte-fiche cadre absolute flex gap-2 overflow-y-auto bg-surface p-2 text-base text-texte outline-none"
        onKeyDown={event => { retenirTab(event); if (event.key === 'Escape') selectionner(null); }}>
        <button type="button" aria-label="Fermer" className="absolute right-0 top-0 grid place-items-center min-h-11 min-w-11 text-xl focus-visible:outline-2 focus-visible:outline-focus" onClick={() => selectionner(null)}>×</button>
        {decor && imageConnue(decor) && <Image genre="decor" src={decor} alt={`Décor de ${choisie.nom}`} className="carte-miniature shrink-0 object-cover" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 pr-11">
            <h2 className="font-titre text-base font-semibold">{choisie.nom}</h2>
            {choisie.numero !== null && choisie.numero > 0 && <p className="text-info-texte">Zone {choisie.numero}</p>}
          </div>
          {choisie.terminee ? <p>Terminée, plus accessible</p>
            : !choisie.ouverte ? <><p>Bloquée</p><p>{choisie.raison ?? 'Pas encore accessible.'}</p></>
            : choisie.actuelle && choisie.zone !== kanto.depart && !vol.actif ? <p>Tu es ici.</p>
              : <button type="button" className="min-h-11 min-w-11 w-full bg-action px-4 py-2 text-action-texte shadow-sm hover:bg-action-survol focus-visible:outline-2 focus-visible:outline-focus"
                disabled={vol.actif} onClick={() => {
                  if (choisie.zone === kanto.depart) { storeJeu.getState().allerVers(choisie.zone); quandArrive(); }
                  else lancer(choisie.zone!, actuelle ? formeDepart(actuelle) : null);
                  selectionner(null);
                }}>{choisie.zone === ZONE_CELADOPOLE ? 'Arène' : 'Y aller'}</button>}
          {choisie.zone === ZONE_CELADOPOLE && <div className="mt-2 grid gap-2">
            <div>
              <button type="button" data-centre disabled={!centreOuvert || vol.actif}
                onClick={() => { lancer('centre-commercial', actuelle ? formeDepart(actuelle) : null, quandCentre); selectionner(null); }}
                aria-describedby={!centreOuvert && raisonCentre ? 'carte-commerce' : undefined}
                className={`min-h-11 min-w-11 w-full px-4 py-2 focus-visible:outline-2 focus-visible:outline-focus ${centreOuvert
                  ? 'bg-action text-action-texte shadow-sm hover:bg-action-survol' : 'bg-surface text-texte-doux'}`}>Centre commercial</button>
              {!centreOuvert && raisonCentre && <p id="carte-commerce">{raisonCentre}</p>}
            </div>
            <div>
              <button type="button" data-casino disabled={!casinoOuvert || !quandCasino || vol.actif}
                onClick={quandCasino} aria-describedby={raisonCasino ? 'carte-casino' : undefined}
                className="min-h-11 min-w-11 w-full bg-surface px-4 py-2 focus-visible:outline-2 focus-visible:outline-focus disabled:text-texte-doux">Casino</button>
              {raisonCasino && <p id="carte-casino">{raisonCasino}</p>}
            </div>
          </div>}
        </div>
      </section>;
}
