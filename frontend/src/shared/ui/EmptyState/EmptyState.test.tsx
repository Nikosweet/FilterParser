import { render, screen } from '@testing-library/react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
    it('рендерится с заголовком', () => {
        render(<EmptyState />);

        expect(screen.getByText('Нет данных')).toBeInTheDocument();
    });

    it('рендерится с описанием', () => {
        render(<EmptyState description='Нажмите "Выполнить запрос" для получения событий' />);

        expect(
            screen.getByText(/Нажмите.*Выполнить запрос.*для получения событий/)
        ).toBeInTheDocument();
    });

    it('содержит правильную структуру', () => {
        const { container } = render(<EmptyState description="Тестовое описание" />);

        const emptyState = container.querySelector('.emptyState');
        const content = container.querySelector('.content');
        const title = container.querySelector('.title');
        const description = container.querySelector('.description');

        expect(emptyState).toBeInTheDocument();
        expect(content).toBeInTheDocument();
        expect(title).toBeInTheDocument();
        expect(description).toBeInTheDocument();
    });
});
