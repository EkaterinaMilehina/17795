import { memo, useCallback, useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import type { LogEvent } from '@introductory-assignment/common';
import styles from '../VirtualizedList.module.css';

interface ListItemProps {
    item: LogEvent;
    itemHeight: number;
    isExpanded: boolean;
    onToggleExpand: (itemId: string) => void;
    onRef: (el: HTMLDivElement | null) => void;
}

const MAX_PARENT_CHAIN_DEPTH = 30;
const MAX_PARENT_CHAIN_LENGTH = 100;

const ListItemComponent = ({
    item,
    itemHeight,
    isExpanded,
    onToggleExpand,
    onRef,
}: ListItemProps): JSX.Element => {
    const formatTimestamp = (timestamp: number): string => {
        return new Date(timestamp).toLocaleString('ru-RU');
    };

    const renderChain = (currentItem: LogEvent): string => {
        const names: string[] = [currentItem.nodeName];
        const visited = new Set<object>();

        let currentParent = currentItem.parent;
        let depth = 0;

        while (currentParent && depth < MAX_PARENT_CHAIN_DEPTH) {
            if (visited.has(currentParent)) {
                break;
            }

            visited.add(currentParent);
            names.push(currentParent.nodeName);
            currentParent = currentParent.parent;
            depth++;
        }

        const fullPath = names.join(' > ');
        if (fullPath.length <= MAX_PARENT_CHAIN_LENGTH) {
            return fullPath;
        }

        return `${fullPath.slice(0, MAX_PARENT_CHAIN_LENGTH)}...`;
    };

    const handleToggle = useCallback(() => {
        onToggleExpand(item.id);
    }, [item.id, onToggleExpand]);

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onToggleExpand(item.id);
            }
        },
        [item.id, onToggleExpand],
    );

    const rawItemData = useMemo(() => JSON.stringify(item, null, 2), [item]);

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
                    onClick={handleToggle}
                    role="button"
                    tabIndex={0}
                    onKeyDown={handleKeyDown}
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
            {isExpanded ? (
                <div className={styles.rawDataExpanded}>
                    <pre className={styles.rawDataContent}>{rawItemData}</pre>
                </div>
            ) : null}
        </div>
    );
};

export const ListItem = memo(ListItemComponent);
