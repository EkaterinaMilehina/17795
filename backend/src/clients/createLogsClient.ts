import type { LogEvent } from '@introductory-assignment/common';
import { generateEvents } from '@introductory-assignment/common';
import { BackendEnv } from '../pkg/env';
import { logger } from '../pkg/logger';

const backendEnv = BackendEnv.getInstance();
const POLL_INTERVAL_MS = backendEnv.pollIntervalMs;
const IS_BACKEND_ENABLED = backendEnv.isBackendEnabled;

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

    function start(): void {
        if (pollingTimer !== null) return;

        if (!IS_BACKEND_ENABLED) {
            const logs = generateEvents(30);
            onRecords(logs);
            return;
        }

        logger.info('▶ Запуск генерации логов');
        pollingTimer = setInterval(() => onRecords([]), POLL_INTERVAL_MS);
    }

    function stop(): void {
        if (pollingTimer === null) return;

        logger.info('■ Остановка генерации логов (нет активных клиентов)');
        clearInterval(pollingTimer);
        pollingTimer = null;
    }

    return { start, stop };
}
