import { render, screen, fireEvent, act } from '@testing-library/react';
import { App } from './App';
import type { LogEvent } from '@introductory-assignment/common';

// Мокируем useVirtualization
jest.mock('./shared/ui/VirtualizedList/lib/useVirtualization', () => ({
    useVirtualization: jest.fn(({ items }) => {
        const itemRefsMap = { current: new Map() };
        return {
            visibleRange: { start: 0, end: Math.min(items.length, 10) },
            totalHeight: items.length * 36,
            topSpacerHeight: 0,
            handleScroll: jest.fn(),
            itemRefsMap,
        };
    }),
}));

// Мокаем WebSocket
class MockWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;

    public onopen: ((event: Event) => void) | null = null;
    public onclose: ((event: CloseEvent) => void) | null = null;
    public onmessage: ((event: MessageEvent) => void) | null = null;
    public onerror: ((event: Event) => void) | null = null;
    public readyState: number = MockWebSocket.CONNECTING;

    constructor(public url: string) {
        mockInstances.push(this);
    }

    simulateOpen(): void {
        this.readyState = MockWebSocket.OPEN;
        this.onopen?.(new Event('open'));
    }

    simulateMessage(data: string): void {
        this.onmessage?.(new MessageEvent('message', { data }));
    }

    simulateClose(): void {
        this.readyState = MockWebSocket.CLOSED;
        this.onclose?.({} as CloseEvent);
    }

    close(): void {
        this.readyState = MockWebSocket.CLOSING;
    }

    send(_data: string): void {
        // Mock send
    }
}

let mockInstances: MockWebSocket[];

function requireMockInstance(index: number): MockWebSocket {
    const instance = mockInstances[index];
    if (!instance) {
        throw new Error(`Ожидался MockWebSocket с индексом ${index}`);
    }
    return instance;
}

describe('App', () => {
    let originalWebSocket: typeof WebSocket;

    beforeEach(() => {
        mockInstances = [];
        originalWebSocket = global.WebSocket;
        global.WebSocket = Object.assign(MockWebSocket as unknown as typeof WebSocket, {
            CONNECTING: MockWebSocket.CONNECTING,
            OPEN: MockWebSocket.OPEN,
            CLOSING: MockWebSocket.CLOSING,
            CLOSED: MockWebSocket.CLOSED,
        });
    });

    afterEach(() => {
        global.WebSocket = originalWebSocket;
    });

    it('рендерится с начальным состоянием', () => {
        render(<App />);

        expect(screen.getByPlaceholderText('Введите запрос')).toBeInTheDocument();
        expect(screen.getByText('Выполнить запрос')).toBeInTheDocument();
        expect(screen.getByText('Свернуть')).toBeInTheDocument();
    });

    it('переключает видимость textarea при клике на кнопку', () => {
        render(<App />);

        const textarea = screen.getByPlaceholderText('Введите запрос');
        const toggleButton = screen.getByText('Свернуть');

        // Изначально textarea видна
        expect(textarea).not.toHaveAttribute('hidden');

        // Сворачиваем
        fireEvent.click(toggleButton);
        expect(textarea).toHaveAttribute('hidden');
        expect(screen.getByText('Развернуть')).toBeInTheDocument();

        // Разворачиваем
        fireEvent.click(screen.getByText('Развернуть'));
        expect(textarea).not.toHaveAttribute('hidden');
        expect(screen.getByText('Свернуть')).toBeInTheDocument();
    });

    it('кнопка запуска доступна для клика', () => {
        render(<App />);

        const startButton = screen.getByText('Выполнить запрос');

        // Проверяем, что кнопка кликабельна
        fireEvent.click(startButton);

        // После клика кнопка все еще существует (может измениться текст при подключении WS)
        expect(screen.getByRole('button', { name: /запрос/i })).toBeInTheDocument();
    });

    it('обновляет значение фильтра при вводе', () => {
        render(<App />);

        const textarea = screen.getByPlaceholderText('Введите запрос') as HTMLTextAreaElement;

        fireEvent.change(textarea, { target: { value: 'test query' } });
        expect(textarea.value).toBe('test query');
    });
});

