import { useState } from 'react';
import type { PropsBoiteBadges } from './BoiteBadges';
import { DetailBadge, IllustrationBadge } from './DetailBadge';
import { IconeRetour } from './icones-menu';

type Badge = PropsBoiteBadges['badges'][number];
type Props = { badges: Badge[]; retour(): void };

export function BadgesTelephone({ badges, retour }: Props) {
  const [selection, selectionner] = useState<Badge | null>(null);
  const obtenus = badges.filter(badge => badge.obtenu).length;
  return <section className="mx-auto max-w-screen-xl space-y-4 text-base">
    <header className="flex items-center gap-2">
      <button type="button" aria-label="Retour au menu" onClick={retour} className="flex min-h-11 min-w-11 items-center justify-center bg-surface-2 hover:bg-selection"><IconeRetour /></button>
      <h1 tabIndex={-1} className="font-titre text-2xl font-semibold">Badges</h1>
      <span className={`cadre ml-auto px-2 py-1 ${obtenus ? 'bg-succes-fond text-succes-texte' : 'bg-surface-2'}`}>{obtenus} / {badges.length}</span>
    </header>
    <p role="status">{obtenus ? 'Touche un badge pour voir son effet.' : "Aucun badge obtenu. Bats les champions d'arène !"}</p>
    <div className="grid grid-cols-2 gap-2">
      {badges.map(badge => <button key={badge.id} type="button" onClick={() => selectionner(badge)}
        aria-label={badge.obtenu ? `Badge ${badge.nom} : ${badge.description}` : `Badge ${badge.nom}, à gagner : ${badge.arene}`}
        className={`cadre flex min-h-11 min-w-11 flex-col items-center gap-2 bg-surface p-3 ${badge.obtenu ? 'border-succes-base' : ''}`}>
        <IllustrationBadge badge={badge} />
        <span className="font-titre text-lg font-bold">{badge.nom}</span>
        <span className="text-sm text-texte-doux">{badge.obtenu ? badge.description : `À gagner : ${badge.arene}`}</span>
      </button>)}
    </div>
    {selection && <DetailBadge variante="complete" badge={selection} fermer={() => selectionner(null)} />}
  </section>;
}
