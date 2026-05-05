import type { LogEvent } from '@introductory-assignment/common';
import { generateEvents } from '@introductory-assignment/common';
import { BackendEnv } from '../pkg/env';
import { logger } from '../pkg/logger';

const backendEnv: BackendEnv = BackendEnv.getInstance();
const POLL_INTERVAL_MS: number = backendEnv.pollIntervalMs;
const IS_BACKEND_ENABLED: boolean = backendEnv.isBackendEnabled;
const LOGS_API_URL: string | null = backendEnv.logsApiUrl;
const LOGS_API_AUTHORIZATION: string | null = backendEnv.logsApiAuthorization;

export interface LogsClientPoller {
    start: () => void;
    stop: () => void;
}
/**
 * Создаёт экземпляр поллера логов.
 * Запрашивает события из внешнего сервиса логов или генерирует замоканные.
 * onRecords(records) вызывается при получении новых записей.
 */

interface OldApiEvent {
    id: string;
    timestamp: string; // ISO строка
    data: {
        id: string;
        timestamp: number;
        nodeName: string;
        event: {
            type: string;
            additionalInfo?: unknown;
        };
        parent: {
            nodeName: string;
            parent: unknown;
        } | null;
    };
}

async function fetchLogs(url: string | null, bearer: string | null): Promise<LogEvent[]> {
    if (!url) throw new Error('LOGS_API_URL не задан');
    if (!bearer) throw new Error('LOGS_API_AUTHORIZATION не задан');

    const response = await fetch(url, {
        method: 'GET',
        headers: { Authorization: bearer },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const rawData = await response.json();

    return rawData.map((item: OldApiEvent) => ({
        ...item.data,
        timestamp: new Date(item.data.timestamp).getTime(),
    }));
}

export function createLogsClient(onRecords: (records: LogEvent[]) => void): LogsClientPoller {
    let pollingTimer: ReturnType<typeof setInterval> | null = null;

    function start(): void {
        if (pollingTimer !== null) return;

        if (!IS_BACKEND_ENABLED) {
            const logs = generateEvents(30);
            onRecords(logs);

            pollingTimer = setInterval(() => {
                onRecords(generateEvents(30));
            }, POLL_INTERVAL_MS);
            return;
        }

        fetchLogs(LOGS_API_URL, LOGS_API_AUTHORIZATION)
            .then((records: LogEvent[]) => onRecords(records))
            .catch((err) => logger.error({ err }));
        logger.info('▶ Запуск генерации логов');
        pollingTimer = setInterval(() => {
            fetchLogs(LOGS_API_URL, LOGS_API_AUTHORIZATION)
                .then((records: LogEvent[]) => onRecords(records))
                .catch((err) => logger.error({ err }));
        }, POLL_INTERVAL_MS);
    }

    function stop(): void {
        if (pollingTimer === null) return;

        logger.info('■ Остановка генерации логов (нет активных клиентов)');
        clearInterval(pollingTimer);
        pollingTimer = null;
    }

    return { start, stop };
}
