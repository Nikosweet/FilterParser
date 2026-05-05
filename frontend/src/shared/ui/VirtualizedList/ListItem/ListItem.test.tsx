import { render, screen, fireEvent } from '@testing-library/react';
import type { LogEvent } from '@introductory-assignment/common';
import { ListItem } from './ListItem';

describe('ListItem', () => {
    const mockItem: LogEvent = {
        id: '1',
        timestamp: 1709438400000,
        nodeName: 'button',
        event: { type: 'click' },
        parent: null,
    };

    const mockOnToggleExpand = jest.fn();
    const mockOnRef = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('рендерится без ошибок', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );
        expect(screen.getByText('click')).toBeInTheDocument();
    });

    it('отображает тип события', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );
        expect(screen.getByText('click')).toBeInTheDocument();
    });

    it('отображает иконку раскрытия', () => {
        const { rerender } = render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );
        expect(screen.getByText('▶')).toBeInTheDocument();

        rerender(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={true}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );
        expect(screen.getByText('▼')).toBeInTheDocument();
    });

    it('вызывает onToggleExpand при клике', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        const itemContent = screen.getByRole('button');
        fireEvent.click(itemContent);

        expect(mockOnToggleExpand).toHaveBeenCalledWith('1');
        expect(mockOnToggleExpand).toHaveBeenCalledTimes(1);
    });

    it('вызывает onToggleExpand при нажатии Enter', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        const itemContent = screen.getByRole('button');
        fireEvent.keyDown(itemContent, { key: 'Enter' });

        expect(mockOnToggleExpand).toHaveBeenCalledWith('1');
    });

    it('вызывает onToggleExpand при нажатии пробела', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        const itemContent = screen.getByRole('button');
        fireEvent.keyDown(itemContent, { key: ' ' });

        expect(mockOnToggleExpand).toHaveBeenCalledWith('1');
    });

    it('отображает JSON при раскрытии', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={true}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        expect(screen.getByText(/"id": "1"/)).toBeInTheDocument();
    });

    it('не отображает JSON при сворачивании', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        expect(screen.queryByText(/"id": "1"/)).not.toBeInTheDocument();
    });

    it('отображает цепочку родителей', () => {
        const itemWithParent: LogEvent = {
            ...mockItem,
            parent: { nodeName: 'form', parent: { nodeName: 'div', parent: null } },
        };

        render(
            <ListItem
                item={itemWithParent}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        expect(screen.getByText(/button > form > div/)).toBeInTheDocument();
    });

    it('обрезает длинную цепочку родителей', () => {
        const longParent = {
            nodeName: 'verylongnodename1234567890',
            parent: {
                nodeName: 'anotherlongnodename1234567890',
                parent: {
                    nodeName: 'yetanotherlongnodename1234567890',
                    parent: {
                        nodeName: 'finallongnodename1234567890',
                        parent: {
                            nodeName: 'extralongname1234567890',
                            parent: null,
                        },
                    },
                },
            },
        };

        const itemWithLongParent: LogEvent = {
            ...mockItem,
            parent: longParent,
        };

        render(
            <ListItem
                item={itemWithLongParent}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        const parentChainElement = screen.getByText(/\.\.\./);
        expect(parentChainElement).toBeInTheDocument();
        expect(parentChainElement.textContent!.length).toBeLessThanOrEqual(103);
    });

    it('форматирует timestamp корректно', () => {
        render(
            <ListItem
                item={mockItem}
                itemHeight={36}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        // Проверяем, что timestamp отформатирован в локальный формат
        expect(screen.getByText(/03\.03\.2024/)).toBeInTheDocument();
    });

    it('применяет минимальную высоту', () => {
        const { container } = render(
            <ListItem
                item={mockItem}
                itemHeight={100}
                isExpanded={false}
                onToggleExpand={mockOnToggleExpand}
                onRef={mockOnRef}
            />
        );

        const itemElement = container.querySelector('[style*="min-height: 100px"]');
        expect(itemElement).toBeInTheDocument();
    });
});
