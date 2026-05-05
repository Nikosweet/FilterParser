import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Button } from './shared/ui/Button/Button';
import { QueryEdit } from './shared/ui/QueryEdit/QueryEdit';
import { VirtualizedList } from './shared/ui/VirtualizedList/VirtualizedList';
import { EmptyState } from './shared/ui/EmptyState';
import { useWebSocket } from './shared/hooks/useWebSocket';
import { useFilterValidation } from './shared/hooks/useFilterValidation';
import { mergeEvents } from './app/lib';
import { OLD_EVENTS_COUNT, WS_URL, VISIBLE_EVENTS } from './shared/config';
import type { LogEvent } from '@introductory-assignment/common';
import styles from './App.module.css';

export function App(): JSX.Element {
    const [hideTextarea, setHideTextarea] = useState(false);
    const [visibleEvents, setVisibleEvents] = useState<LogEvent[]>([]);
    const [allEvents, setAllEvents] = useState<LogEvent[]>([]);
    const [filterValue, setFilterValue] = useState('');
    const [appliedFilter, setAppliedFilter] = useState('');
    const pendingConnectRef = useRef(false);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

    const { isValid: isFilterValid, errorMessage } = useFilterValidation(filterValue);
    // @debug
    console.log('render');

    // URL WebSocket с фильтром
    const wsUrl: string = useMemo((): string => {
        const trimmed = appliedFilter.trim();
        if (trimmed === '') return WS_URL;
        return `${WS_URL}?filter=${encodeURIComponent(trimmed)}`;
    }, [appliedFilter]);

    // TODO: Реализовать обработку новых событий от WebSocket
    // Используйте mergeEvents, VISIBLE_EVENTS,
    const handleMessage = useCallback((newEvents: LogEvent[]): void => {
        setAllEvents((prev) => {
            const merged = mergeEvents(newEvents, prev);
            setVisibleEvents((currentVisible) => {
                const newVisible = merged.slice(0, VISIBLE_EVENTS);
                return JSON.stringify(currentVisible) !== JSON.stringify(newVisible)
                    ? newVisible
                    : currentVisible;
            });
            return merged;
        });
    }, []);

    // Инициализация WebSocket
    const { isConnected, connect, disconnect } = useWebSocket({
        url: wsUrl,
        onMessage: handleMessage,
        onError: (error: Event): void => {
            console.error('Ошибка WebSocket:', error);
        },
        onOpen: (): void => {
            // @debug
            console.log('WebSocket соединение установлено');
        },
        onClose: () => {
            console.log('WebSocket соединение закрыто');
        },
    });

    // Подключение после обновления wsUrl
    useEffect((): void => {
        if (pendingConnectRef.current) {
            connect();
            pendingConnectRef.current = false;
        }
    }, [pendingConnectRef, connect]);

    // Очистить таблицу
    const clearVirtualList: () => void = useCallback((): void => {
        setVisibleEvents([]);
        setAllEvents([]);
    }, []);

    // Показать больше старых событий
    const loadMoreEvents: () => void = useCallback((): void => {
        setVisibleEvents((prevVisibleEvents) => {
            const currentLength = prevVisibleEvents.length;
            return allEvents.slice(0, currentLength + OLD_EVENTS_COUNT);
        });
    }, [allEvents]);

    // Переключение раскрытия элемента
    const handleToggleExpand: (itemId: string) => void = useCallback((itemId: string): void => {
        setExpandedItems((prev: Record<string, boolean>): { [x: string]: boolean } => ({
            ...prev,
            [itemId]: !prev[itemId],
        }));
    }, []);

    // Переключение видимости textarea
    const toggleTextarea: () => void = useCallback((): void => {
        setHideTextarea((prev: boolean): boolean => !prev);
    }, []);

    // Перезапросить с новым фильтром
    const handleRequery: () => void = useCallback((): void => {
        disconnect();
        setVisibleEvents([]);
        setAllEvents([]);
        setAppliedFilter(filterValue);
        pendingConnectRef.current = true;
    }, [disconnect, filterValue]);

    // Выполнить/остановить запрос
    const handleExecute: () => void = useCallback((): void => {
        if (isConnected) {
            disconnect();
            return;
        }

        setVisibleEvents([]);
        setAllEvents([]);
        setAppliedFilter(filterValue);
        pendingConnectRef.current = true;
    }, [isConnected, disconnect, filterValue]);

    const hasMoreEvents: boolean = visibleEvents.length < allEvents.length;
    const isExecuteDisabled: boolean = !isConnected && !isFilterValid;
    const showError: boolean = filterValue.trim() !== '' && !isFilterValid;
    const showRequery: boolean = isConnected && filterValue !== appliedFilter && isFilterValid;

    return (
        <main className={styles.app}>
            <QueryEdit
                value={filterValue}
                onChange={setFilterValue}
                hidden={hideTextarea}
                showError={showError}
                errorMessage={errorMessage}
            />
            <div className={styles.controls}>
                <div className={styles.subcontrols}>
                    {showRequery && <Button onClick={handleRequery} text="Перезапросить" />}
                    <Button
                        onClick={handleExecute}
                        text={isConnected ? 'Остановить запрос' : 'Выполнить запрос'}
                        disabled={isExecuteDisabled}
                    />
                    <Button
                        onClick={clearVirtualList}
                        text={'Очистить'}
                        hidden={!allEvents.length}
                    />
                </div>
                <Button
                    onClick={toggleTextarea}
                    text={hideTextarea ? 'Развернуть' : 'Свернуть'}
                    variant="ghost"
                />
            </div>
            {visibleEvents.length > 0 ? (
                <div className={styles.listContainer}>
                    <VirtualizedList
                        items={visibleEvents}
                        expandedItems={expandedItems}
                        onToggleExpand={handleToggleExpand}
                        allItemsNumber={allEvents.length}
                    />
                    {hasMoreEvents && (
                        <div className={styles.loadMoreContainer}>
                            <Button
                                onClick={loadMoreEvents}
                                text={`Показать больше (еще ${Math.min(OLD_EVENTS_COUNT, allEvents.length - visibleEvents.length)} событий)`}
                            />
                        </div>
                    )}
                </div>
            ) : (
                <EmptyState
                    title="Нет данных"
                    description='Нажмите "Выполнить запрос" для получения событий'
                />
            )}
        </main>
    );
}
