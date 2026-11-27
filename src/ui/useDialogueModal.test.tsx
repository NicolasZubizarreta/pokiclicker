// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useDialogueModal, useDialogueModalMonte, useDialogueModalMonteLayout } from './useDialogueModal';

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: vi.fn(function (this: HTMLDialogElement) { this.setAttribute('open', ''); }) },
    close: { configurable: true, value: vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open'); this.dispatchEvent(new Event('close'));
    }) },
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Monte({ action }: { action(): void }) {
  const { dialogueRef, onCancel } = useDialogueModalMonte(action, fenetre => fenetre.querySelector('button')?.focus());
  return <dialog ref={dialogueRef} onCancel={onCancel}><button>Fermer</button></dialog>;
}

function Layout({ action }: { action(): void }) {
  const { dialogueRef, onCancel } = useDialogueModalMonteLayout(action);
  return <dialog ref={dialogueRef} onCancel={onCancel}><button>Fermer</button></dialog>;
}

function AuClic() {
  const { dialogueRef, fermer, onCancel } = useDialogueModal();
  return <><button onClick={() => dialogueRef.current?.showModal()}>Ouvrir</button>
    <dialog ref={dialogueRef} onCancel={onCancel}><button onClick={fermer}>Fermer</button></dialog></>;
}

it('ouvre avant le focus initial et ferme avant de rendre le focus au démontage', () => {
  const origine = document.createElement('button');
  document.body.append(origine);
  origine.focus();
  const focusOrigine = vi.spyOn(origine, 'focus');
  const focusInitial = vi.spyOn(HTMLElement.prototype, 'focus');
  const vue = render(<Monte action={vi.fn()} />);
  const fenetre = screen.getByRole('dialog');
  expect(fenetre.hasAttribute('open')).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fermer' }));
  expect(vi.mocked(HTMLDialogElement.prototype.showModal).mock.invocationCallOrder[0])
    .toBeLessThan(focusInitial.mock.invocationCallOrder[0]!);
  vue.unmount();
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalledOnce();
  expect(fenetre.hasAttribute('open')).toBe(false);
  expect(document.activeElement).toBe(origine);
  expect(vi.mocked(HTMLDialogElement.prototype.close).mock.invocationCallOrder[0])
    .toBeLessThan(focusOrigine.mock.invocationCallOrder[0]!);
  origine.remove();
});

it('ne rend pas le focus à une origine disparue', () => {
  const origine = document.createElement('button');
  document.body.append(origine);
  origine.focus();
  const focus = vi.spyOn(origine, 'focus');
  const vue = render(<Monte action={vi.fn()} />);
  origine.remove();
  vue.unmount();
  expect(focus).not.toHaveBeenCalled();
});

it.each([Monte, Layout])('empêche Échap et appelle la dernière action sans rouvrir (%s)', Composant => {
  const ancienne = vi.fn();
  const courante = vi.fn();
  const vue = render(<Composant action={ancienne} />);
  const fenetre = screen.getByRole<HTMLDialogElement>('dialog');
  fenetre.close();
  vue.rerender(<Composant action={courante} />);
  expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalledOnce();
  expect(fenetre.hasAttribute('open')).toBe(false);
  const evenement = new Event('cancel', { cancelable: true });
  fireEvent(fenetre, evenement);
  expect(evenement.defaultPrevented).toBe(true);
  expect(ancienne).not.toHaveBeenCalled();
  expect(courante).toHaveBeenCalledOnce();
});

it('ouvre et ferme aussi sans les méthodes natives de dialogue', () => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: undefined },
    close: { configurable: true, value: undefined },
  });
  const vue = render(<Monte action={vi.fn()} />);
  expect(screen.getByRole('dialog').hasAttribute('open')).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fermer' }));
  expect(() => vue.unmount()).not.toThrow();
});

it('attend le clic et ferme sur Échap sans action fournie', () => {
  render(<AuClic />);
  expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
  const fenetre = screen.getByRole('dialog');
  const evenement = new Event('cancel', { cancelable: true });
  fireEvent(fenetre, evenement);
  expect(evenement.defaultPrevented).toBe(true);
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalledOnce();
  expect(fenetre.hasAttribute('open')).toBe(false);
});
