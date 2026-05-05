export type EventType = 'click' | 'focus' | 'blur' | 'mount' | 'unmount';

export interface LogEventPayload {
    type: EventType;
    additionalInfo?: Record<string, unknown>;
}

export interface ParentNode {
    nodeName: string;
    parent: ParentNode | null;
}

export interface LogEvent {
    id: string;
    timestamp: number;
    nodeName: string;
    event: LogEventPayload;
    parent: ParentNode | null;
}