describe('App — интеграция: фильтры при переподключении WebSocket', () => {
    let originalWebSocket: typeof WebSocket;

    const clickEvent: LogEvent = {
        id: '1',
        timestamp: 1000,
        nodeName: 'Button',
        event: { type: 'click' },
        parent: null,
    };

    const focusEvent: LogEvent = {
        id: '2',
        timestamp: 2000,
        nodeName: 'Input',
        event: { type: 'focus' },
        parent: null,
    };

    beforeEach(() => {
        mockInstances = [];
        originalWebSocket = global.WebSocket;
        global.WebSocket = Object.assign(MockWebSocket as unknown as typeof WebSocket, {
            CONNECTING: MockWebSocket.CONNECTING,
            OPEN: MockWebSocket.OPEN,
            CLOSING: MockWebSocket.CLOSING,
            CLOSED: MockWebSocket.CLOSED,
        });
    });

    afterEach(() => {
        global.WebSocket = originalWebSocket;
    });

    it('при Перезапросить создаётся новый WebSocket с обновлённым фильтром в URL', () => {
        render(<App />);

        const textarea = screen.getByPlaceholderText('Введите запрос');

        // Ввести фильтр и подключиться
        fireEvent.change(textarea, { target: { value: 'event.type="click"' } });
        fireEvent.click(screen.getByText('Выполнить запрос'));

        // Проверить URL первого WS
        expect(mockInstances).toHaveLength(1);
        const firstWs = requireMockInstance(0);
        expect(firstWs.url).toContain('?filter=event.type%3D%22click%22');

        // Открыть соединение
        act(() => {
            requireMockInstance(0).simulateOpen();
        });

        // Сменить фильтр — должна появиться кнопка "Перезапросить"
        fireEvent.change(textarea, { target: { value: 'event.type="focus"' } });
        expect(screen.getByText('Перезапросить')).toBeInTheDocument();

        // Нажать "Перезапросить"
        fireEvent.click(screen.getByText('Перезапросить'));

        // Проверить: создан новый WS с обновлённым URL
        expect(mockInstances).toHaveLength(2);
        const secondWs = requireMockInstance(1);
        expect(secondWs.url).toContain('?filter=event.type%3D%22focus%22');
    });

    it('после Перезапросить старый WebSocket не доставляет сообщения в UI', () => {
        render(<App />);

        const textarea = screen.getByPlaceholderText('Введите запрос');

        // Подключиться с фильтром
        fireEvent.change(textarea, { target: { value: 'event.type="click"' } });
        fireEvent.click(screen.getByText('Выполнить запрос'));

        const oldWs = requireMockInstance(0);

        act(() => {
            oldWs.simulateOpen();
        });

        // Получить событие — оно должно отобразиться
        act(() => {
            oldWs.simulateMessage(JSON.stringify([clickEvent]));
        });

        expect(screen.getByText('click')).toBeInTheDocument();

        // Сменить фильтр и перезапросить
        fireEvent.change(textarea, { target: { value: 'event.type="focus"' } });
        fireEvent.click(screen.getByText('Перезапросить'));

        const newWs = requireMockInstance(1);

        act(() => {
            newWs.simulateOpen();
        });

        // Race condition: старый WS отправляет сообщение
        act(() => {
            oldWs.simulateMessage(
                JSON.stringify([
                    {
                        ...clickEvent,
                        id: '3',
                        nodeName: 'OldButton',
                    },
                ])
            );
        });

        // Событие от старого WS НЕ должно отображаться
        expect(screen.queryByText('OldButton')).not.toBeInTheDocument();

        // Событие от нового WS должно отображаться
        act(() => {
            newWs.simulateMessage(JSON.stringify([focusEvent]));
        });

        expect(screen.getByText('focus')).toBeInTheDocument();
    });

    it('при Выполнить запрос без фильтра URL не содержит query parameter', () => {
        render(<App />);

        // Оставить фильтр пустым и нажать "Выполнить запрос"
        fireEvent.click(screen.getByText('Выполнить запрос'));

        expect(mockInstances).toHaveLength(1);
        const ws = requireMockInstance(0);
        expect(ws.url).toBe('ws://localhost:3001');
    });
});
