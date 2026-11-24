import { useState } from 'react';
import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
  Badge,
  Checkbox,
  Button,
  Input,
  Message,
  Modal,
  Select,
  Table,
  Tabs,
  Tag,
  Textarea,
} from './index';

it('relie les erreurs et aides au champ, conserve sa valeur et applique les contraintes natives', () => {
  const { rerender } = render(
    <Input
      label="Charge (h)"
      hint="Deux décimales maximum"
      required
      type="number"
      min={0}
      step="0.01"
      defaultValue="12.5"
      error="Charge trop élevée"
    />,
  );
  const input = screen.getByRole('spinbutton', { name: 'Charge (h)' });
  expect(input).toHaveAccessibleDescription(
    /Deux décimales maximum.*Charge trop élevée/,
  );
  expect(input).toHaveAttribute('aria-invalid', 'true');
  fireEvent.change(input, { target: { value: '-1' } });
  expect(input).toBeInvalid();
  rerender(
    <Input
      label="Charge (h)"
      hint="Deux décimales maximum"
      required
      type="number"
      min={0}
      step="0.01"
      defaultValue="12.5"
      success="Charge acceptée"
    />,
  );
  expect(input).not.toHaveAttribute('aria-invalid');
  expect(input).toHaveValue(-1);
  expect(input).toHaveAccessibleDescription(/Charge acceptée/);
});

it('ne partage pas les identifiants de deux champs de même libellé', () => {
  render(
    <>
      <Input label="Commentaire" />
      <Textarea label="Commentaire" />
    </>,
  );
  const [input, textarea] = screen.getAllByRole('textbox', {
    name: 'Commentaire',
  });
  expect(input.id).not.toBe(textarea.id);
  expect(input.getAttribute('aria-describedby')).not.toBe(
    textarea.getAttribute('aria-describedby'),
  );
});

it('permet de sélectionner puis de soumettre une valeur métier sans choisir implicitement la première option', () => {
  const save = vi.fn();
  function Form() {
    const [value, setValue] = useState('');
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save(value);
        }}
      >
        <Select
          label="Nature"
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
        >
          <option value="eto">ETO</option>
          <option value="expertise">Expertise</option>
        </Select>
        <Button type="submit" priority="primary">
          Créer
        </Button>
      </form>
    );
  }
  render(<Form />);
  const select = screen.getByRole('combobox', { name: 'Nature' });
  expect(select).toHaveValue('');
  expect(select).toBeInvalid();
  fireEvent.change(select, { target: { value: 'expertise' } });
  fireEvent.click(screen.getByRole('button', { name: 'Créer' }));
  expect(save).toHaveBeenCalledWith('expertise');
});

it('un bouton ordinaire ne soumet pas le formulaire et une action occupée ne peut pas être relancée', () => {
  const submit = vi.fn(),
    action = vi.fn();
  render(
    <form onSubmit={submit}>
      <Button onClick={action}>Aperçu</Button>
      <Button type="submit" busy>
        Enregistrer
      </Button>
    </form>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Aperçu' }));
  expect(action).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Enregistrer' })).toHaveAttribute(
    'aria-busy',
    'true',
  );
});

