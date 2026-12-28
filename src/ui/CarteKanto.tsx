import { Fragment, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import tailles from '../../public/img/tailles.json';
import { rayonCible } from './carte-geometrie';
import { centreDe, formeDepart, nomAccessible, ZONE_CELADOPOLE } from './carte-lieux';
import { useGestesCarte } from './useGestesCarte';
import { FicheZone, retenirTab } from './FicheZone';
import { AccesDirects } from './AccesDirects';
import { storeJeu } from './store';
import { casinoEnMaintenance, chargerCasino } from '../core/casino';
import { PastilleCasino, useCasinoNouveau } from './PastilleCasino';
import { PastillePension, usePensionNouveau } from './PastillePension';
import type { EtatForme } from './store';
import { modeDeveloppeur } from './mode-dev';
import { kanto } from '../core/regions';
import { reglages } from '../core/reglages';
import { precharger } from './precharger';
import { DresseurVol, imagesVol, useVol, VolGen1 } from './VolGen1';
import { useTelephone } from './useTelephone';
import './CarteTelephone.css';
import './CartePC.css';

export function CarteKanto({ quandArrive, quandCentre, quandCasino, quandPension }: { quandArrive: () => void; quandCentre?: () => void; quandCasino?: () => void; quandPension?: () => void }) {
  const telephone = useTelephone();
  const [celadopoleOuverte, ouvrirCeladopole] = useState(false);
  const dialogueCeladopole = useRef<HTMLDialogElement>(null);
  const ligneCeladopole = useRef<HTMLButtonElement>(null);
  const { etat: vol, reduit, lancer } = useVol(zone => storeJeu.getState().allerVers(zone), quandArrive);
  const carte = useStore(storeJeu, etat => etat.carte);
  const centre = useStore(storeJeu, etat => etat.centre.acces);
  const casino = useStore(storeJeu, etat => etat.casino.acces);
  const casinoNouveau = useCasinoNouveau();
  const pension = useStore(storeJeu, etat => etat.pension.acces);
  const pensionNouveau = usePensionNouveau();
  const raisonCasino = quandCasino ? casino.raison : 'Bientôt disponible.';
  const centreOuvert = !!quandCentre && centre.ouvert;
  const raisonCentre = quandCentre ? centre.raison : 'Bientôt disponible.';
  const [nouvelles] = useState(() => carte.nouvelles);
  const [fondu, demarrerFondu] = useState(false);
  const [selection, selectionner] = useState<string | null>(null);
  const { vue, largeur, svg, glissement, commencer, bouger, terminer, perdreCapture } = useGestesCarte(telephone, choisirRepere, selectionner);
  const origineFocus = useRef<HTMLElement | SVGElement | null>(null);
  const debug = new URLSearchParams(window.location.search).get('debug') === 'carte' && modeDeveloppeur();
  const pxParUnite = largeur > 0 ? largeur / (telephone ? 16 : vue.largeur) : 1;
  const choisie = carte.formes.find(f => f.zone === selection && selection !== null);
  const actuelle = carte.formes.find(f => f.actuelle);
  const formeArene = carte.formes.find(f => f.zone === ZONE_CELADOPOLE);
  // Sur PC l'Arène est grisée pour trois raisons distinctes : on dit la vraie.
  const raisonArene = formeArene?.terminee ? 'Terminée, plus accessible' : formeArene && !formeArene.ouverte ? formeArene.raison ?? 'Pas encore accessible.' : 'Tu es ici.';
  const zones = carte.formes.filter(f => f.zone !== null)
    .sort((a, b) => kanto.zones.findIndex(z => z.id === a.zone) - kanto.zones.findIndex(z => z.id === b.zone));
  const suivante = carte.formes.find(f => f.zone && !f.ouverte && !f.terminee);
  const connue = (f: EtatForme) => f.ouverte || f.terminee || f === suivante;
  const nomVisible = (f: EtatForme) => connue(f) ? nomAccessible(f) : '?';
  const dimensions = tailles['img/decors/carte-kanto.webp'];
  // Repères : 14 px de rayon sur grand écran, plus petits quand la carte est étroite.
  const rayonRepere = Math.min(14, largeur / 30);


  useEffect(() => { void precharger(imagesVol); }, []);

  useEffect(() => {
    const fenetre = dialogueCeladopole.current;
    if (celadopoleOuverte && !vol.actif) {
      if (!fenetre?.open) fenetre?.showModal();
    } else {
      if (fenetre?.open) fenetre.close();
    }
  }, [telephone, celadopoleOuverte, vol.actif]);

  function fermerCeladopole() {
    ouvrirCeladopole(false);
    dialogueCeladopole.current?.close();
  }

  // Un même geste peut produire la fin du pointeur puis un clic : le second appel est ignoré (il réécrirait l'origine du focus).
  const verrouRepere = useRef<{ zone: string | null; minuterie: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => () => clearTimeout(verrouRepere.current?.minuterie), []);
  function choisirRepere(zone: string | null) {
    if (zones.some(f => f.zone === zone && !connue(f))) return;
    if (verrouRepere.current?.zone === zone) return;
    clearTimeout(verrouRepere.current?.minuterie);
    verrouRepere.current = { zone, minuterie: setTimeout(() => { verrouRepere.current = null; }, 400) };
    origineFocus.current = document.activeElement as HTMLElement;
    if (zone === ZONE_CELADOPOLE) ouvrirCeladopole(true);
    else selectionner(zone);
  }



  useEffect(() => {
    if (!nouvelles.length) return;
    const delai = setTimeout(() => {
      demarrerFondu(true);
      storeJeu.getState().voirCarte();
    }, reglages.carte.deblocageMs);
    return () => clearTimeout(delai);
  }, [nouvelles]);


  return <section className={telephone ? undefined : 'carte-pc'}>
    <h1 className="mb-4 font-titre text-2xl font-semibold">{telephone ? 'Carte' : 'Carte de Kanto'}</h1>
    {!telephone && <div className="carte-aide">
      <p>Choisis une zone dans la liste pour t'y rendre. Tu es dans la zone qui clignote en vert.</p>
      {nouvelles.length > 0 && !choisie && <p role="status">
        Zone débloquée ! {carte.formes.filter(f => f.zone && nouvelles.includes(f.zone)).map(f => f.nom).join(', ')}
      </p>}
    </div>}
    <div className={telephone ? 'carte-telephone' : 'carte-grille grid gap-x-4'}>
    {<ul aria-label="Zones de Kanto" className={`liste-zones flex flex-col gap-2 ${vol.actif ? 'opacity-60' : ''}`}>
      {zones.map(f => {
        const celadopole = f.zone === ZONE_CELADOPOLE;
        // Céladopole terminée reste ouverte : le Centre commercial et le Casino s'y atteignent toujours.
        const fermee = !f.ouverte || (f.terminee && !celadopole);
        const inactive = vol.actif || fermee;
        const secondaire = !connue(f) ? '' : [
          f.numero !== null && f.numero > 0 ? `Zone ${f.numero}` : '',
          f.terminee ? ['Terminée', celadopole ? '3 lieux' : ''].filter(Boolean).join(' · ') : [f.actuelle ? 'tu es ici' : '', celadopole ? '3 lieux' : '', !f.ouverte ? telephone ? 'fermée' : 'verrouillée' : ''].filter(Boolean).join(' · '),
        ].filter(Boolean).join(' · ');
        return <Fragment key={f.zone}><li>
          <button type="button" aria-label={`${nomVisible(f)}${f.actuelle ? ', tu es ici' : ''}`}
            ref={celadopole ? ligneCeladopole : undefined}
            aria-disabled={inactive ? true : undefined}
            className={`flex min-h-14 w-full items-center gap-3 border-2 px-3 py-1 text-left focus-visible:outline-2 focus-visible:outline-focus ${f.actuelle ? 'bg-selection border-succes-base' : fermee ? 'bg-surface-2 text-texte-doux border-bordure' : 'bg-surface border-bordure'}`}
            onClick={inactive || (f.actuelle && !celadopole && f.zone !== kanto.depart) ? undefined : () => {
              if (f.zone === kanto.depart) { storeJeu.getState().allerVers(f.zone); quandArrive(); return; }
              if (celadopole) {
                if (!telephone) origineFocus.current = document.activeElement as HTMLElement;
                if (!celadopoleOuverte) ouvrirCeladopole(true);
              } else lancer(f.zone!, actuelle ? formeDepart(actuelle) : null);
            }}>
            {f.actuelle && <span className="size-3 shrink-0 rounded-full bg-succes-base" aria-hidden="true" />}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{connue(f) ? f.nom : '?'}</span>
              <span className="block text-sm text-texte-doux">{secondaire}</span>
              {f === suivante && f.raison && <span className="block text-sm text-texte-doux">{f.raison}</span>}
            </span>
            {!telephone && fermee && <span aria-hidden="true">🔒</span>}
            {!fermee && <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-none stroke-current stroke-2"><path d="m9 6 6 6-6 6" /></svg>}
          </button>
        </li>
        {/* Le Centre commercial se range entre Céladopole et la Centrale, une fois débloqué. */}
        {celadopole && centreOuvert && <AccesDirects lieu="centre" nom="Centre commercial" detail="Céladopole · Objets exclusifs"
          actif={vol.actif} quandChoisi={() => lancer('centre-commercial', actuelle ? formeDepart(actuelle) : null, quandCentre)} />}
        </Fragment>;
      })}
      {/* Accès direct à la pension, sans passer par Bourg Palette. */}
      {pension.ouvert && quandPension && <AccesDirects lieu="pension" nom="Pension" detail={pensionNouveau ? 'Nouveau ! Parents, œufs et collection d’éclosions' : 'Bourg Palette · Parents, œufs et collection'}
        actif={vol.actif} quandChoisi={quandPension}>
        {pensionNouveau && <PastillePension />}
      </AccesDirects>}
      {/* Accès direct au casino, sans passer par la fiche de Céladopole. */}
      {casino.ouvert && quandCasino && <AccesDirects lieu="casino" nom="Casino" detail={casinoEnMaintenance() ? chargerCasino().maintenance.court : casinoNouveau ? 'Nouveau ! Des jetons offerts à ta première visite' : 'Céladopole · Jetons, jeux et boutique'}
        actif={vol.actif} quandChoisi={quandCasino}>
        {casinoNouveau && <PastilleCasino />}
      </AccesDirects>}
    </ul>}
    <div className={telephone ? 'cadre aspect-video flex-none overflow-hidden bg-surface p-1' : 'cadre overflow-hidden bg-surface p-2'}>
      <div className={`carte-support relative ${vol.actif && reduit ? 'fondu-carte' : ''}`}
        onKeyDown={event => { if (event.key === 'Escape') selectionner(null); }}>
      <svg ref={svg} role={telephone ? 'img' : undefined} aria-label={telephone ? 'Carte de Kanto. Zone actuelle en vert.' : 'Carte de Kanto'} className={telephone ? 'pointer-events-none block aspect-video w-full select-none' : 'block aspect-video w-full touch-none select-none'}
        viewBox={telephone ? '0 0 16 9' : `${vue.x} ${vue.y} ${vue.largeur} ${vue.hauteur}`}
        onPointerDown={telephone ? undefined : commencer} onPointerMove={telephone ? undefined : bouger} onPointerUp={telephone ? undefined : terminer}
        onPointerCancel={telephone ? undefined : terminer} onLostPointerCapture={telephone ? undefined : perdreCapture}>
        <image href="img/decors/carte-kanto.webp" width={16} height={16 * dimensions.hauteur / dimensions.largeur} />
        {!telephone && <g data-halos className={debug ? 'fill-focus/30 stroke-focus' : 'fill-transparent'}>
          {carte.formes.filter(f => f.ouverte && f.zone).map(f => {
            const centre = centreDe(f);
            return <circle key={f.zone} data-zone={f.zone} cx={centre.x} cy={centre.y} r={rayonCible(pxParUnite)}
              vectorEffect="non-scaling-stroke" onClick={() => { if (!glissement.current) selectionner(f.zone); }} />;
          })}
        </g>}
        <g>
          {zones.map(f => {
            const c = centreDe(f);
            const choisieIci = !telephone && selection === f.zone;
            const nouvelle = nouvelles.includes(f.zone!);
            return <g key={f.zone} data-zone={f.zone} data-forme={connue(f) ? f.nom : '?'} role={telephone ? undefined : 'button'} tabIndex={telephone ? undefined : 0} aria-label={telephone ? undefined : nomVisible(f)}
              transform={`translate(${c.x} ${c.y}) scale(${1 / pxParUnite})`}
              className={`${telephone ? 'group outline-none' : 'group cursor-pointer'} ${nouvelle ? fondu ? 'carte-deblocage' : 'opacity-0' : ''}`}
              onClick={telephone ? undefined : () => { if (!glissement.current) choisirRepere(f.zone); }}
              onKeyDown={telephone ? undefined : event => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choisirRepere(f.zone); }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const voisin = event.key === 'ArrowDown' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling;
                  (voisin as SVGElement | null)?.focus();
                }
              }}>
              <circle r={rayonRepere} strokeWidth={choisieIci ? 3 : 1.5} className={`${!f.ouverte ? 'fill-texte-doux/30' : f.actuelle ? telephone ? 'fill-succes-base' : 'fill-succes-base/35' : 'fill-alerte-base/30'} ${choisieIci ? 'stroke-succes-base' : telephone && f.actuelle ? 'stroke-texte' : 'stroke-neutre-950 group-focus-visible:stroke-focus'}`} />
              {!connue(f) && <text textAnchor="middle" dominantBaseline="central" className="fill-texte text-base" aria-hidden="true">?</text>}
              {!telephone && <title>{nomVisible(f)}</title>}
              {!telephone && <circle r={22} fill="transparent" aria-hidden="true" />}
            </g>;
          })}
        </g>
        <g className="pointer-events-none fill-succes-base">
          {carte.tutorielRoute1 && carte.formes.filter(f => f.numero === 1).map(f => <circle key={f.nom}
            cx={centreDe(f).x} cy={centreDe(f).y} r={rayonRepere / pxParUnite} className="carte-clignotement" />)}
          {actuelle && <circle data-actuelle={actuelle.zone} cx={centreDe(actuelle).x} cy={centreDe(actuelle).y}
            r={rayonRepere / pxParUnite} className={telephone ? 'carte-pulsation' : 'carte-pc-clignotement'} />}
        </g>
        {vol.actif && !reduit && vol.depart && <DresseurVol ms={vol.ms} forme={vol.depart} />}
        {debug && <g className="pointer-events-none fill-texte font-texte text-base">
          {carte.formes.map(f => {
            const centre = centreDe(f);
            return <text key={f.nom} transform={`translate(${centre.x} ${centre.y}) scale(${1 / pxParUnite})`} textAnchor="middle">{f.nom}</text>;
          })}
        </g>}
      </svg>
      {vol.actif && !reduit && <VolGen1 ms={vol.ms} />}
      {!telephone && choisie && <FicheZone choisie={choisie} actuelle={actuelle} vue={vue} largeur={largeur} svg={svg}
        origineFocus={origineFocus} vol={vol} centreOuvert={centreOuvert} raisonCentre={raisonCentre} raisonCasino={raisonCasino}
        casinoOuvert={casino.ouvert} quandArrive={quandArrive} quandCentre={quandCentre} quandCasino={quandCasino}
        lancer={lancer} selectionner={selectionner} />}
      </div>
      {<dialog ref={dialogueCeladopole} aria-labelledby="carte-celadopole-titre"
        className="guide-fenetre fenetre-celadopole cadre max-w-sm bg-surface p-0 text-base text-texte"
        onKeyDown={telephone ? undefined : event => { retenirTab(event); if (event.key === 'Escape') fermerCeladopole(); }}
        onClose={() => { ouvrirCeladopole(false); (telephone ? ligneCeladopole.current : origineFocus.current)?.focus(); }}>
        <div className="fiche-contenu grid min-w-0 gap-4 p-4 lg:p-8">
          <button type="button" aria-label="Fermer" className={`${telephone ? '' : 'grid place-items-center ' }cadre min-h-12 min-w-12 justify-self-end bg-surface p-3 text-2xl leading-none`} onClick={fermerCeladopole}>×</button>
          <h2 id="carte-celadopole-titre" className="break-words font-titre text-2xl">Céladopole</h2>
          <p>Où veux-tu aller ?</p>
          {[
            { nom: telephone ? 'Arène' : 'Arène de Céladopole', zone: ZONE_CELADOPOLE, ouvert: telephone ? actuelle?.zone !== ZONE_CELADOPOLE : carte.formes.some(f => f.zone === ZONE_CELADOPOLE && f.ouverte && !f.terminee && !f.actuelle), raison: telephone ? 'Tu es ici.' : raisonArene, arrivee: undefined, id: 'carte-arene-telephone' },
            { nom: 'Centre commercial', zone: 'centre-commercial', ouvert: centreOuvert, raison: raisonCentre, arrivee: quandCentre, id: 'carte-commerce-telephone' },
            { nom: 'Casino', zone: 'casino', ouvert: !!(casino.ouvert && quandCasino), raison: raisonCasino, arrivee: quandCasino, id: 'carte-casino-telephone' },
          ].map(choix => <div key={choix.id}>
            <button type="button" disabled={!choix.ouvert}
              aria-describedby={!choix.ouvert && choix.raison ? choix.id : undefined}
              className={`cadre flex min-h-14 w-full items-center justify-between gap-2 px-4 py-2 text-left font-semibold focus-visible:outline-2 focus-visible:outline-focus ${choix.ouvert
                ? 'bg-surface hover:bg-selection' : 'bg-surface-2 text-texte-doux'}`}
              onClick={() => {
                fermerCeladopole();
                if (choix.zone) lancer(choix.zone, actuelle ? formeDepart(actuelle) : null, choix.arrivee);
              }}>{choix.nom}{choix.ouvert && <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-none stroke-current stroke-2"><path d="m9 6 6 6-6 6" /></svg>}</button>
            {!choix.ouvert && choix.raison && <p id={choix.id} className="text-sm">{choix.raison}</p>}
          </div>)}
        </div>
      </dialog>}
      {vol.actif && <p role="status" className="sr-only">Vol en cours vers {vol.cible === 'centre-commercial' ? 'Centre commercial' : vol.cible === 'casino' ? 'Casino' : carte.formes.find(f => f.zone === vol.cible)?.nom ?? 'la destination'}…</p>}
    </div>
    </div>
  </section>;
}
