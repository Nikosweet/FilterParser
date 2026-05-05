import type { LogEvent, ParentNode } from './types';

const PAGE_NAMES = ['MainPage', 'SubscriptionPage', 'AboutUsPage'] as const;
const SIDEBAR_NODE = 'Sidebar';
const OPEN_PAYMENT_BUTTON = 'OpenPaymentModalButton';
const PAYMENT_MODAL = 'PaymentModal';
const SUBSCRIPTION_TYPE = 'SubscriptionType';
const PAYMENT_BUTTON = 'PaymentButton';
const PAYMENT_SUM_INPUT = 'PaymentSumInput';
const CLOSE_MODAL_BUTTON = 'ClosePaymentModalButton';

const PAYMENT_SUM_MAX = 5000;

export const SUBSCRIPTION_TYPES = ['BASE', 'PRO', 'LEGEND'] as const;
export type SubscriptionTypeName = (typeof SUBSCRIPTION_TYPES)[number];

/** Суммы по типам подписки (в рублях). */
export const SUBSCRIPTION_SUMS: Record<SubscriptionTypeName, number> = {
    BASE: 500,
    PRO: 3000,
    LEGEND: 5000,
};

/** Строит цепочку родителей: chain = [ближайший, …, корень], результат — ближайший родитель с вложенными. */
function makeParent(chain: string[]): ParentNode | null {
    if (chain.length === 0) return null;
    let current: ParentNode | null = null;
    for (let i = chain.length - 1; i >= 0; i--) {
        const nodeName = chain[i];
        if (nodeName === undefined) {
            throw new Error('Некорректная цепочка родителей');
        }
        current = { nodeName, parent: current };
    }
    return current;
}

function makeId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/** Описание шага сценария: узел, тип события и цепочка родителей. additionalInfo или getAdditionalInfo задают данные события. */
interface ScenarioStep {
    nodeName: string;
    eventType: LogEvent['event']['type'];
    parentChain: string[];
    additionalInfo?: Record<string, unknown>;
    getAdditionalInfo?: (random: RandomSource) => Record<string, unknown>;
}

/** Источник случайности: функция, возвращающая число в [0, 1). Для тестов можно передать детерминированную. */
export type RandomSource = () => number;

function randomSubscriptionType(random: RandomSource): SubscriptionTypeName {
    const i = Math.floor(random() * SUBSCRIPTION_TYPES.length);
    const type = SUBSCRIPTION_TYPES[i];
    if (type === undefined) {
        throw new Error('Некорректный индекс типа подписки');
    }
    return type;
}

function randomSumUpTo(max: number, random: RandomSource): number {
    return Math.floor(random() * max) + 1;
}

/** Сумма для PaymentButton: чаще из тарифов подписок (BASE/PRO/LEGEND), иначе случайная до PAYMENT_SUM_MAX. */
function randomPaymentSum(random: RandomSource): number {
    const useSubscription = random() < 0.7;
    if (useSubscription) {
        const type = randomSubscriptionType(random);
        return SUBSCRIPTION_SUMS[type];
    }
    return randomSumUpTo(PAYMENT_SUM_MAX, random);
}

/** parentChain: от ближайшего родителя к корню [immediate, …, root]. */
const PAYMENT_SCENARIO_STEPS: ScenarioStep[] = [
    { nodeName: PAGE_NAMES[0], eventType: 'mount', parentChain: [] },
    { nodeName: SIDEBAR_NODE, eventType: 'mount', parentChain: [PAGE_NAMES[0]] },
    {
        nodeName: OPEN_PAYMENT_BUTTON,
        eventType: 'mount',
        parentChain: [SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: OPEN_PAYMENT_BUTTON,
        eventType: 'click',
        parentChain: [SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    { nodeName: PAYMENT_MODAL, eventType: 'mount', parentChain: [SIDEBAR_NODE, PAGE_NAMES[0]] },
    {
        nodeName: SUBSCRIPTION_TYPE,
        eventType: 'mount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: PAYMENT_SUM_INPUT,
        eventType: 'mount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: PAYMENT_BUTTON,
        eventType: 'mount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: SUBSCRIPTION_TYPE,
        eventType: 'click',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
        getAdditionalInfo: (random) => ({ type: randomSubscriptionType(random) }),
    },
    {
        nodeName: PAYMENT_SUM_INPUT,
        eventType: 'blur',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
        getAdditionalInfo: (random) => ({ sum: randomSumUpTo(PAYMENT_SUM_MAX, random) }),
    },
    {
        nodeName: PAYMENT_BUTTON,
        eventType: 'click',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
        getAdditionalInfo: (random) => ({ sum: randomPaymentSum(random), currency: 'RUB' }),
    },
    {
        nodeName: PAYMENT_SUM_INPUT,
        eventType: 'unmount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: PAYMENT_BUTTON,
        eventType: 'unmount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: SUBSCRIPTION_TYPE,
        eventType: 'unmount',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    {
        nodeName: CLOSE_MODAL_BUTTON,
        eventType: 'click',
        parentChain: [PAYMENT_MODAL, SIDEBAR_NODE, PAGE_NAMES[0]],
    },
    { nodeName: PAYMENT_MODAL, eventType: 'unmount', parentChain: [SIDEBAR_NODE, PAGE_NAMES[0]] },
];

function stepToEvent(step: ScenarioStep, timestamp: number, random: RandomSource): LogEvent {
    const parent = makeParent(step.parentChain);
    const additionalInfo =
        step.getAdditionalInfo !== undefined ? step.getAdditionalInfo(random) : step.additionalInfo;
    return {
        id: makeId(),
        timestamp,
        nodeName: step.nodeName,
        event: {
            type: step.eventType,
            ...(additionalInfo && { additionalInfo }),
        },
        parent,
    };
}

/**
 * Генерирует связанные события оплатного сценария.
 * Сценарий может обрываться на любом шаге (например, страница вмонтировалась, но пользователь больше ничего не сделал).
 * Генерация идёт сессиями: каждая сессия — это префикс сценария случайной длины от 1 до полного; затем при необходимости начинается новая сессия.
 *
 * @param count — сколько событий сгенерировать
 * @param random — опциональный источник случайности (по умолчанию Math.random), для тестов можно передать детерминированную функцию
 */
export function generateEvents(count: number, random: RandomSource = Math.random): LogEvent[] {
    if (count <= 0) return [];

    const result: LogEvent[] = [];
    const baseTime = Date.now() - count * 2000;
    let emitted = 0;

    while (emitted < count) {
        const remaining = count - emitted;
        const maxSteps = Math.min(remaining, PAYMENT_SCENARIO_STEPS.length);
        const sessionLength = maxSteps === 1 ? 1 : 1 + Math.floor(random() * maxSteps);

        for (let i = 0; i < sessionLength && emitted < count; i++) {
            const step = PAYMENT_SCENARIO_STEPS[i];
            if (!step) {
                break;
            }
            result.push(stepToEvent(step, baseTime + emitted * 2000, random));
            emitted++;
        }
    }

    return result;
}
