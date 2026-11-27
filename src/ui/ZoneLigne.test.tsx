// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ZoneLigne } from './ZoneLigne';

afterEach(cleanup);

it('adapte les marques et les textes au nombre d’étapes de la zone', () => {
  const { container } = render(<ZoneLigne etape={3} etapes={6} precedente={null} suivante={null} aller={vi.fn()} />);
  const marques = container.querySelectorAll('.zone-marque');
  expect(marques).toHaveLength(6);
  expect(container.querySelectorAll('.zone-marque-boss')).toHaveLength(1);
  expect(marques[5]?.classList.contains('zone-marque-boss')).toBe(true);
  expect(screen.getByText('3/6')).toBeTruthy();
  expect(screen.getByText('Étape 3 sur 6')).toBeTruthy();
});

it.each(['Obtiens le badge Marais.', null])('explique une destination fermée sans attendre un clic : %s', raison => {
  render(<ZoneLigne etape={10} precedente={null} suivante={{ id: 'suite', nom: 'Route 2', ouverte: false, raison }} aller={vi.fn()} />);
  expect(screen.getByRole('button', { name: 'Suivant : Route 2' }).getAttribute('aria-disabled')).toBe('true');
  expect(screen.getByText(raison ?? 'Bats le boss pour avancer.')).toBeTruthy();
});
