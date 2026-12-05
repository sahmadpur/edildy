import { fireEvent, render, screen } from '@testing-library/react-native';
import { LikertScale } from './parts';

/** Owner feedback of 5 Dec 2026, point 26: a likert question on the phone. */
describe('LikertScale', () => {
  const options = ['Tamamilə razı deyiləm', 'Razı deyiləm', 'Neytral', 'Razıyam', 'Tamamilə razıyam'].map((label, i) => ({ id: `o${i}`, label }));

  it('shows five numbered boxes with the end labels and picks one', async () => {
    const onChange = jest.fn();
    await render(<LikertScale options={options} selected={['o3']} disabled={false} onChange={onChange} />);
    for (const n of ['1', '2', '3', '4', '5']) expect(screen.getByText(n)).toBeTruthy();
    expect(screen.getByText('Tamamilə razı deyiləm')).toBeTruthy();
    expect(screen.getByText('Tamamilə razıyam')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Razıyam' }).props.accessibilityState.selected).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Neytral' }));
    expect(onChange).toHaveBeenCalledWith(['o2']);
  });
});
