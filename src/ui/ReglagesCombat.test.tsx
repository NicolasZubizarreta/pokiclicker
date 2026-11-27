// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReglagesArret } from '../core/sauvegarde-types';
import { ActionsCombat } from './ActionsCombat';

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.setAttribute('open', ''); } },
    close: { configurable: true, value(this: HTMLDialogElement) {
      this.removeAttribute('open'); this.dispatchEvent(new Event('close'));
    } },
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const sac = { accessible: true, total: 0, ouvrir: null };

it("propose le lien de l'auto-clic dans les réglages de l'arrêt quand il est fourni", () => {
  const arret: ReglagesArret = { actif: true, commun: false, peuCommun: false, rare: true,
    tresRare: true, legendaire: true, shiny: true, nouveau: true };
  const regler = vi.fn();
  render(<ActionsCombat autoAttaque basculerAutoAttaque={vi.fn()} arret={arret} reglerArret={vi.fn()}
    lienAutoClic={{ lie: false, regler }} sac={sac} />);
  fireEvent.click(screen.getByRole('button', { name: "Réglage de l'arrêt auto" }));
  const lie = screen.getByRole('switch', { name: "Auto-clic lié à l'attaque auto" });
  expect(lie.getAttribute('aria-checked')).toBe('false');
  expect(screen.getAllByRole('switch')).toHaveLength(9);
  fireEvent.click(lie);
  expect(regler).toHaveBeenCalledWith(true);
});

it("pilote les préférences par props et rend le focus après le dialogue et Échap", () => {
  const arret: ReglagesArret = { actif: true, commun: false, peuCommun: false, rare: true,
    tresRare: true, legendaire: true, shiny: true, nouveau: true };
  const basculer = vi.fn();
  const regler = vi.fn();
  const props = { basculerAutoAttaque: basculer, reglerArret: regler, lienAutoClic: { lie: false, regler: vi.fn() }, sac };
  const vue = render(<ActionsCombat {...props} autoAttaque arret={arret} />);
  const auto = screen.getByRole('button', { name: 'Attaque auto' });
  expect(auto.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(auto);
  expect(basculer).toHaveBeenCalledOnce();
  const actif = screen.getByRole('button', { name: 'Arrêt auto' });
  expect(actif.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(actif);
  expect(regler).toHaveBeenLastCalledWith({ actif: false });
  const ouvrir = screen.getByRole('button', { name: "Réglage de l'arrêt auto" });
  ouvrir.focus();
  fireEvent.click(ouvrir);
  const dialogue = screen.getByRole('dialog', { name: "Réglage de l'arrêt auto" });
  // 8 interrupteurs de l'arrêt (« Tous » et 7 types), plus le lien de l'auto-clic.
  expect(screen.getAllByRole('switch')).toHaveLength(9);
  const options = [['Commun', 'commun'], ['Peu commun', 'peuCommun'], ['Rare', 'rare'],
    ['Très rare', 'tresRare'], ['Légendaire', 'legendaire'], ['Chromatique', 'shiny'],
    ['Nouveau Pokémon', 'nouveau']] as const;
  for (const [nom, cle] of options) {
    const interrupteur = screen.getByRole('switch', { name: nom });
    expect(interrupteur.getAttribute('aria-checked')).toBe(String(arret[cle]));
    fireEvent.click(interrupteur);
    expect(regler).toHaveBeenLastCalledWith({ [cle]: !arret[cle] });
  }
  // « Tous » : décoché tant qu'un type manque, il les coche tous ; coché, il les décoche tous.
  const tous = screen.getByRole('switch', { name: 'Tous' });
  expect(tous.getAttribute('aria-checked')).toBe('false');
  fireEvent.click(tous);
  expect(regler).toHaveBeenLastCalledWith({ commun: true, peuCommun: true, rare: true, tresRare: true,
    legendaire: true, shiny: true, nouveau: true });
  screen.getByRole('switch', { name: 'Rare' }).focus();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
  expect(dialogue.hasAttribute('open')).toBe(false);
  expect(document.activeElement).toBe(ouvrir);
  fireEvent.click(ouvrir);
  screen.getByRole('switch', { name: 'Commun' }).focus();
  fireEvent(dialogue, new Event('cancel', { cancelable: true }));
  expect(dialogue.hasAttribute('open')).toBe(false);
  expect(document.activeElement).toBe(ouvrir);
  vue.rerender(<ActionsCombat {...props} autoAttaque={false} arret={{ ...arret, actif: false, commun: true }} />);
  expect(auto.getAttribute('aria-pressed')).toBe('false');
  expect(actif.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(ouvrir);
  expect(screen.getByRole('switch', { name: 'Commun' }).getAttribute('aria-checked')).toBe('true');
  const toutCoche = { ...arret, commun: true, peuCommun: true };
  vue.rerender(<ActionsCombat {...props} autoAttaque arret={toutCoche} />);
  expect(screen.getByRole('switch', { name: 'Tous' }).getAttribute('aria-checked')).toBe('true');
  fireEvent.click(screen.getByRole('switch', { name: 'Tous' }));
  expect(regler).toHaveBeenLastCalledWith({ commun: false, peuCommun: false, rare: false, tresRare: false,
    legendaire: false, shiny: false, nouveau: false });
  expect(vue.container.querySelector('.bg-action')).toBeNull();
});
