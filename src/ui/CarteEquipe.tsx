import { chargerObjets } from '../core/boutique';
import { PIERRE_STASE } from '../core/objets-utilisation';
import { BarreXp } from './BarreXp';
import { BoutonRenommer } from './BoutonRenommer';
import { Image } from './Image';
import { RepereMarque, RepereTags } from './RepereMarque';
import { IconeObjet } from './icones';
import { SpriteEvolution } from './SpriteEvolution';
import type { EvolutionAffichee } from './store-evolution';
import { formaterDps } from './nombres';
import { classeSprite, libelleOeuf, nomAffiche, progressionOeuf, spriteAffiche } from './affichage-pokemon';
import type { CaseEquipe } from './store';
import { useTelephone } from './useTelephone';
import { couleursAvantage, libelleMultiplicateur, nature } from './avantage-type';

/** `renommer` : affiche le crayon (grand écran, là où le nom est visible) ; il ouvre la fiche avec le champ de surnom. */
const stase = chargerObjets().find(objet => objet.id === PIERRE_STASE);

export function CarteEquipe({ membre, renommer, retirerObjet, evolution, evoluer, animation, cible, ouvrirFiche }: {
  ouvrirFiche?(declencheur: HTMLButtonElement): void;
  membre: CaseEquipe;
  /** Retire l'objet porté (Pierre Stase) : l'icône de l'objet devient un bouton. */
  retirerObjet?(uid: string): void;
  /** Un objet attend un Pokémon : la carte éligible clignote et se choisit d'un clic, les autres sont grisées. */
  cible?: { valide: boolean; choisir(): void } | null;
  renommer?(uid: string, declencheur: HTMLButtonElement): void;
  evolution?: { vers: number; pierre: { id: string; nom: string; image: string | null } | null } | null;
  evoluer?(bouton: HTMLButtonElement): void;
  animation?: EvolutionAffichee | null;
}) {
  const telephone = useTelephone();
  const nom = membre ? nomAffiche(membre.pokemon) : '';
  const oeuf = membre?.pokemon.oeuf;
  const niveau = oeuf ? libelleOeuf(oeuf) : membre ? `niveau ${membre.pokemon.niveau}` : '';
  const forme = membre && evolution ? { ...membre.pokemon, numero: evolution.vers, surnom: undefined } : null;
  return <div aria-label={membre ? oeuf ? `${nom}, ${niveau}` : `${nom}, ${niveau}, ${formaterDps(membre.dps)} DPS` : 'Case libre'}
    className={`cadre relative isolate grid h-14 min-w-0 place-items-center overflow-hidden bg-surface lg:h-26 ${membre ? 'lg:grid-cols-[auto_minmax(0,1fr)] lg:pb-1 lg:pe-4' : ''} ${forme ? telephone ? 'pret-evoluer' : 'carte-evo cadre-alerte' : ''} ${cible ? cible.valide ? 'motion-safe:cible-valide' : 'grayscale opacity-50' : ''}`}>
    {membre ? <>
      {/* Petite carte (pas de nom) : l'icône d'œuf seule dans le coin, car le nom qui la porte n'est pas affiché. */}
      {membre.pokemon.marqueEclosion && !oeuf && <span className="absolute right-0 top-0 z-[1] lg:hidden"><RepereMarque /></span>}
      {animation ? <span className="carte-evo-sprite grid size-full max-h-full max-w-full overflow-hidden place-items-center lg:size-24 lg:row-span-3 [&_span]:max-h-full [&_span]:max-w-full [&_img]:max-h-full [&_img]:max-w-full">
        <SpriteEvolution ancien={spriteAffiche({ ...membre.pokemon, numero: animation.ancien })}
          nouveau={spriteAffiche({ ...membre.pokemon, numero: animation.nouveau })} nom={nom} actif shiny={membre.pokemon.shiny} />
      </span> : <Image src={spriteAffiche(membre.pokemon)} genre="sprite" alt=""
        className={`carte-evo-sprite size-auto min-h-0 min-w-0 max-h-full max-w-full lg:size-24 lg:row-span-3 ${membre.pokemon.shiny && !oeuf ? 'halo-shiny' : ''} ${classeSprite(membre.pokemon)}`} />}
      {!oeuf && <span className="absolute bottom-1 left-1 contour-texte px-1 text-base tabular-nums lg:hidden">{membre.pokemon.niveau}</span>}
      {!oeuf && membre.multiplicateur !== 1 && <span aria-label={`Avantage de type : ${libelleMultiplicateur(membre.multiplicateur)}`}
        className={`absolute right-0 top-0 contour-texte px-1 text-base tabular-nums lg:hidden ${couleursAvantage[nature(membre.multiplicateur)]}`}>{libelleMultiplicateur(membre.multiplicateur)}</span>}
      <div className="carte-equipe-identite hidden min-w-0 justify-self-stretch self-end lg:block">
        <div className="flex min-w-0 items-center justify-between gap-1">
          <strong className="block min-w-0 break-words">{nom}<RepereTags pokemon={membre.pokemon} /></strong>
          <span className="flex shrink-0 items-center">
            {membre.pokemon.pierreEternelle && retirerObjet && stase && <button type="button" aria-label={`Retirer ${stase.nom} de ${nom}`}
              title={`Retirer ${stase.nom}`} className="relative grid place-items-center p-1 hover:bg-selection after:absolute after:top-1/2 after:left-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']"
              onClick={() => retirerObjet(membre.pokemon.uid)}>
              {stase.image !== null ? <img src={stase.image} alt="" width={24} height={24} className="size-6 image-rendering-pixelated" /> : <IconeObjet image={null} nom={stase.nom} taille="petite" />}
            </button>}
            {renommer && !oeuf && <BoutonRenommer nom={nom} ouvrir={bouton => renommer(membre.pokemon.uid, bouton)} />}
          </span>
        </div><span>{oeuf ? progressionOeuf(oeuf) : `Niv. ${membre.pokemon.niveau}`}</span>
        {!oeuf && membre.multiplicateur !== 1 && <span aria-label={`Avantage de type : ${libelleMultiplicateur(membre.multiplicateur)}`}
          className={`plaque ml-1 tabular-nums ${couleursAvantage[nature(membre.multiplicateur)]}`}>{libelleMultiplicateur(membre.multiplicateur)}</span>}
      </div>
      {!oeuf && <span className="hidden justify-self-start self-start text-region-accent lg:block">{formaterDps(membre.dps)} DPS</span>}
      {!oeuf && <div className="absolute inset-x-0 bottom-0 mx-1 mb-1 lg:static lg:mx-0 lg:mb-0 lg:col-start-2 lg:w-full lg:self-start">
        <BarreXp xp={membre.pokemon.xp} maximum={membre.xpMax} nom={nom} />
      </div>}
      {!telephone && forme && evolution && <button type="button" className="carte-evo-action min-h-11 min-w-11"
        aria-label={`Faire évoluer ${nom} en ${nomAffiche(forme)}${evolution.pierre ? ` avec la ${evolution.pierre.nom}` : ''}`}
        onClick={event => evoluer?.(event.currentTarget)}>
        <span className="text-2xl" aria-hidden="true">→</span>
        <span className="flex shrink-0 items-center gap-1">
          <Image src={spriteAffiche(forme)} genre="sprite" alt="" className="size-12 max-h-full max-w-full" />
          {evolution.pierre && <span className="flex bg-surface [&_img]:size-5 [&_svg]:size-5"><IconeObjet image={evolution.pierre.image} nom={evolution.pierre.nom} taille="petite" /></span>}
        </span>
        <span className="carte-evo-nom text-sm">{nomAffiche(forme)}</span>
      </button>}
      {ouvrirFiche && !cible && <button type="button" aria-label={`Ouvrir la fiche de ${nom}`} className="absolute inset-0 z-10 min-h-11 min-w-11" onClick={event => ouvrirFiche(event.currentTarget)} />}
      {cible?.valide && <button type="button" aria-label={`Choisir ${nom}`} className="absolute inset-0 z-10 hover:bg-selection/30"
        onClick={cible.choisir} />}
    </> : <span>—</span>}
  </div>;
}
