import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as EvenementPointeur } from 'react';
import { deplacer, vueInitiale, zoomer } from './carte-geometrie';
import type { Point, Vue } from './carte-geometrie';
import { reglages } from '../core/reglages';

export function useGestesCarte(telephone: boolean, choisirRepere: (zone: string | null) => void, selectionner: (zone: string | null) => void) {
  const [vue, changerVue] = useState(vueInitiale);
  const [largeur, mesurer] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const pointeurs = useRef(new Map<number, Point>());
  const origine = useRef<Point | null>(null);
  const zoneTouchee = useRef<string | null>(null);
  const glissement = useRef(false);

  useEffect(() => {
    const element = svg.current!;
    const taille = () => {
      const rect = element.getBoundingClientRect();
      mesurer(telephone || !rect.height ? rect.width : Math.min(rect.width, rect.height * 16 / 9));
    };
    taille();
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(taille);
    observateur?.observe(element);
    window.addEventListener('resize', taille);
    const molette = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      if (!rect.width) return;
      changerVue(v => zoomer(v, Math.exp(-event.deltaY / reglages.carte.diviseurMolette), {
        x: v.x + (event.clientX - rect.left) * v.largeur / rect.width,
        y: v.y + (event.clientY - rect.top) * v.hauteur / rect.height,
      }));
    };
    if (!telephone) element.addEventListener('wheel', molette, { passive: false });
    return () => {
      observateur?.disconnect();
      window.removeEventListener('resize', taille);
      if (!telephone) element.removeEventListener('wheel', molette);
    };
  }, [telephone]);

  function commencer(event: EvenementPointeur<SVGSVGElement>) {
    if (event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!pointeurs.current.size) {
      origine.current = point; glissement.current = false;
      zoneTouchee.current = (event.target as Element).closest('[data-zone]')?.getAttribute('data-zone') ?? null;
    }
    pointeurs.current.set(event.pointerId, point);
    if (pointeurs.current.size > 1) glissement.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function bouger(event: EvenementPointeur<SVGSVGElement>) {
    const avant = [...pointeurs.current.values()];
    const ancien = pointeurs.current.get(event.pointerId);
    if (!ancien) return;
    const point = { x: event.clientX, y: event.clientY };
    pointeurs.current.set(event.pointerId, point);
    if (origine.current && Math.hypot(point.x - origine.current.x, point.y - origine.current.y) > reglages.carte.seuilGlissementPx) glissement.current = true;
    if (!glissement.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const apres = [...pointeurs.current.values()];
    changerVue(v => {
      const convertir = (p: Point, vue: Vue) => ({ x: vue.x + (p.x - rect.left) * vue.largeur / rect.width, y: vue.y + (p.y - rect.top) * vue.hauteur / rect.height });
      if (avant.length === 2) {
        const milieu = (ps: Point[]) => ({ x: (ps[0]!.x + ps[1]!.x) / 2, y: (ps[0]!.y + ps[1]!.y) / 2 });
        const distance = (ps: Point[]) => Math.hypot(ps[0]!.x - ps[1]!.x, ps[0]!.y - ps[1]!.y);
        const debut = milieu(avant), fin = milieu(apres);
        const agrandie = zoomer(v, distance(avant) ? distance(apres) / distance(avant) : 1, convertir(debut, v));
        return deplacer(agrandie, (debut.x - fin.x) * agrandie.largeur / rect.width, (debut.y - fin.y) * agrandie.hauteur / rect.height);
      }
      return deplacer(v, (ancien.x - point.x) * v.largeur / rect.width, (ancien.y - point.y) * v.hauteur / rect.height);
    });
  }

  function terminer(event: EvenementPointeur<SVGSVGElement>) {
    if (event.type !== 'pointerup') glissement.current = true;
    if (pointeurs.current.has(event.pointerId) && !glissement.current && zoneTouchee.current) choisirRepere(zoneTouchee.current);
    if (pointeurs.current.has(event.pointerId) && !glissement.current && !zoneTouchee.current) selectionner(null);
    pointeurs.current.delete(event.pointerId);
  }

  function perdreCapture(event: EvenementPointeur<SVGSVGElement>) {
    pointeurs.current.delete(event.pointerId);
  }

  return { vue, largeur, svg, glissement, commencer, bouger, terminer, perdreCapture };
}
