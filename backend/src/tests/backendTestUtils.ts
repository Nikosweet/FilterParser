import { createServer } from 'node:http';
import type { Server } from 'node:http';

export const HOST = '127.0.0.1';

interface TestServerContext {
    server: Server;
    closeWss: () => Promise<void>;
    stopPoller: () => void;
    port: number;
}

interface CreateTestServerOptions {
    pollIntervalMs: number;
    isBackendEnabled?: boolean;
    logsApiUrl?: string;
    logsApiAuthorization?: string;
}

const DEFAULT_TEST_ENV = {
    POLL_INTERVAL_MS: '100',
    IS_BACKEND_ENABLED: 'false',
    LOGS_API_URL: `http://${HOST}:65535/logs`,
    LOGS_API_AUTHORIZATION: 'Bearer test-default-token',
} as const;

function setDefaultWsTestEnv(
    overrides: Partial<Record<keyof typeof DEFAULT_TEST_ENV, string>> = {}
): void {
    const envValues = {
        ...DEFAULT_TEST_ENV,
        ...overrides,
    };
    process.env.POLL_INTERVAL_MS = envValues.POLL_INTERVAL_MS;
    process.env.IS_BACKEND_ENABLED = envValues.IS_BACKEND_ENABLED;
    process.env.LOGS_API_URL = envValues.LOGS_API_URL;
    process.env.LOGS_API_AUTHORIZATION = envValues.LOGS_API_AUTHORIZATION;
}

export async function createTestServer(
    options: CreateTestServerOptions
): Promise<TestServerContext> {
    const { pollIntervalMs, isBackendEnabled = false, logsApiUrl, logsApiAuthorization } = options;
    jest.resetModules();
    setDefaultWsTestEnv({
        POLL_INTERVAL_MS: String(pollIntervalMs),
        IS_BACKEND_ENABLED: String(isBackendEnabled),
        ...(logsApiUrl !== undefined && { LOGS_API_URL: logsApiUrl }),
        ...(logsApiAuthorization !== undefined && { LOGS_API_AUTHORIZATION: logsApiAuthorization }),
    });

    const { attachWebSocketServer } = await import('../wsServer');

    const server = createServer((_req, res) => {
        res.writeHead(200);
        res.end('ok');
    });

    const { wss, poller } = attachWebSocketServer(server);

    await new Promise<void>((resolve) => {
        server.listen(0, resolve);
    });

    const address = server.address();
    if (!address || typeof address === 'string') {
        throw new Error('Не удалось получить порт тестового сервера');
    }

    return {
        server,
        stopPoller: () => poller.stop(),
        closeWss: () =>
            new Promise<void>((resolve) => {
                wss.close(() => resolve());
            }),
        port: address.port,
    };
}

export async function closeTestServer(ctx: TestServerContext): Promise<void> {
    ctx.stopPoller();
    await ctx.closeWss();
    await new Promise<void>((resolve) => {
        ctx.server.close(() => resolve());
    });
}

export function clearWsTestEnv(): void {
    delete process.env.POLL_INTERVAL_MS;
    delete process.env.IS_BACKEND_ENABLED;
    delete process.env.LOGS_API_URL;
    delete process.env.LOGS_API_AUTHORIZATION;
}

export function isParentChainValid(parent: unknown): boolean {
    if (parent === null) return true;
    if (typeof parent !== 'object') return false;

    const maybeParent = parent as { nodeName?: unknown; parent?: unknown };
    if (typeof maybeParent.nodeName !== 'string') return false;

    return isParentChainValid(maybeParent.parent ?? null);
}
