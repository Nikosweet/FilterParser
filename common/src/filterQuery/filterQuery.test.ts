import { parseFilterQuery } from './parser';
import { matchesFilter } from './evaluator';
import type { FilterNode } from './types';

interface TestEvent {
    id: string;
    timestamp: number;
    nodeName: string;
    event: { type: string; additionalInfo?: { sum: number; currency: string } };
    parent: { nodeName: string; parent: null } | null;
}

const paymentClick: TestEvent = {
    id: '1',
    timestamp: 1000,
    nodeName: 'PaymentButton',
    event: { type: 'click', additionalInfo: { sum: 3000, currency: 'RUB' } },
    parent: { nodeName: 'PaymentModal', parent: null },
};

const sidebarMount: TestEvent = {
    id: '2',
    timestamp: 2000,
    nodeName: 'Sidebar',
    event: { type: 'mount' },
    parent: null,
};

const inputFocus: TestEvent = {
    id: '3',
    timestamp: 3000,
    nodeName: 'Input',
    event: { type: 'focus', additionalInfo: { sum: 500, currency: 'RUB' } },
    parent: { nodeName: 'Form', parent: null },
};

const allEvents: TestEvent[] = [paymentClick, sidebarMount, inputFocus];

function applyFilter(query: string, events: TestEvent[]): TestEvent[] {
    const result = parseFilterQuery(query);
    if (!result.success) throw new Error(result.error);
    return events.filter((event) =>
        matchesFilter(event as unknown as Record<string, unknown>, result.ast as FilterNode | null)
    );
}

describe('filterQuery pipeline', () => {
    test('фильтр по простому полю', () => {
        const result = applyFilter('nodeName = "PaymentButton"', allEvents);
        expect(result).toEqual([paymentClick]);
    });

    test('фильтр по вложенному полю', () => {
        const result = applyFilter('event.type = "click"', allEvents);
        expect(result).toEqual([paymentClick]);
    });

    test('числовое сравнение', () => {
        const result = applyFilter('event.additionalInfo.sum > 1000', allEvents);
        expect(result).toEqual([paymentClick]);
    });

    test('оператор AND — оба условия совпадают', () => {
        const result = applyFilter(
            'nodeName = "PaymentButton" AND event.type = "click"',
            allEvents
        );
        expect(result).toEqual([paymentClick]);
    });

    test('оператор AND — условия противоречат', () => {
        const result = applyFilter(
            'nodeName = "PaymentButton" AND event.type = "mount"',
            allEvents
        );
        expect(result).toEqual([]);
    });

    test('оператор OR', () => {
        const result = applyFilter('nodeName = "PaymentButton" OR nodeName = "Sidebar"', allEvents);
        expect(result).toEqual([paymentClick, sidebarMount]);
    });

    test('пустой фильтр — пропускает все события', () => {
        const result = parseFilterQuery('');
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.ast).toBeNull();
        }

        const filtered = applyFilter('', allEvents);
        expect(filtered).toEqual(allEvents);
    });

    test('невалидный фильтр — возвращает ошибку', () => {
        const result = parseFilterQuery('nodeName ==');
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error).toBeDefined();
        }
    });

    test('оператор неравенства', () => {
        const result = applyFilter('event.type != "click"', allEvents);
        expect(result).toEqual([sidebarMount, inputFocus]);
    });

    test('несуществующее поле — не проходит фильтр', () => {
        const result = applyFilter('event.additionalInfo.sum > 0', [sidebarMount]);
        expect(result).toEqual([]);
    });
});
