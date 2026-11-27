import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useStore } from 'zustand';
import type { PokemonPossede } from '../core/sauvegarde';
import { cibleValide, cibleValideStase, quantiteMax } from '../core/objets-equipe';
import { repetable } from '../core/objets-utilisation';
import { cibleValidePierre } from '../core/evolution';
import { ConfirmationObjet } from './ConfirmationObjet';
import { SelecteurQuantite } from './SelecteurQuantite';
import { annulerChoix, storeSac, terminerChoix, useSacContexte } from './sacContexte';
import { nomAffiche as nomDe } from './affichage-pokemon';
import { storeJeu } from './store';
import { notifier } from './pileNotifications';

export function useModeObjet(telephone: boolean, zoneEquipe: RefObject<HTMLDivElement | null>, boutonSac: RefObject<HTMLButtonElement | null>, titre: RefObject<HTMLHeadingElement | null>) {
  const pc = useStore(storeJeu, etat => etat.pc);
  const equipe = useStore(storeJeu, etat => etat.equipe);
  const echange = useStore(storeJeu, etat => etat.echange);
  const sac = useStore(storeJeu, etat => etat.sac);
  const objetContexte = useSacContexte(etat => etat.objet);
  const mode = echange ? null : objetContexte;
  const [cible, cibler] = useState<string | null>(null);
  const [quantite, changerQuantite] = useState(1);
  // --- Objets du Sac sur un Pokémon, de l'équipe ou du PC. La fenêtre d'utilisation s'affiche dans la zone équipe. ---
  const stock = mode ? sac.entrees.find(entree => entree.id === mode.cle)?.quantite ?? 0 : 0;
  const objetAQuantite = mode ? repetable(mode.type) : false;
  function etatObjet(pokemon: PokemonPossede) {
    if (!mode) return { valide: false, maximum: 0 };
    const maximum = repetable(mode.type) ? quantiteMax(mode.type, pokemon, stock) : 0;
    const valide = mode.type === 'pierre' ? cibleValidePierre(pokemon, mode.cle)
      : mode.type === 'stase' ? cibleValideStase(pokemon) : mode.type === 'jeton' ? true
        : cibleValide(mode.type, pokemon) && maximum > 0;
    return { valide, maximum };
  }
  const classeObjet = (pokemon: PokemonPossede) => mode ? etatObjet(pokemon).valide ? ' border-info-base motion-safe:cible-valide' : ' grayscale opacity-50' : '';
  const focaliser = (uid: string) => document.querySelector<HTMLButtonElement>(`#contenu button[data-uid="${uid}"]`)?.focus();

  function annulerObjet() {
    terminerChoix();
    cibler(null);
    notifier(null);
  }

  function terminerApplication(uid: string) {
    cibler(null);
    focaliser(uid);
    if (mode && (storeJeu.getState().sac.entrees.find(e => e.id === mode.cle)?.quantite ?? 0) <= 0) {
      annulerObjet();
      notifier(`Plus de ${mode.nom}.`);
    }
  }

  function abandonnerObjet() {
    const uid = cible;
    cibler(null);
    if (uid) focaliser(uid);
  }

  function toucherAvecObjet(pokemon: PokemonPossede) {
    if (!mode) return;
    const { valide } = etatObjet(pokemon);
    notifier(null);
    if (mode.type === 'stase') {
      const { message } = storeJeu.getState().appliquerObjet(mode, pokemon.uid);
      if (!message) terminerApplication(pokemon.uid);
      else { cibler(null); notifier(message); }
      return;
    }
    if (mode.type === 'jeton' && pokemon.shiny) { cibler(null); notifier('Déjà chromatique !'); return; }
    if (mode.type === 'pierre' && !valide) {
      cibler(null);
      notifier(pokemon.oeuf ? 'Pokémon invalide !' : pokemon.pierreEternelle ? 'Pierre Stase équipée !' : 'Pokémon incompatible !');
      return;
    }
    if (valide) {
      cibler(pokemon.uid);
      changerQuantite(1);
      // Sur téléphone, la fenêtre est dans la zone équipe, en haut de la page.
      zoneEquipe.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  const cibleObjet = mode && cible ? [...equipe.map(membre => membre?.pokemon), ...pc].find(p => p?.uid === cible) : undefined;

  function fenetreObjet() {
    if (!mode || !cibleObjet) return null;
    const nom = nomDe(cibleObjet);
    const { valide, maximum } = etatObjet(cibleObjet);
    if (!valide || mode.type === 'stase') return null;
    const uid = cibleObjet.uid;
    if (mode.type === 'pierre' || mode.type === 'jeton') return <ConfirmationObjet objet={mode.nom} nom={nom} annuler={abandonnerObjet}
      valider={() => {
        const { message } = storeJeu.getState().appliquerObjet(mode, uid);
        if (message) notifier(message); else terminerApplication(uid);
      }} />;
    return <SelecteurQuantite titre={`Utiliser ${mode.nom} sur ${nom}`} valeur={Math.min(quantite, maximum)} max={maximum}
      changer={changerQuantite} annuler={abandonnerObjet} valider={() => {
        const { message } = storeJeu.getState().appliquerObjet(mode, uid, Math.min(quantite, maximum));
        if (message) notifier(message); else terminerApplication(uid);
      }} />;
  }

  useEffect(() => {
    if (!mode) return;
    function clavier(event: KeyboardEvent) { if (event.key === 'Escape') annulerChoix(); }
    document.addEventListener('keydown', clavier);
    return () => document.removeEventListener('keydown', clavier);
  }, [mode]);

  // Fin du choix (objet épuisé, fenêtre fermée) : le focus revient à l'icône Sac, ou au titre.
  const modeAvant = useRef(mode);
  useLayoutEffect(() => {
    if (modeAvant.current && !mode && !storeSac.getState().ouvert) (boutonSac.current?.isConnected ? boutonSac.current : titre.current)?.focus();
    modeAvant.current = mode;
  }, [mode, boutonSac, titre]);
  const bandeauObjet = mode && <div className={`cadre sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface p-4${telephone ? '' : ' bandeau-choix'}`}>
    <p role="status">{mode.nom} ×{stock} : touche un Pokémon</p>
    <button type="button" autoFocus className="min-h-11 shrink-0 bg-surface-2 px-4 py-2" onClick={annulerChoix}>Fermer</button>
  </div>;
  return { mode, stock, objetAQuantite, etatObjet, classeObjet, toucherAvecObjet, fenetreObjet, bandeauObjet };
}

