import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ChartFrame } from './ChartFrame';
import { chartPalette, heatColor, heatSteps } from './palette';

function luminance(color: string) {
  const hex = color.slice(1);
  const parts = [0, 2, 4]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return parts[0] * 0.2126 + parts[1] * 0.7152 + parts[2] * 0.0722;
}
function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
it('emploie exclusivement les couleurs officielles pour les paliers et borne uniquement leur couleur', () => {
  const require = createRequire(`${process.cwd()}/package.json`);
  const css = readFileSync(
    require.resolve('@gouvfr/dsfr/dist/dsfr.css'),
    'utf8',
  );
  for (const step of heatSteps)
    expect(css).toContain(`--${step.token}: ${step.color};`);
  expect(heatColor(0, 100)).toBe(heatSteps[0].color);
  expect(heatColor(50, 100)).toBe(heatSteps[2].color);
  expect(heatColor(100, 100)).toBe(heatSteps[4].color);
  expect(heatColor(250, 100)).toBe(heatSteps[4].color);
  expect(heatColor(50, 0)).toBe(chartPalette.empty);
});
it('mesure au moins 4,5:1 pour les textes et 3:1 pour les séries graphiques sur leurs fonds', () => {
  for (const background of [
    ...heatSteps.map((s) => s.color),
    chartPalette.empty,
    chartPalette.background,
    chartPalette.selected,
  ]) {
    expect(contrast(chartPalette.text, background)).toBeGreaterThanOrEqual(4.5);
  }
  for (const foreground of [
    chartPalette.before,
    chartPalette.load,
    chartPalette.capacity,
    chartPalette.excess,
  ]) {
    for (const background of [chartPalette.background, chartPalette.selected])
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3);
  }
});
it('nomme la figure et relie son alternative accessible au clavier avec source et horodatage', () => {
  render(
    <ChartFrame
      title="Charge mensuelle"
      source="SI Études"
      updatedAt={Date.UTC(2026, 8, 1)}
      alternativeId="values"
    >
      <div id="values" tabIndex={0}>
        Valeurs en heures
      </div>
    </ChartFrame>,
  );
  expect(
    screen.getByRole('figure', { name: 'Charge mensuelle' }),
  ).toBeVisible();
  expect(screen.getByText(/Source : SI Études/)).toBeVisible();
  fireEvent.click(
    screen.getByRole('link', { name: 'Consulter les valeurs du graphique' }),
  );
  expect(screen.getByText('Valeurs en heures')).toHaveFocus();
});
