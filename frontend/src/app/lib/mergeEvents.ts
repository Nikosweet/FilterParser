import type { LogEvent } from '@introductory-assignment/common';

/**
 * Объединяет новые и старые события, удаляя дубликаты по ID.
 * Новые события имеют приоритет над старыми.
 * Результат отсортирован по timestamp (сначала новые, потом старые).
 *
 * @param newEvents - Массив новых событий
 * @param oldEvents - Массив старых событий
 * @returns Объединённый массив событий без дубликатов, отсортированный по timestamp (убывание)
 */
export const mergeEvents = (newEvents: LogEvent[], oldEvents: LogEvent[]): LogEvent[] => {
    return Object.values(
        oldEvents.concat(newEvents).reduce(
            (acc, event) => {
                acc[event.id] = event;
                return acc;
            },
            {} as Record<LogEvent['id'], LogEvent>
        )
    ).sort((a, b) => b.timestamp - a.timestamp);
};
