import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PropsBoiteBadges } from './BoiteBadges';
import { Image } from './Image';
import { IconeBadge } from './icones';

type Badge = PropsBoiteBadges['badges'][number];

export function IllustrationBadge({ badge, grand = false }: { badge: Badge; grand?: boolean }) {
  return <div className={`${grand ? 'size-32' : 'size-16'} mx-auto flex items-center justify-center ${badge.obtenu ? '' : 'brightness-0 invert opacity-30'}`}>
    {badge.image === null ? <IconeBadge /> : <Image src={badge.image} genre="badge" alt="" className="h-auto w-full" />}
  </div>;
}

export function DetailBadge({ badge, fermer, variante }: { badge: Badge; fermer(): void; variante: 'compacte' | 'complete' }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const titre = useId();
  useEffect(() => {
    const origine = document.activeElement;
    const element = dialogue.current!;
    if (element.showModal) element.showModal();
    else element.open = true;
    element.querySelector('button')?.focus();
    return () => {
      element.close?.();
      if (origine instanceof HTMLElement && origine.isConnected) origine.focus();
    };
  }, []);
  return createPortal(variante === 'compacte' ? <dialog ref={dialogue} aria-label={`Détail du badge ${badge.nom}`}
    className="badge-detail-pc cadre m-auto bg-surface p-6 text-texte"
    onCancel={e => { e.preventDefault(); fermer(); }}
    onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); dialogue.current?.querySelector('button')?.focus(); } }}>
    <h2 className="font-titre text-xl font-bold">{badge.nom}</h2>
    {badge.image && <Image genre="badge" src={badge.image} alt="" className={`mx-auto size-24 object-contain ${badge.obtenu ? '' : 'brightness-0 opacity-30'}`} />}
    <p>{badge.description}</p>{!badge.obtenu && <p>à gagner : {badge.arene}</p>}
    <button type="button" className="plaque min-h-11 px-3" onClick={fermer}>Fermer</button>
  </dialog> : <dialog ref={dialogue} aria-labelledby={titre}
    className="guide-fenetre cadre w-full max-w-3xl bg-surface p-0 text-base text-texte"
    onCancel={event => { event.preventDefault(); fermer(); }}
    onPointerDown={event => { if (event.target === event.currentTarget) fermer(); }}>
    <header className="flex items-center justify-between gap-4 p-4">
      <h2 id={titre} className="font-titre text-2xl font-semibold">Badge {badge.nom}</h2>
      <button type="button" onClick={fermer} aria-label="Fermer le badge" className="min-h-11 min-w-11 bg-surface-2 text-xl hover:bg-selection">×</button>
    </header>
    <div className="fiche-contenu grid min-w-0 gap-2 px-4 pb-4">
      <IllustrationBadge badge={badge} grand />
      <span className={`cadre justify-self-center px-2 py-1 ${badge.obtenu ? 'bg-succes-fond text-succes-texte' : 'bg-surface-2'}`}>
        {badge.obtenu ? 'Obtenu' : 'Pas encore obtenu'}
      </span>
      <dl>
        <dt className="font-bold">Effet</dt><dd>{badge.description}</dd>
        <dt className="font-bold">Arène</dt><dd>{badge.arene}</dd>
      </dl>
      {!badge.obtenu && <p className="text-texte-doux">Bats le champion de l'arène pour gagner ce badge. Son effet est permanent.</p>}
    </div>
  </dialog>, document.body);
}
