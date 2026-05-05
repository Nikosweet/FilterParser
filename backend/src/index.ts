import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { attachWebSocketServer } from './wsServer';
import { logger } from './pkg/logger';
import { setCorsHeaders, sendJson } from './pkg/server';
import { handleEvents, handlePing, handleHello } from './routes/index';
import { routes } from './config/routes';

const port = Number(process.env.PORT ?? 3001);

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const { method, url } = req;

    setCorsHeaders(res);

    if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    if (method === 'GET' && url === routes.EVENTS) {
        return handleEvents(req, res);
    }

    if (method === 'GET' && url === routes.PING) {
        return handlePing(req, res);
    }

    if (method === 'POST' && url === routes.HELLO) {
        return handleHello(req, res);
    }

    sendJson(res, 404, { success: false, error: 'Not found' });
}

export const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    handleRequest(req, res).catch((err: Error) => {
        logger.error({ err: err.message }, 'Ошибка обработки запроса');
        sendJson(res, 500, { success: false, error: 'Internal server error' });
    });
});

if (process.env.NODE_ENV !== 'test') {
    const { wss, poller } = attachWebSocketServer(server);

    server.listen(port, () => {
        logger.info(`Backend запущен на http://localhost:${port}`);
    });

    function shutdown(signal: string): void {
        logger.info({ signal }, 'Получен сигнал, завершение работы...');
        poller.stop();
        wss.close(() => {
            server.close(() => {
                logger.info('Сервер остановлен');
                process.exit(0);
            });
        });
    }

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
}
