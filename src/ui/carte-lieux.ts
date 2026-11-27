import positionsCarte from '../../data/regions/kanto/carte-positions.json';
import { centreForme } from './carte-geometrie';
import type { Point } from './carte-geometrie';
import type { EtatForme } from './store';
import type { FormeCarte } from '../core/monde';

export const ZONE_CELADOPOLE = 'kanto.arene-de-celadopole';
export const nomAccessible = (f: EtatForme) => f.numero === null || f.numero <= 0 ? f.nom : `${f.nom} (Zone ${f.numero})`;
// Positions des repères sur l'image, en fractions de sa largeur et de sa hauteur (data/regions/kanto/carte-positions.json).
export const positions = positionsCarte as Record<string, Point>;
export const centreDe = (f: EtatForme): Point => {
  const p = f.zone ? positions[f.zone] : undefined;
  return p ? { x: p.x * 16, y: p.y * 9 } : centreForme(f.forme);
};
// Le vol part du repère de la zone actuelle : on le représente par un petit cercle posé dessus.
export const formeDepart = (f: EtatForme): FormeCarte => {
  const c = centreDe(f);
  return { zone: f.zone, nom: f.nom, teinte: f.forme.teinte, forme: 'cercle', x: c.x / 16, y: c.y / 9, r: 0.01 };
};
