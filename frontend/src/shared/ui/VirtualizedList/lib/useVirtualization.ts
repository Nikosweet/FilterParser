import { useEffect, useRef, useState, useCallback, useMemo } from 'react';

interface VisibleRange {
    start: number;
    end: number;
}

interface UseVirtualizationProps<T extends { id: string }> {
    items: T[];
    itemHeight: number;
    overscan: number;
    scrollContainerRef: React.RefObject<HTMLDivElement>;
    getItemId?: (item: T) => string;
}

interface UseVirtualizationReturn {
    visibleRange: VisibleRange;
    totalHeight: number;
    topSpacerHeight: number;
    handleScroll: () => void;
    itemRefsMap: React.MutableRefObject<Map<string, HTMLDivElement>>;
}

/**
 * Хук для виртуализации списка с динамическими высотами элементов
 */
export function useVirtualization<T extends { id: string }>({
    items,
    itemHeight,
    overscan,
    scrollContainerRef,
    getItemId,
}: UseVirtualizationProps<T>): UseVirtualizationReturn {
    const [visibleRange, setVisibleRange] = useState<VisibleRange>({ start: 0, end: 0 });
    const itemHeightsRef = useRef<Map<string, number>>(new Map());
    const itemRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());
    const offsetCacheRef = useRef<Map<number, number>>(new Map()); // ← Кэш смещений

    // Получение высоты элемента
    const getItemHeight = useCallback(
        (index: number): number => {
            if (index < 0 || index >= items.length) return itemHeight;

            const item = items[index];
            if (!item) return itemHeight;
            const itemId = getItemId ? getItemId(item) : item.id;
            const cachedHeight = itemHeightsRef.current.get(itemId);

            return cachedHeight !== undefined ? cachedHeight : itemHeight;
        },
        [items, itemHeight, getItemId]
    );

    useEffect(() => {
        itemRefsMap.current.forEach((element, itemId) => {
            const actualHeight = element.offsetHeight;
            if (actualHeight > 0 && actualHeight !== itemHeight) {
                itemHeightsRef.current.set(itemId, actualHeight);
                offsetCacheRef.current.clear();
            }
        });
    }, [itemHeight]);

    // Получение смещения элемента
    const getItemOffset = useCallback(
        (index: number): number => {
            if (index <= 0) return 0;
            if (index >= items.length) {
                return offsetCacheRef.current.get(items.length) || 0;
            }

            // Проверяем кэш
            const cached = offsetCacheRef.current.get(index);
            if (cached !== undefined) return cached;

            // Вычисляем от ближайшего кэшированного значения
            let startIndex = 0;
            let offset = 0;

            for (const [cachedIdx, cachedOffset] of offsetCacheRef.current) {
                if (cachedIdx < index && cachedIdx > startIndex) {
                    startIndex = cachedIdx;
                    offset = cachedOffset;
                }
            }

            for (let i = startIndex; i < index; i++) {
                offset += getItemHeight(i);
            }

            offsetCacheRef.current.set(index, offset);
            return offset;
        },
        [items.length, getItemHeight]
    );

    // TODO: Реализовать функцию calculateVisibleRange
    // Вычисляет диапазон видимых элементов на основе текущей позиции прокрутки,
    // высоты контейнера и динамических высот элементов.
    // Возвращает индексы начального и конечного элементов с учетом overscan
    // для оптимизации рендеринга виртуализированного списка
    const calculateVisibleRange = useCallback((): VisibleRange => {
        const scrollTop = scrollContainerRef.current?.scrollTop || 0;
        const containerHeight = scrollContainerRef.current?.clientHeight || 0;
        const scrollBottom = scrollTop + containerHeight;

        if (items.length === 0) {
            return { start: 0, end: 0 };
        }

        // Мой бинарный поиск :)
        let low = 0;
        let high = items.length - 1;
        let startIndex = 0;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const offset = getItemOffset(mid);
            const height = getItemHeight(mid);

            if (scrollTop < offset) {
                high = mid - 1;
            } else if (scrollTop >= offset + height) {
                low = mid + 1;
            } else {
                startIndex = mid;
                break;
            }
        }

        if (low > high) {
            startIndex = Math.min(low, items.length - 1);
        }

        // Линейный поиск
        let currentOffset = getItemOffset(startIndex);
        let endIndex = startIndex;

        while (endIndex < items.length && currentOffset < scrollBottom) {
            currentOffset += getItemHeight(endIndex);
            endIndex++;
        }

        const start = Math.max(0, startIndex - overscan);
        const end = Math.min(items.length, endIndex + overscan);

        return { start, end };
    }, [items.length, overscan, scrollContainerRef, getItemHeight, getItemOffset]);

    // Обработчик прокрутки
    const handleScroll = useCallback((): void => {
        const newRange = calculateVisibleRange();
        setVisibleRange((prev) => {
            // ↓ Предотвращаем ненужное обновление
            if (prev.start === newRange.start && prev.end === newRange.end) {
                return prev;
            }
            return newRange;
        });
    }, [calculateVisibleRange]);

    useEffect(() => {
        offsetCacheRef.current.clear();
        itemHeightsRef.current.clear();

        const newRange = calculateVisibleRange();
        setVisibleRange(newRange);
    }, [items.length, calculateVisibleRange]);

    // Общая высота всего списка
    const totalHeight = useMemo(() => {
        let sum = 0;
        for (let i = 0; i < items.length; i++) {
            sum += getItemHeight(i);
        }
        return sum;
    }, [items.length, getItemHeight]); // ← items.length вместо items

    // Высота спейсера сверху
    const topSpacerHeight = getItemOffset(visibleRange.start);

    return {
        visibleRange,
        totalHeight,
        topSpacerHeight,
        handleScroll,
        itemRefsMap,
    };
}
