import WebSocket from 'ws';
import { generateEvents } from '@introductory-assignment/common';
import {
    clearWsTestEnv,
    closeTestServer,
    createTestServer,
    HOST,
    isParentChainValid,
} from './backendTestUtils';

describe('Бекенд: подключение и поток данных', () => {
    afterEach(() => {
        clearWsTestEnv();
    });

    it('отправляет несколько событий с интервалом POLL_INTERVAL_MS', async () => {
        const pollIntervalMs = 80;
        const ctx = await createTestServer({ pollIntervalMs });
        const ws = new WebSocket(`ws://${HOST}:${ctx.port}`);
        const receivedAt: number[] = [];
        const payloadSizes: number[] = [];

        try {
            await new Promise<void>((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                    reject(new Error('Не дождались трёх сообщений по WebSocket'));
                }, 3000);

                ws.on('message', (rawMessage: WebSocket.RawData) => {
                    receivedAt.push(Date.now());
                    const payload = JSON.parse(String(rawMessage)) as unknown[];
                    payloadSizes.push(payload.length);

                    if (receivedAt.length >= 3) {
                        clearTimeout(timeoutId);
                        resolve();
                    }
                });

                ws.on('error', (error: Error) => {
                    clearTimeout(timeoutId);
                    reject(error);
                });
            });

            expect(receivedAt).toHaveLength(3);
            expect(payloadSizes[0]).toBeGreaterThan(0);
            expect(payloadSizes[1]).toBeGreaterThan(0);
            expect(payloadSizes[2]).toBeGreaterThan(0);

            const firstInterval = receivedAt[1] - receivedAt[0];
            const secondInterval = receivedAt[2] - receivedAt[1];

            expect(firstInterval).toBeGreaterThanOrEqual(pollIntervalMs - 30);
            expect(secondInterval).toBeGreaterThanOrEqual(pollIntervalMs - 30);
        } finally {
            ws.close();
            await closeTestServer(ctx);
        }
    });

    it('отдаёт события формата generateEvents', async () => {
        const ctx = await createTestServer({ pollIntervalMs: 80 });
        const ws = new WebSocket(`ws://${HOST}:${ctx.port}`);

        try {
            const message = await new Promise<unknown[]>((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                    reject(new Error('Не дождались сообщения с событиями'));
                }, 3000);

                ws.on('message', (rawMessage: WebSocket.RawData) => {
                    clearTimeout(timeoutId);
                    resolve(JSON.parse(String(rawMessage)) as unknown[]);
                });

                ws.on('error', (error: Error) => {
                    clearTimeout(timeoutId);
                    reject(error);
                });
            });

            expect(Array.isArray(message)).toBe(true);
            expect(message.length).toBeGreaterThan(0);

            const sampleEvents = generateEvents(200);
            const allowedNodeNames = new Set(sampleEvents.map((event) => event.nodeName));
            const allowedEventTypes = new Set(sampleEvents.map((event) => event.event.type));

            const firstEvent = message[0] as {
                id?: unknown;
                timestamp?: unknown;
                nodeName?: unknown;
                event?: { type?: unknown; additionalInfo?: unknown };
                parent?: unknown;
            };

            expect(typeof firstEvent.id).toBe('string');
            expect(typeof firstEvent.timestamp).toBe('number');
            expect(typeof firstEvent.nodeName).toBe('string');
            expect(allowedNodeNames.has(String(firstEvent.nodeName))).toBe(true);

            expect(firstEvent.event).toBeDefined();
            const eventType = firstEvent.event?.type;
            expect(typeof eventType).toBe('string');
            if (typeof eventType === 'string') {
                expect(
                    allowedEventTypes.has(
                        eventType as (typeof sampleEvents)[number]['event']['type']
                    )
                ).toBe(true);
            }

            if (firstEvent.event?.additionalInfo !== undefined) {
                expect(typeof firstEvent.event.additionalInfo).toBe('object');
                expect(firstEvent.event.additionalInfo).not.toBeNull();
            }

            expect(isParentChainValid(firstEvent.parent ?? null)).toBe(true);
        } finally {
            ws.close();
            await closeTestServer(ctx);
        }
    });
});
