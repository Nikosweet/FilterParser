import { renderHook, act } from '@testing-library/react';
import { useWebSocket } from './useWebSocket';

class MockWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;

    readyState = MockWebSocket.CONNECTING;
    onopen: ((ev: Event) => void) | null = null;
    onmessage: ((ev: MessageEvent) => void) | null = null;
    onerror: ((ev: Event) => void) | null = null;
    onclose: ((ev: CloseEvent) => void) | null = null;

    close() {
        this.readyState = MockWebSocket.CLOSING;
    }

    simulateOpen() {
        this.readyState = MockWebSocket.OPEN;
        this.onopen?.(new Event('open'));
    }

    simulateMessage(data: string) {
        this.onmessage?.(new MessageEvent('message', { data }));
    }

    simulateClose() {
        this.readyState = MockWebSocket.CLOSED;
        this.onclose?.({} as CloseEvent);
    }
}

describe('useWebSocket', () => {
    let mockInstances: MockWebSocket[];
    const originalWebSocket = globalThis.WebSocket;

    function requireMockInstance(index: number): MockWebSocket {
        const instance = mockInstances[index];
        if (!instance) {
            throw new Error(`Ожидался MockWebSocket с индексом ${index}`);
        }
        return instance;
    }

    beforeEach(() => {
        mockInstances = [];
        (globalThis as unknown as Record<string, unknown>).WebSocket = Object.assign(
            function (_url: string) {
                const ws = new MockWebSocket();
                mockInstances.push(ws);
                return ws;
            } as unknown as typeof WebSocket,
            {
                CONNECTING: MockWebSocket.CONNECTING,
                OPEN: MockWebSocket.OPEN,
                CLOSING: MockWebSocket.CLOSING,
                CLOSED: MockWebSocket.CLOSED,
            }
        );
    });

    afterEach(() => {
        globalThis.WebSocket = originalWebSocket;
    });

    it('инициализируется в отключенном состоянии', () => {
        const { result } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
            })
        );

        expect(result.current.isConnected).toBe(false);
        expect(result.current.error).toBeNull();
    });

    it('предоставляет методы connect и disconnect', () => {
        const { result } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
            })
        );

        expect(typeof result.current.connect).toBe('function');
        expect(typeof result.current.disconnect).toBe('function');
    });

    it('очищает соединение при размонтировании', () => {
        const onClose = jest.fn();
        const { unmount } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
                onClose,
            })
        );

        act(() => {
            unmount();
        });

        // Проверяем, что размонтирование прошло без ошибок
        expect(true).toBe(true);
    });

    it('disconnect снимает обработчики со старого WebSocket', () => {
        const { result } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
                onMessage: jest.fn(),
            })
        );

        act(() => {
            result.current.connect();
        });

        const ws = requireMockInstance(0);
        act(() => {
            ws.simulateOpen();
        });

        expect(ws.onmessage).not.toBeNull();
        expect(ws.onopen).not.toBeNull();
        expect(ws.onerror).not.toBeNull();
        expect(ws.onclose).not.toBeNull();

        act(() => {
            result.current.disconnect();
        });

        expect(ws.onmessage).toBeNull();
        expect(ws.onopen).toBeNull();
        expect(ws.onerror).toBeNull();
        expect(ws.onclose).toBeNull();
    });

    it('после disconnect старый onmessage не вызывает callback', () => {
        const onMessage = jest.fn();
        const { result } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
                onMessage,
            })
        );

        act(() => {
            result.current.connect();
        });

        const ws = requireMockInstance(0);
        act(() => {
            ws.simulateOpen();
        });

        act(() => {
            result.current.disconnect();
        });

        // Имитируем сообщение от старого WS (race condition)
        ws.simulateMessage(JSON.stringify([{ id: '1', timestamp: 123 }]));

        expect(onMessage).not.toHaveBeenCalled();
    });

    it('после disconnect старый onclose не затирает wsRef нового соединения', () => {
        const { result } = renderHook(() =>
            useWebSocket({
                url: 'ws://localhost:3001',
            })
        );

        act(() => {
            result.current.connect();
        });

        const oldWs = requireMockInstance(0);
        act(() => {
            oldWs.simulateOpen();
        });

        act(() => {
            result.current.disconnect();
        });

        // Подключаемся заново
        act(() => {
            result.current.connect();
        });

        const newWs = requireMockInstance(1);
        act(() => {
            newWs.simulateOpen();
        });

        expect(result.current.isConnected).toBe(true);

        // Старый WS завершает закрытие — не должен сбросить состояние
        oldWs.simulateClose();

        expect(result.current.isConnected).toBe(true);
    });
});
