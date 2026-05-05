import { mergeEvents } from './mergeEvents';
import type { LogEvent } from '@introductory-assignment/common';

describe('mergeEvents', () => {
    const createEvent = (id: string, eventType: string): LogEvent => ({
        id,
        timestamp: Date.now(),
        nodeName: 'div',
        event: {
            type: eventType as 'click' | 'focus' | 'blur' | 'mount' | 'unmount',
        },
        parent: null,
    });

    it('объединяет новые и старые события', () => {
        const newEvents = [createEvent('1', 'click'), createEvent('2', 'focus')];
        const oldEvents = [createEvent('3', 'blur'), createEvent('4', 'mount')];

        const result = mergeEvents(newEvents, oldEvents);

        expect(result).toHaveLength(4);
        expect(result.map((e) => e.id).sort()).toEqual(['1', '2', '3', '4']);
    });

    it('удаляет дубликаты по ID', () => {
        const newEvents = [createEvent('1', 'click'), createEvent('2', 'focus')];
        const oldEvents = [createEvent('1', 'blur'), createEvent('3', 'mount')];

        const result = mergeEvents(newEvents, oldEvents);

        expect(result).toHaveLength(3);
        expect(result.map((e) => e.id)).toEqual(['1', '2', '3']);
    });

    it('новые события имеют приоритет над старыми', () => {
        const newEvents = [createEvent('1', 'click')];
        const oldEvents = [createEvent('1', 'blur')];

        const result = mergeEvents(newEvents, oldEvents);

        expect(result).toHaveLength(1);
        expect(result[0]?.event.type).toBe('click');
    });

    it('работает с пустым массивом новых событий', () => {
        const newEvents: LogEvent[] = [];
        const oldEvents = [createEvent('1', 'click'), createEvent('2', 'focus')];

        const result = mergeEvents(newEvents, oldEvents);

        expect(result).toHaveLength(2);
        expect(result.map((e) => e.id)).toEqual(['1', '2']);
    });

    it('работает с пустым массивом старых событий', () => {
        const newEvents = [createEvent('1', 'click'), createEvent('2', 'focus')];
        const oldEvents: LogEvent[] = [];

        const result = mergeEvents(newEvents, oldEvents);

        expect(result).toHaveLength(2);
        expect(result.map((e) => e.id)).toEqual(['1', '2']);
    });

    it('работает с двумя пустыми массивами', () => {
        const result = mergeEvents([], []);

        expect(result).toHaveLength(0);
    });
});
