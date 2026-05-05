import { render, screen } from '@testing-library/react';
import type { LogEvent } from '@introductory-assignment/common';
import { VirtualizedList } from './VirtualizedList';

// Мокируем useVirtualization
jest.mock('./lib/useVirtualization', () => ({
    useVirtualization: jest.fn(({ items }) => {
        const itemRefsMap = { current: new Map() };
        return {
            visibleRange: { start: 0, end: Math.min(items.length, 10) },
            totalHeight: items.length * 36,
            topSpacerHeight: 0,
            handleScroll: jest.fn(),
            itemRefsMap,
        };
    }),
}));

describe('VirtualizedList', () => {
    const mockEvents: LogEvent[] = [
        {
            id: '1',
            timestamp: 1709438400000,
            nodeName: 'button',
            event: { type: 'click' },
            parent: null,
        },
        {
            id: '2',
            timestamp: 1709438401000,
            nodeName: 'input',
            event: { type: 'focus', additionalInfo: { value: 'test' } },
            parent: { nodeName: 'form', parent: null },
        },
        {
            id: '3',
            timestamp: 1709438402000,
            nodeName: 'div',
            event: { type: 'mount' },
            parent: { nodeName: 'section', parent: { nodeName: 'main', parent: null } },
        },
    ];

    it('рендерится без ошибок', () => {
        render(<VirtualizedList items={mockEvents} />);
        expect(screen.getByText(/Показано:/)).toBeInTheDocument();
    });

    it('отображает количество событий', () => {
        render(<VirtualizedList items={mockEvents} />);
        expect(screen.getByText(/Показано: 3/)).toBeInTheDocument();
    });

    it('отображает тип события', () => {
        render(<VirtualizedList items={mockEvents} />);
        expect(screen.getByText('click')).toBeInTheDocument();
    });

    it('отображает имя элемента', () => {
        render(<VirtualizedList items={mockEvents} />);
        expect(screen.getByText(/button/)).toBeInTheDocument();
    });

    it('работает с пустым массивом', () => {
        render(<VirtualizedList items={[]} />);
        expect(screen.getByText(/Показано: 0/)).toBeInTheDocument();
    });

    it('рендерит события с разными типами', () => {
        const events: LogEvent[] = [
            {
                id: '1',
                timestamp: Date.now(),
                nodeName: 'button',
                event: { type: 'click' },
                parent: null,
            },
            {
                id: '2',
                timestamp: Date.now(),
                nodeName: 'input',
                event: { type: 'focus' },
                parent: null,
            },
            {
                id: '3',
                timestamp: Date.now(),
                nodeName: 'div',
                event: { type: 'blur' },
                parent: null,
            },
            {
                id: '4',
                timestamp: Date.now(),
                nodeName: 'component',
                event: { type: 'mount' },
                parent: null,
            },
            {
                id: '5',
                timestamp: Date.now(),
                nodeName: 'component',
                event: { type: 'unmount' },
                parent: null,
            },
        ];

        // Увеличиваем overscan, чтобы все элементы были видны в тесте
        render(<VirtualizedList items={events} overscan={10} />);
        expect(screen.getByText('click')).toBeInTheDocument();
        expect(screen.getByText('focus')).toBeInTheDocument();
        expect(screen.getByText('blur')).toBeInTheDocument();
        expect(screen.getByText('mount')).toBeInTheDocument();
        expect(screen.getByText('unmount')).toBeInTheDocument();
    });
});
