import { render, screen, fireEvent } from '@testing-library/react';
import { Textarea } from './Textarea';

describe('Textarea', () => {
    it('рендерится без ошибок', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} />);
        expect(screen.getByPlaceholderText('Введите текст...')).toBeInTheDocument();
    });

    it('отображает переданное значение', () => {
        const handleChange = jest.fn();
        render(<Textarea value="Тестовый текст" onChange={handleChange} />);
        expect(screen.getByDisplayValue('Тестовый текст')).toBeInTheDocument();
    });

    it('вызывает onChange при вводе текста', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} />);
        const textarea = screen.getByPlaceholderText('Введите текст...');
        fireEvent.change(textarea, { target: { value: 'Новый текст' } });
        expect(handleChange).toHaveBeenCalledWith('Новый текст');
    });

    it('отображает кастомный placeholder', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} placeholder="Кастомный placeholder" />);
        expect(screen.getByPlaceholderText('Кастомный placeholder')).toBeInTheDocument();
    });

    it('применяет количество строк', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} rows={10} />);
        const textarea = screen.getByPlaceholderText('Введите текст...');
        expect(textarea).toHaveAttribute('rows', '10');
    });

    it('применяет className', () => {
        const handleChange = jest.fn();
        const { container } = render(
            <Textarea value="" onChange={handleChange} className="custom-class" />
        );
        const textarea = container.querySelector('.custom-class');
        expect(textarea).toBeInTheDocument();
    });

    it('применяет дополнительные HTML атрибуты', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} data-testid="custom-textarea" />);
        const textarea = screen.getByTestId('custom-textarea');
        expect(textarea).toBeInTheDocument();
    });

    it('применяет rows по умолчанию', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} />);
        const textarea = screen.getByPlaceholderText('Введите текст...');
        expect(textarea).toHaveAttribute('rows', '4');
    });

    it('применяет placeholder по умолчанию', () => {
        const handleChange = jest.fn();
        render(<Textarea value="" onChange={handleChange} />);
        expect(screen.getByPlaceholderText('Введите текст...')).toBeInTheDocument();
    });
});
