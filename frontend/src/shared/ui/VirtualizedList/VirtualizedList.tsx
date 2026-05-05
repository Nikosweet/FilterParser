import { useRef, memo, useCallback } from 'react';
import type { LogEvent } from '@introductory-assignment/common';
import { ListItem } from './ListItem/ListItem';
import { useVirtualization } from './lib/useVirtualization';
import { useExpandedItems } from './lib/useExpandedItems';
import styles from './VirtualizedList.module.css';

interface VirtualizedListProps {
    items: LogEvent[];
    allItemsNumber?: number;
    itemHeight?: number;
    overscan?: number;
    expandedItems?: Record<string, boolean>;
    onToggleExpand?: (itemId: string) => void;
}

const VirtualizedListComponent = function VirtualizedList({
    items,
    allItemsNumber,
    itemHeight = 36,
    overscan = 3,
    expandedItems: externalExpandedItems,
    onToggleExpand,
}: VirtualizedListProps): JSX.Element {
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    console.log('VirtualizedListRender');
    // Управление раскрытием элементов
    const { expandedItems, toggleExpand } = useExpandedItems({
        externalExpandedItems,
        onToggleExpand,
    });

    const getItemId: (item: LogEvent) => string = useCallback((item: LogEvent) => item.id, []);

    // Виртуализация списка
    const { visibleRange, totalHeight, topSpacerHeight, handleScroll, itemRefsMap } =
        useVirtualization({
            items,
            itemHeight,
            overscan,
            scrollContainerRef,
            getItemId,
        });

    // Видимые элементы
    const visibleItems = items.slice(visibleRange.start, visibleRange.end);

    return (
        <div ref={containerRef} className={styles.container}>
            <div
                ref={scrollContainerRef}
                className={styles.scrollContainer}
                onScroll={handleScroll}
            >
                <div className={styles.innerContainer} style={{ height: `${totalHeight}px` }}>
                    <div style={{ height: `${topSpacerHeight}px` }} />

                    {visibleItems.map((item) => {
                        const isExpanded = expandedItems[item.id] || false;

                        return (
                            <ListItem
                                key={item.id}
                                item={item}
                                itemHeight={itemHeight}
                                isExpanded={isExpanded}
                                onToggleExpand={toggleExpand}
                                onRef={(el) => {
                                    if (el) {
                                        itemRefsMap.current.set(item.id, el);
                                    } else {
                                        itemRefsMap.current.delete(item.id);
                                    }
                                }}
                            />
                        );
                    })}
                </div>
            </div>
            <div className={styles.stats}>
                Показано: {items.length}
                {allItemsNumber ? ` - Всего событий: ${allItemsNumber}` : ''}
            </div>
        </div>
    );
};

export const VirtualizedList = memo(VirtualizedListComponent);
