import { memo, useEffect, useRef } from 'react';
import type { LogEvent } from '@introductory-assignment/common';
import styles from '../VirtualizedList.module.css';

interface ListItemProps {
    item: LogEvent;
    itemHeight: number;
    isExpanded: boolean;
    onToggleExpand: (itemId: string) => void;
    onRef: (el: HTMLDivElement | null) => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const MAX_PARENT_CHAIN_LENGTH = 100;

const ListItemComponent = ({
    item,
    itemHeight,
    isExpanded,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    onToggleExpand,
    onRef,
}: ListItemProps): JSX.Element => {
    const mountedExpanded = useRef(isExpanded);

    useEffect(() => {
        if (!isExpanded) {
            mountedExpanded.current = false;
        }
    }, [isExpanded]);

    const formatTimestamp = (timestamp: number): string => {
        return new Date(timestamp).toLocaleString('ru-RU');
    };

    // TODO: Реализовать функцию renderChain
    // Функция должна строить цепочку родительских элементов DOM для события
    // Пример: если кнопка находится внутри формы, которая внутри div, то результат: "button > form > div"
    // Ограничения:
    // - Максимум 30 элементов в цепочке
    // - Максимум 100 символов в итоговой строке (константа MAX_PARENT_CHAIN_LENGTH)
    // - Если цепочка длиннее 100 символов, обрезать её
    // - Защита от циклических ссылок (если родитель уже встречался, остановить обход)
    const renderChain = (item: LogEvent): string => {
        // Ваша реализация здесь
        return item.nodeName;
    };

    return (
        <div
            ref={onRef}
            className={styles.item}
            style={{
                minHeight: `${itemHeight}px`,
            }}
        >
            <div className={styles.itemContent}>
                <div
                    className={styles.itemHeader}
                    // onClick={TODO: Отрабатывать клик}
                    role="button"
                    tabIndex={0}
                    onKeyDown={() => {
                        // TODO: Отрабатывать на Enter и пробел
                    }}
                >
                    <div className={styles.columnExpand}>
                        <span className={styles.expandIcon}>{isExpanded ? '▼' : '▶'}</span>
                    </div>
                    <div className={styles.columnType}>
                        <span className={styles.eventType}>{item.event.type}</span>
                    </div>
                    <div className={styles.columnParent}>{renderChain(item)}</div>
                    <div className={styles.columnTimestamp}>
                        <span className={styles.timestamp}>{formatTimestamp(item.timestamp)}</span>
                    </div>
                </div>
            </div>
            {/* TODO: Добавить отображение raw JSON при раскрытии элемента
            Используйте стили из VirtualizedList.module.css */}
        </div>
    );
};

export const ListItem = memo(ListItemComponent);
