import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson, readBody } from '../pkg/server';
import { logger } from '../pkg/logger';

export async function handleHello(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readBody(req);
    const message = body.message;

    if (message === undefined || message === null) {
        sendJson(res, 400, { success: false, error: 'No message provided' });
        return;
    }

    logger.info({ message }, 'Входящее сообщение');
    sendJson(res, 200, { success: true, data: { message } });
}