it('distingue badge non interactif, tag sélectionnable et suppression de filtre', () => {
  const remove = vi.fn();
  function Filters() {
    const [selected, setSelected] = useState(false);
    return (
      <>
        <Badge label="En cours" />
        <Tag
          kind="selectable"
          label="Urgentes"
          selected={selected}
          onSelect={() => setSelected(!selected)}
        />
        <Tag kind="removable" label="Site : Lyon" onRemove={remove} />
      </>
    );
  }
  render(<Filters />);
  expect(screen.queryByRole('button', { name: 'En cours' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Urgentes' }));
  expect(screen.getByRole('button', { name: 'Urgentes' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Retirer le filtre : Site : Lyon' }),
  );
  expect(remove).toHaveBeenCalledOnce();
});

it('sépare les annonces d’erreur, de succès et les explications statiques', () => {
  render(
    <>
      <Message severity="error" title="Enregistrement impossible">
        Réessayer.
      </Message>
      <Message severity="success">Enregistré</Message>
      <Message severity="info" announce={false}>
        Explication du formulaire
      </Message>
    </>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Enregistrement impossible',
  );
  expect(screen.getByRole('status')).toHaveTextContent('Enregistré');
  expect(screen.getAllByRole('status')).toHaveLength(1);
});

it('nomme le tableau et sa région défilable sans empêcher les actions dans les cellules', () => {
  const open = vi.fn();
  render(
    <Table caption="Études du site" compact fixedHeader maxHeight={400}>
      <thead>
        <tr>
          <th scope="col">Étude</th>
          <th scope="col">Charge (h)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <Button onClick={open}>Ouvrir ETU-1</Button>
          </td>
          <td>50</td>
        </tr>
      </tbody>
    </Table>,
  );
  const table = screen.getByRole('table', { name: 'Études du site' });
  expect(
    screen.getByRole('region', { name: 'Études du site' }),
  ).toHaveAttribute('tabindex', '0');
  expect(within(table).getAllByRole('columnheader')).toHaveLength(2);
  fireEvent.click(within(table).getByRole('button', { name: 'Ouvrir ETU-1' }));
  expect(open).toHaveBeenCalledOnce();
});

it('relie les onglets et panneaux et permet une navigation clavier sans soumettre le formulaire', () => {
  const submit = vi.fn();
  function Views() {
    const [value, setValue] = useState('portfolio');
    return (
      <form onSubmit={submit}>
        <Tabs
          label="Pilotage"
          value={value}
          onChange={setValue}
          items={[
            { value: 'portfolio', label: 'Portefeuille' },
            { value: 'plan', label: 'Plan de charges' },
          ]}
        >
          <p>
            {value === 'portfolio' ? 'Liste des études' : 'Charges mensuelles'}
          </p>
        </Tabs>
      </form>
    );
  }
  render(<Views />);
  const first = screen.getByRole('tab', { name: 'Portefeuille' });
  const second = screen.getByRole('tab', { name: 'Plan de charges' });
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(second).toHaveFocus();
  fireEvent.click(second);
  const panel = screen.getByRole('tabpanel', { name: 'Plan de charges' });
  expect(second).toHaveAttribute('aria-controls', panel.id);
  expect(panel).toHaveTextContent('Charges mensuelles');
  expect(screen.queryByText('Liste des études')).toBeNull();
  expect(submit).not.toHaveBeenCalled();
  fireEvent.keyDown(second, { key: 'Home' });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowLeft' });
  expect(second).toHaveFocus();
});

it('nomme la modale, déplace le focus puis le restitue après Échap', async () => {
  function Edit() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Modifier</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Modifier la charge"
        >
          <Input label="Heures" />
        </Modal>
      </>
    );
  }
  render(<Edit />);
  const trigger = screen.getByRole('button', { name: 'Modifier' });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Modifier la charge' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(dialog).toContainElement(document.activeElement as HTMLElement);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(trigger).toHaveFocus();
});

it('empêche la fermeture d’une modale pendant une sauvegarde', () => {
  const close = vi.fn();
  render(
    <Modal open closeDisabled onClose={close} title="Sauvegarde">
      <p>En cours</p>
    </Modal>,
  );
  expect(screen.getByRole('button', { name: 'Fermer' })).toBeDisabled();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(close).not.toHaveBeenCalled();
});

it('conserve l’état du contenu contrôlé lors du changement d’onglet et isole les identifiants de plusieurs groupes', () => {
  function Content({ value }: { value: string }) {
    const [text, setText] = useState('');
    return (
      <Input
        label={`Filtre ${value}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    );
  }
  function Views() {
    const [value, setValue] = useState('a');
    return (
      <Tabs
        label="Vues"
        value={value}
        onChange={setValue}
        items={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      >
        <Content value={value} />
      </Tabs>
    );
  }
  render(
    <>
      <Views />
      <Views />
    </>,
  );
  const groups = screen.getAllByRole('tablist', { name: 'Vues' });
  const first = within(groups[0]).getByRole('tab', { name: 'B' });
  expect(first.id).not.toBe(
    within(groups[1]).getByRole('tab', { name: 'B' }).id,
  );
  fireEvent.change(screen.getAllByRole('textbox', { name: 'Filtre a' })[0], {
    target: { value: 'Site A' },
  });
  fireEvent.click(first);
  expect(screen.getByRole('textbox', { name: 'Filtre b' })).toHaveValue(
    'Site A',
  );
  expect(screen.getByRole('textbox', { name: 'Filtre a' })).toHaveValue('');
});

it('la case à cocher conserve une valeur de formulaire sans soumission immédiate', () => {
  const save = vi.fn();
  function Form() {
    const [active, setActive] = useState(true);
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save(active);
        }}
      >
        <Checkbox
          label="Compte actif"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
        <Button type="submit">Enregistrer</Button>
      </form>
    );
  }
  render(<Form />);
  const checkbox = screen.getByRole('checkbox', { name: 'Compte actif' });
  expect(checkbox).toBeChecked();
  fireEvent.click(checkbox);
  expect(checkbox).not.toBeChecked();
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(save).toHaveBeenCalledWith(false);
});
