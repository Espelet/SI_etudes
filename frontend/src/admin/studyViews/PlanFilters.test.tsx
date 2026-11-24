import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { PlanFilters } from './PlanFilters';
import { emptyDateFilter } from './temporal';
it('cumule plusieurs choix dans un filtre sans perdre les autres critères', () => {
  function Example() {
    const [values, setValues] = useState<Record<string, string>>({
      nature: 'ETO',
    });
    return (
      <>
        <PlanFilters
          central
          values={values}
          options={{
            site: [
              { id: 'a', label: 'Site A' },
              { id: 'b', label: 'Site B' },
            ],
          }}
          onChange={(key, value) => setValues({ ...values, [key]: value })}
          date={emptyDateFilter}
          onDate={() => {}}
        />
        <output>{JSON.stringify(values)}</output>
      </>
    );
  }
  render(<Example />);
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Site / BE' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Site A' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Site B' }));
  expect(screen.getByRole('checkbox', { name: 'Site A' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Site B' })).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(screen.getByRole('status')).toHaveTextContent('ETO');
  expect(screen.getByRole('status')).toHaveTextContent('[\\"a\\",\\"b\\"]');
});
