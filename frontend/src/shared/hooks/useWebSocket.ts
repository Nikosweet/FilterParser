import { useEffect, useRef, useState, useCallback } from 'react';
import type { LogEvent } from '@introductory-assignment/common';

interface UseWebSocketOptions {
    url: string;
    onMessage?: (events: LogEvent[]) => void;
    onError?: (error: Event) => void;
    onOpen?: () => void;
    onClose?: () => void;
}

interface UseWebSocketReturn {
    isConnected: boolean;
    connect: () => void;
    disconnect: () => void;
    error: Event | null;
}

export function useWebSocket({
    url,
    onMessage,
    onError,
    onOpen,
    onClose,
}: UseWebSocketOptions): UseWebSocketReturn {
    const [isConnected, setIsConnected] = useState(false);
    const [error, setError] = useState<Event | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const connect = useCallback(() => {
        if (
            wsRef.current &&
            (wsRef.current.readyState === WebSocket.OPEN ||
                wsRef.current.readyState === WebSocket.CONNECTING)
        ) {
            return;
        }

        if (wsRef.current && wsRef.current.readyState === WebSocket.CLOSING) {
            wsRef.current.close();
            wsRef.current = null;
        }

        try {
            const ws = new WebSocket(url);

            ws.onopen = () => {
                // @debug
                console.log('WebSocket подключен');

                setIsConnected(true);
                setError(null);
                onOpen?.();
            };

            ws.onmessage = (event) => {
                try {
                    const events = JSON.parse(event.data) as LogEvent[];
                    onMessage?.(events);
                } catch (err) {
                    console.error('Ошибка парсинга сообщения WebSocket:', err);
                }
            };

            ws.onerror = (event) => {
                console.error('Ошибка WebSocket:', event);
                setError(event);
                onError?.(event);
            };

            ws.onclose = () => {
                console.log('WebSocket отключен');
                setIsConnected(false);
                onClose?.();
                wsRef.current = null;
            };

            wsRef.current = ws;
        } catch (err) {
            console.error('Ошибка создания WebSocket:', err);
        }
    }, [url, onMessage, onError, onOpen, onClose]);

    const disconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }

        if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
            wsRef.current.onmessage = null;
            wsRef.current.onopen = null;
            wsRef.current.onerror = null;
            wsRef.current.onclose = null;
            wsRef.current.close();
        }
        wsRef.current = null;

        setIsConnected(false);
    }, []);

    useEffect(() => {
        return () => disconnect();
    }, [disconnect]);

    return {
        isConnected,
        connect,
        disconnect,
        error,
    };
}
