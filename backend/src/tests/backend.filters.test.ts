import WebSocket from 'ws';

import { clearWsTestEnv, closeTestServer, createTestServer, HOST } from './backendTestUtils';

describe('Бекенд: фильтры', () => {
    afterEach(() => {
        clearWsTestEnv();
    });

    it('закрывает соединение с кодом 1008 при некорректном filter', async () => {
        const ctx = await createTestServer({ pollIntervalMs: 80 });
        const ws = new WebSocket(`ws://${HOST}:${ctx.port}/?filter=(`);

        try {
            const closeCode = await new Promise<number>((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                    reject(new Error('Не дождались закрытия соединения с кодом ошибки'));
                }, 3000);

                ws.on('close', (code: number) => {
                    clearTimeout(timeoutId);
                    resolve(code);
                });

                ws.on('error', (error: Error) => {
                    clearTimeout(timeoutId);
                    reject(error);
                });
            });

            expect(closeCode).toBe(1008);
        } finally {
            ws.close();
            await closeTestServer(ctx);
        }
    });
});
