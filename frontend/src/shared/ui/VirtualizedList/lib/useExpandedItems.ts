import { useState, useCallback } from 'react';

interface UseExpandedItemsProps {
    externalExpandedItems?: Record<string, boolean>;
    onToggleExpand?: (itemId: string) => void;
}

interface UseExpandedItemsReturn {
    expandedItems: Record<string, boolean>;
    toggleExpand: (itemId: string) => void;
}

/**
 * Хук для управления состоянием раскрытия элементов списка
 */
export function useExpandedItems({
    externalExpandedItems,

    onToggleExpand,
}: UseExpandedItemsProps): UseExpandedItemsReturn {
    const [internalExpandedItems, setInternalExpandedItems] = useState<Record<string, boolean>>({});
    const expandedItems = externalExpandedItems || internalExpandedItems;

    // TODO: Реализовать переключение раскрытия элемента
    // Проверить, управляется ли состояние извне (есть ли onToggleExpand)
    // Если да - делегировать управление родителю
    // Если нет - самостоятельно переключить состояние элемента в локальном хранилище
    const toggleExpand = useCallback(
        (itemId: string): void => {
            if (onToggleExpand) {
                onToggleExpand(itemId);
                return;
            } else {
                setInternalExpandedItems(
                    (prev: Record<string, boolean>): { [x: string]: boolean } => ({
                        ...prev,
                        [itemId]: !prev[itemId],
                    })
                );
            }
        },
        [onToggleExpand]
    );

    return {
        expandedItems,
        toggleExpand,
    };
}
