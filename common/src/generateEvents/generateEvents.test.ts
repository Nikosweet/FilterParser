import { generateEvents, SUBSCRIPTION_TYPES, type SubscriptionTypeName } from './generateEvents';

const VALID_EVENT_TYPES = ['click', 'focus', 'blur', 'mount', 'unmount'];

function assertValidEvent(event: unknown): void {
    expect(event).toBeDefined();
    expect(typeof (event as { id: string }).id).toBe('string');
    expect(typeof (event as { timestamp: number }).timestamp).toBe('number');
    expect(typeof (event as { nodeName: string }).nodeName).toBe('string');
    const ev = (event as { event: { type: string }; parent: unknown }).event;
    expect(ev).toBeDefined();
    expect(VALID_EVENT_TYPES).toContain(ev.type);
    const parent = (event as { parent: unknown }).parent;
    if (parent !== null) {
        expect(typeof (parent as { nodeName: string }).nodeName).toBe('string');
        assertValidParentChain((parent as { parent: unknown }).parent);
    }
}

function assertValidParentChain(p: unknown): void {
    if (p === null) return;
    expect(typeof (p as { nodeName: string }).nodeName).toBe('string');
    assertValidParentChain((p as { parent: unknown }).parent);
}

describe('generateEvents', () => {
    it('returns empty array for count <= 0', () => {
        expect(generateEvents(0)).toEqual([]);
        expect(generateEvents(-1)).toEqual([]);
    });

    it('returns exactly count events', () => {
        expect(generateEvents(1)).toHaveLength(1);
        expect(generateEvents(5)).toHaveLength(5);
        expect(generateEvents(20)).toHaveLength(20);
    });

    it('each event has valid structure and event type', () => {
        const events = generateEvents(10);
        events.forEach((e) => assertValidEvent(e));
    });

    it('timestamps are strictly increasing', () => {
        const events = generateEvents(10);
        for (let i = 1; i < events.length; i++) {
            expect(events[i].timestamp).toBeGreaterThan(events[i - 1].timestamp);
        }
    });

    it('with deterministic random that always breaks after 1 step, first event is always mount MainPage', () => {
        const alwaysBreakEarly = (): number => 0;
        const events = generateEvents(3, alwaysBreakEarly);
        expect(events).toHaveLength(3);
        expect(events[0].nodeName).toBe('MainPage');
        expect(events[0].event.type).toBe('mount');
        expect(events[1].nodeName).toBe('MainPage');
        expect(events[1].event.type).toBe('mount');
        expect(events[2].nodeName).toBe('MainPage');
        expect(events[2].event.type).toBe('mount');
    });

    it('with deterministic random that never breaks early, scenario runs in order', () => {
        const neverBreakEarly = (): number => 0.999;
        const events = generateEvents(5, neverBreakEarly);
        expect(events).toHaveLength(5);
        expect(events[0].nodeName).toBe('MainPage');
        expect(events[0].event.type).toBe('mount');
        expect(events[1].nodeName).toBe('Sidebar');
        expect(events[1].event.type).toBe('mount');
        expect(events[2].nodeName).toBe('OpenPaymentModalButton');
        expect(events[2].event.type).toBe('mount');
        expect(events[3].nodeName).toBe('OpenPaymentModalButton');
        expect(events[3].event.type).toBe('click');
        expect(events[4].nodeName).toBe('PaymentModal');
        expect(events[4].event.type).toBe('mount');
    });

    it('can produce an aborted session: only page mount then stop', () => {
        let callCount = 0;
        const breakAfterFirstSession = (): number => {
            callCount++;
            return callCount === 1 ? 0 : 0.999;
        };
        const events = generateEvents(2, breakAfterFirstSession);
        expect(events).toHaveLength(2);
        expect(events[0].event.type).toBe('mount');
        expect(events[0].nodeName).toBe('MainPage');
        expect(events[1].event.type).toBe('mount');
        expect(events[1].nodeName).toBe('MainPage');
    });

    it('SubscriptionType click has additionalInfo.type in BASE | PRO | LEGEND', () => {
        const events = generateEvents(15);
        const subscriptionClicks = events.filter(
            (e) => e.nodeName === 'SubscriptionType' && e.event.type === 'click'
        );
        subscriptionClicks.forEach((e) => {
            expect(e.event.additionalInfo).toBeDefined();
            const type = (e.event.additionalInfo as { type: string }).type;
            expect(SUBSCRIPTION_TYPES).toContain(type as SubscriptionTypeName);
        });
    });

    it('blur has additionalInfo.sum in 1..5000', () => {
        const events = generateEvents(15);
        const blurs = events.filter((e) => e.event.type === 'blur');
        blurs.forEach((e) => {
            expect(e.event.additionalInfo).toBeDefined();
            const sum = (e.event.additionalInfo as { sum: number }).sum;
            expect(sum).toBeGreaterThanOrEqual(1);
            expect(sum).toBeLessThanOrEqual(5000);
        });
    });

    it('PaymentButton click has additionalInfo.sum and currency', () => {
        const events = generateEvents(15);
        const paymentClicks = events.filter(
            (e) => e.nodeName === 'PaymentButton' && e.event.type === 'click'
        );
        paymentClicks.forEach((e) => {
            expect(e.event.additionalInfo).toBeDefined();
            expect(typeof (e.event.additionalInfo as { sum: number }).sum).toBe('number');
            expect((e.event.additionalInfo as { currency: string }).currency).toBe('RUB');
        });
    });
});
