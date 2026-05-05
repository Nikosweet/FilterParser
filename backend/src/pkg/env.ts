interface BackendEnvValues {
    pollIntervalMs: number;
    isBackendEnabled: boolean;
    logsApiUrl: string | null;
    logsApiAuthorization: string | null;
}

export class BackendEnv {
    private static instance: BackendEnv | null = null;

    private readonly values: BackendEnvValues;

    private constructor(env: NodeJS.ProcessEnv) {
        this.values = this.parseAndValidate(env);
    }

    public static getInstance(): BackendEnv {
        if (BackendEnv.instance === null) {
            BackendEnv.instance = new BackendEnv(process.env);
        }

        return BackendEnv.instance;
    }

    public get pollIntervalMs(): number {
        return this.values.pollIntervalMs;
    }

    public get isBackendEnabled(): boolean {
        return this.values.isBackendEnabled;
    }

    public get logsApiUrl(): string | null {
        return this.values.logsApiUrl;
    }

    public get logsApiAuthorization(): string | null {
        return this.values.logsApiAuthorization;
    }

    private parseAndValidate(env: NodeJS.ProcessEnv): BackendEnvValues {
        const pollIntervalMsRaw = this.requireString(env.POLL_INTERVAL_MS, 'POLL_INTERVAL_MS');
        const pollIntervalMs = Number.parseInt(pollIntervalMsRaw, 10);

        if (!Number.isInteger(pollIntervalMs) || pollIntervalMs <= 0) {
            throw new Error('POLL_INTERVAL_MS должен быть положительным целым числом');
        }

        const isBackendEnabledRaw = this.requireString(
            env.IS_BACKEND_ENABLED,
            'IS_BACKEND_ENABLED'
        );
        if (isBackendEnabledRaw !== 'true' && isBackendEnabledRaw !== 'false') {
            throw new Error('IS_BACKEND_ENABLED должен быть "true" или "false"');
        }
        const isBackendEnabled = isBackendEnabledRaw === 'true';

        const logsApiUrl = this.optionalString(env.LOGS_API_URL, 'LOGS_API_URL');
        const logsApiAuthorization = this.optionalString(
            env.LOGS_API_AUTHORIZATION,
            'LOGS_API_AUTHORIZATION'
        );

        if (isBackendEnabled) {
            if (logsApiUrl === null) {
                throw new Error('LOGS_API_URL обязателен, когда IS_BACKEND_ENABLED=true');
            }

            try {
                // Проверяем, что URL можно корректно распарсить.
                new URL(logsApiUrl);
            } catch {
                throw new Error('LOGS_API_URL должен быть корректным URL');
            }
        }

        return {
            pollIntervalMs,
            isBackendEnabled,
            logsApiUrl,
            logsApiAuthorization,
        };
    }

    private requireString(value: string | undefined, key: string): string {
        if (value === undefined || value.trim() === '') {
            throw new Error(`Не задана обязательная переменная окружения: ${key}`);
        }

        return value;
    }

    private optionalString(value: string | undefined, key: string): string | null {
        if (value === undefined) {
            return null;
        }

        if (value.trim() === '') {
            throw new Error(`Переменная окружения ${key} не должна быть пустой строкой`);
        }

        return value;
    }
}
