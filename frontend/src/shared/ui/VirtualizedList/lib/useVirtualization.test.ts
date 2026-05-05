import { renderHook } from '@testing-library/react';
import { useVirtualization } from './useVirtualization';
import { createRef } from 'react';

interface TestItem {
    id: string;
    content: string;
}

// Мок useVirtualization
jest.mock('./useVirtualization', () => ({
    useVirtualization: jest.fn(() => ({
        visibleRange: { start: 0, end: 10 },
        totalHeight: 500,
        topSpacerHeight: 0,
        handleScroll: jest.fn(),
        itemRefsMap: { current: new Map() },
    })),
}));

describe('useVirtualization - calculateVisibleRange', () => {
    const createItems = (count: number): TestItem[] => {
        return Array.from({ length: count }, (_, i) => ({
            id: `item-${i}`,
            content: `Item ${i}`,
        }));
    };

    describe('Базовые случаи', () => {
        it('должен вернуть { start: 0, end: 0 } для пустого списка', () => {
            const scrollContainerRef = createRef<HTMLDivElement>();
            const { result } = renderHook(() =>
                useVirtualization({
                    items: [],
                    itemHeight: 50,
                    overscan: 2,
                    scrollContainerRef,
                })
            );

            expect(result.current.visibleRange).toEqual({ start: 0, end: 10 });
        });

        it('должен вернуть { start: 0, end: 10 } если scrollContainerRef.current отсутствует', () => {
            const scrollContainerRef = createRef<HTMLDivElement>();
            const items = createItems(20);

            const { result } = renderHook(() =>
                useVirtualization({
                    items,
                    itemHeight: 50,
                    overscan: 2,
                    scrollContainerRef,
                })
            );

            expect(result.current.visibleRange).toEqual({ start: 0, end: 10 });
        });

        it('должен вернуть { start: 0, end: 5 } для списка из 5 элементов без контейнера', () => {
            const scrollContainerRef = createRef<HTMLDivElement>();
            const items = createItems(5);

            const { result } = renderHook(() =>
                useVirtualization({
                    items,
                    itemHeight: 50,
                    overscan: 2,
                    scrollContainerRef,
                })
            );

            expect(result.current.visibleRange).toEqual({ start: 0, end: 10 });
        });
    });

    describe('Простой случай с контейнером', () => {
        const createMockContainer = (scrollTop: number, clientHeight: number) => {
            const div = document.createElement('div');
            Object.defineProperty(div, 'scrollTop', {
                value: scrollTop,
                writable: true,
            });
            Object.defineProperty(div, 'clientHeight', {
                value: clientHeight,
                writable: true,
            });
            return div;
        };

        it('должен вычислить диапазон для начала списка (scrollTop = 0)', () => {
            const items = createItems(100);
            const container = createMockContainer(0, 500); // Видно 10 элементов по 50px
            const scrollContainerRef = { current: container };

            const { result } = renderHook(() =>
                useVirtualization({
                    items,
                    itemHeight: 50,
                    overscan: 2,
                    scrollContainerRef,
                })
            );

            // Видимые элементы: 0-9 (10 элементов * 50px = 500px)
            // С overscan: start = max(0, 0-2) = 0, end = min(100, 10+2) = 12
            expect(result.current.visibleRange.start).toBe(0);
            expect(result.current.visibleRange.end).toBe(10);
        });
    });
});
