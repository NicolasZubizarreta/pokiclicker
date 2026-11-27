import messages from '../../data/messages.json';
import donnees from '../../data/objets.json';
import { evaluer } from './conditions';
import type { EtatMonde, ResultatCondition } from './conditions';
import type { chargerMonde } from './monde';
import { reglages } from './reglages';

export type Objet = {
  id: string; nom: string; description: string; prix: number;
  type: 'consommable' | 'amelioration'; zone: string | null;
  boutique: 'shop' | 'mall' | 'casino' | null; sansInflation: boolean;
  inventaire: string | null; image: string | null;
  categorie: 'balles' | 'soins' | 'equipement'; sac: string | null;
};
type MondeBoutique = Pick<ReturnType<typeof chargerMonde>, 'zonesOuvertes'>;
type MondeCentre = Pick<ReturnType<typeof chargerMonde>, 'lieu' | 'zone'>;
type RegionBoutique = {
  argent: number; inventaire: Readonly<Record<string, number>>; ameliorations: readonly string[];
};
export type ResultatAchat<R> = { ok: true; region: R } | { ok: false; raison: string };

export function chargerObjets(): Objet[] {
  return structuredClone(donnees) as Objet[];
}

export function prixObjet(objet: Objet, { badges, palier }: { badges: number; palier: boolean }): number {
  const base = objet.type === 'consommable' && !objet.sansInflation
    ? Math.floor(objet.prix * (1 + badges * reglages.boutique.inflationParBadge)) : objet.prix;
  return palier ? Math.floor(base * reglages.boutique.remise) : base;
}

export function accesShop(monde: MondeBoutique, etat: EtatMonde): ResultatCondition {
  return monde.zonesOuvertes(etat).some(zone => zone.id === reglages.shop.zone)
    ? { ok: true } : { ok: false, raison: reglages.shop.raison };
}

export function accesSac(monde: MondeBoutique, etat: EtatMonde): ResultatCondition {
  return monde.zonesOuvertes(etat).some(zone => zone.id === reglages.sac.zone)
    ? { ok: true } : { ok: false, raison: reglages.sac.raison };
}

export function accesCentre(monde: MondeCentre, etat: EtatMonde): ResultatCondition {
  const condition = monde.lieu(reglages.centre.lieu).si;
  return condition ? evaluer(condition, etat, { nomZone: id => monde.zone(id).nom }) : { ok: true };
}

export function objetsDuCentre(objets: readonly Objet[], monde: MondeCentre, etat: EtatMonde): Objet[] {
  if (!accesCentre(monde, etat).ok) return [];
  return reglages.centre.objets.map(id => {
    const objet = objets.find(objet => objet.id === id);
    if (!objet) throw new Error(`Objet du centre manquant : ${id}`);
    return objet;
  });
}

export function objetsDuShop(objets: readonly Objet[], monde: MondeBoutique, etat: EtatMonde): Objet[] {
  if (!accesShop(monde, etat).ok) return [];
  const ouvertes = new Set(monde.zonesOuvertes(etat).map(zone => zone.id));
  return objets.filter(objet => objet.boutique === 'shop' && objet.zone !== null
    && ouvertes.has(objet.zone) && !reglages.boutique.reportes.includes(objet.id));
}

// Quantité d'achat : « − » et « + » tournent de 1 à la quantité maximale et inversement ; « +10 » s'arrête au maximum.
export const quantiteMoins = (quantite: number): number => quantite <= 1 ? reglages.boutique.quantiteMax : quantite - 1;
export const quantitePlus = (quantite: number): number => quantite >= reglages.boutique.quantiteMax ? 1 : quantite + 1;
export const quantitePlusDix = (quantite: number): number => Math.min(reglages.boutique.quantiteMax, quantite + 10);

/** Le plus grand achat permis : l'argent compte (division entière), la limite d'achat aussi ; au moins 1 pour garder une quantité valide. */
export function quantiteMaximale(prix: number, argent: number): number {
  if (!(prix > 0)) return reglages.boutique.quantiteMax;
  return Math.max(1, Math.min(reglages.boutique.quantiteMax, Math.floor(argent / prix)));
}

export function acheter<R extends RegionBoutique>(region: R, objet: Objet, quantite: number, prix: number): ResultatAchat<R> {
  if (!Number.isInteger(quantite) || quantite < 1 || quantite > reglages.boutique.quantiteMax
    || (objet.type === 'amelioration' && quantite !== 1)) {
    return { ok: false, raison: messages.objets.quantiteInvalide };
  }
  if (objet.type === 'amelioration' && region.ameliorations.includes(objet.id)) {
    return { ok: false, raison: 'Déjà possédé.' };
  }
  const cout = prix * quantite;
  if (region.argent < cout) return { ok: false, raison: messages.argent.insuffisant };
  if (objet.type === 'consommable') {
    const cle = objet.inventaire;
    if (cle == null) throw new Error(`Clé d’inventaire manquante pour l’objet : ${objet.id}`);
    return { ok: true, region: { ...region, argent: region.argent - cout,
      inventaire: { ...region.inventaire, [cle]: (region.inventaire[cle] ?? 0) + quantite } } };
  }
  return { ok: true, region: { ...region, argent: region.argent - cout,
    ameliorations: [...region.ameliorations, objet.id] } };
}

export function objetsActifs(region: Pick<RegionBoutique, 'ameliorations'>): string[] {
  return region.ameliorations.map(id => 'objet:' + id);
}

export function contenuSac(region: Pick<RegionBoutique, 'inventaire' | 'ameliorations'>,
  objets: readonly Objet[], monde: MondeBoutique, etat: EtatMonde): Objet[] {
  if (!accesSac(monde, etat).ok) return [];
  const ouvertes = new Set(monde.zonesOuvertes(etat).map(zone => zone.id));
  return objets.filter(objet => objet.type === 'amelioration'
    ? region.ameliorations.includes(objet.id)
    : objet.sac === 'toujours' || (objet.sac !== null && ouvertes.has(objet.sac))
      || (objet.inventaire !== null && (region.inventaire[objet.inventaire] ?? 0) > 0));
}
