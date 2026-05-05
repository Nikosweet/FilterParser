import { ApiConstructor, ApiPayload, ApiResponse } from '../types/api';

function preparePayload<T extends ApiPayload>(payload?: T): RequestInit {
    if (!payload) {
        return {};
    }

    return {
        ...payload,
        body: payload.body || JSON.stringify(payload.payload),
        headers: {
            ...payload.headers,
            ...(payload.payload ? { 'Content-Type': 'application/json' } : {}),
        },
    };
}

/**
 * Запросить JSON данные
 * @typeParam TApi полное описание запроса
 * @typeParam TPathname путь запроса
 * @typeParam TResponse тип ответа
 * @typeParam TPayload тип запроса
 * @param pathname Запрос
 * @returns Ответ запроса
 */
export function fetchJSON<
    TApi extends ApiConstructor<TPathname, TPayload, TResponse>,
    TPathname extends string = TApi['pathname'],
    TResponse extends ApiResponse = TApi['response'],
    TPayload extends ApiPayload = TApi['payload'],
>(pathname: TPathname, payload: TPayload): Promise<TApi['response']> {
    return fetch(pathname, preparePayload(payload)).then((response) => response.json());
}

export function fetchResponse<
    TApi extends ApiConstructor<TPathname, TPayload, TResponse>,
    TPathname extends string = TApi['pathname'],
    TResponse extends ApiResponse = TApi['response'],
    TPayload extends ApiPayload = TApi['payload'],
>(pathname: TPathname, payload: TPayload): Promise<Response & { json: () => TResponse }> {
    // @ts-expect-error TS2322 -- вынуждены переписать тип
    return fetch(pathname, preparePayload(payload));
}
