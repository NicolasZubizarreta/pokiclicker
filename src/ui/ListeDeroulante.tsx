// Liste déroulante native. Sur PC, une copie invisible du libellé le plus long fixe la largeur : texte, marge, flèche.
export function ListeDeroulante<T extends string>({ id, libelle, valeur, options, changer, compacte }: {
  id: string; libelle: string; valeur: T; options: [T, string][]; changer(valeur: T): void; compacte: boolean;
}) {
  const plusLong = options.reduce((long, [, texte]) => texte.length > long.length ? texte : long, '');
  return <div className={compacte ? 'pc-liste-deroulante' : undefined}>
    <label htmlFor={id}>{libelle}</label>
    <div className={compacte ? 'pc-select-boite' : undefined}>
      {compacte && <span aria-hidden="true" className="pc-select-mesure">{plusLong}</span>}
      <select id={id} value={valeur} onChange={event => changer(event.target.value as T)} className="min-h-12 w-full border border-bordure bg-fond px-3 font-bold text-texte">
        {options.map(([cle, texte]) => <option key={cle} value={cle}>{texte}</option>)}
      </select>
    </div>
  </div>;
}
