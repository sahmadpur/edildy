import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { GlossaryPage } from './glossary-page';

/** Owner feedback of 5 Dec 2026, point 27. */
describe('GlossaryPage', () => {
  it('lists every term with its definition and filters as you type', async () => {
    renderWithProviders(<GlossaryPage />);
    expect(screen.getByRole('heading', { name: 'Lüğət' })).toBeInTheDocument();
    expect(screen.getAllByRole('term')).toHaveLength(25);
    await userEvent.type(screen.getByLabelText('Anlayış axtar'), 'auditor');
    expect(screen.getAllByRole('term').map((x) => x.textContent)).toEqual(expect.arrayContaining(['Audit', 'Auditor']));
    await userEvent.clear(screen.getByLabelText('Anlayış axtar'));
    await userEvent.type(screen.getByLabelText('Anlayış axtar'), 'zzzz');
    expect(screen.getByText('Bu sözə uyğun anlayış tapılmadı.')).toBeInTheDocument();
  });
});
