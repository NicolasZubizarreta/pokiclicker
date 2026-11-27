import type { ReactNode } from 'react';

export function AccesDirects({ lieu, nom, detail, actif, quandChoisi, children }: {
  lieu: 'centre' | 'pension' | 'casino';
  nom: string;
  detail: string;
  actif: boolean;
  quandChoisi: () => void;
  children?: ReactNode;
}) {
  return <li>
    <button type="button" {...{ [`data-${lieu}-direct`]: true }} aria-label={`${nom}, accès direct`} aria-disabled={actif ? true : undefined}
      onClick={actif ? undefined : quandChoisi}
      className={`flex min-h-14 w-full items-center gap-3 border-2 border-bordure bg-surface px-3 py-1 text-left focus-visible:outline-2 focus-visible:outline-focus ${actif ? '' : 'hover:bg-selection'}`}>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{nom}</span>
        <span className="block text-sm text-texte-doux">{detail}</span>
      </span>
      {children}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-none stroke-current stroke-2"><path d="m9 6 6 6-6 6" /></svg>
    </button>
  </li>;
}
