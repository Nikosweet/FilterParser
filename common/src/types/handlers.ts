import type { LogEvent } from '../generateEvents/types';

import { ApiConstructor, ApiPayload, ApiResponse } from './api';

export type PingApi = ApiConstructor<
    '/api/ping',
    ApiPayload<'GET', never>,
    ApiResponse<{ message: 'pong' }>
>;

export type HelloToServerApi = ApiConstructor<
    '/api/hello',
    ApiPayload<'POST', { message: string }>,
    ApiResponse<{ message: string }>
>;

export type EventsApi = ApiConstructor<
    '/api/events',
    ApiPayload<'GET', never>,
    ApiResponse<LogEvent[]>
>;
