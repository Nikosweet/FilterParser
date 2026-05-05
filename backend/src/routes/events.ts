import type { IncomingMessage, ServerResponse } from 'node:http';
import { generateEvents } from '@introductory-assignment/common';
import { sendJson } from '../pkg/server';

export function handleEvents(_req: IncomingMessage, res: ServerResponse): void {
    const logs = generateEvents(10);
    sendJson(res, 200, { success: true, data: logs });
}
