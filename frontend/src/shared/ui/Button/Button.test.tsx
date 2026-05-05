import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button', () => {
    it('renders text and calls onClick', async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();

        render(<Button onClick={onClick} text="Ping backend" />);

        const button = screen.getByRole('button', { name: 'Ping backend' });
        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('renders with default (non-ghost) style', () => {
        const onClick = jest.fn();
        const { container } = render(<Button onClick={onClick} text="Test" />);
        const button = container.querySelector('button');
        expect(button?.className).not.toContain('ghost');
    });

    it('renders with ghost style when variant is ghost', () => {
        const onClick = jest.fn();
        const { container } = render(<Button onClick={onClick} text="Test" variant="ghost" />);
        const button = container.querySelector('button');
        expect(button?.className).toContain('ghost');
    });
});
