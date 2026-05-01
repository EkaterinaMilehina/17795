import type { LogEvent } from '@introductory-assignment/common';
import { generateEvents } from '@introductory-assignment/common';
import { BackendEnv } from '../pkg/env';
import { logger } from '../pkg/logger';

const backendEnv = BackendEnv.getInstance();
const POLL_INTERVAL_MS = backendEnv.pollIntervalMs;
const IS_BACKEND_ENABLED = backendEnv.isBackendEnabled;
const LOGS_API_URL = backendEnv.logsApiUrl;
const LOGS_API_AUTHORIZATION = backendEnv.logsApiAuthorization;

export interface LogsClientPoller {
    start: () => void;
    stop: () => void;
}

/**
 * Создаёт экземпляр поллера логов.
 * Запрашивает события из внешнего сервиса логов или генерирует замоканные.
 * onRecords(records) вызывается при получении новых записей.
 */
export function createLogsClient(onRecords: (records: LogEvent[]) => void): LogsClientPoller {
    let pollingTimer: ReturnType<typeof setInterval> | null = null;
    let isRequestInFlight = false;

    function isLogEvent(value: unknown): value is LogEvent {
        if (typeof value !== 'object' || value === null) {
            return false;
        }

        const candidate = value as Partial<LogEvent>;
        return (
            typeof candidate.id === 'string' &&
            typeof candidate.timestamp === 'number' &&
            typeof candidate.nodeName === 'string' &&
            typeof candidate.event === 'object' &&
            candidate.event !== null &&
            typeof candidate.event.type === 'string' &&
            (candidate.parent === null || typeof candidate.parent === 'object')
        );
    }

    function extractLogsFromResponse(payload: unknown): LogEvent[] {
        if (Array.isArray(payload)) {
            return payload.filter(isLogEvent);
        }

        if (typeof payload !== 'object' || payload === null) {
            return [];
        }

        const maybeApiResponse = payload as { data?: unknown; success?: unknown };
        if (maybeApiResponse.success === false) {
            return [];
        }

        if (Array.isArray(maybeApiResponse.data)) {
            return maybeApiResponse.data.filter(isLogEvent);
        }

        return [];
    }

    async function pollLogsApi(): Promise<void> {
        if (!LOGS_API_URL || isRequestInFlight) {
            return;
        }

        isRequestInFlight = true;
        try {
            const headers: HeadersInit = {
                Accept: 'application/json',
            };

            if (LOGS_API_AUTHORIZATION) {
                headers.Authorization = LOGS_API_AUTHORIZATION;
            }

            const response = await fetch(LOGS_API_URL, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                logger.warn(
                    { status: response.status, statusText: response.statusText },
                    'Не удалось получить логи из внешнего сервиса',
                );
                return;
            }

            const payload = (await response.json()) as unknown;
            const logs = extractLogsFromResponse(payload);

            if (logs.length > 0) {
                onRecords(logs);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger.error({ err: message }, 'Ошибка запроса к внешнему сервису логов');
        } finally {
            isRequestInFlight = false;
        }
    }

    function start(): void {
        if (pollingTimer !== null) return;

        if (!IS_BACKEND_ENABLED) {
            const logs = generateEvents(30);
            onRecords(logs);
            return;
        }

        logger.info({ logsApiUrl: LOGS_API_URL }, '▶ Запуск опроса внешнего сервиса логов');

        void pollLogsApi();
        pollingTimer = setInterval(() => {
            void pollLogsApi();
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
