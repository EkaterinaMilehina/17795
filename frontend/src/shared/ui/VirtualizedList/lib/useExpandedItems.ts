import { useState, useCallback } from 'react';

interface UseExpandedItemsProps {
    externalExpandedItems?: Record<string, boolean>;
    onToggleExpand?: (itemId: string) => void;
}

interface UseExpandedItemsReturn {
    expandedItems: Record<string, boolean>;
    toggleExpand: (itemId: string) => void;
}

/**
 * Хук для управления состоянием раскрытия элементов списка
 */
export function useExpandedItems({
    externalExpandedItems,
    onToggleExpand,
}: UseExpandedItemsProps): UseExpandedItemsReturn {
    const [internalExpandedItems, setInternalExpandedItems] = useState<Record<string, boolean>>({});
    const expandedItems = externalExpandedItems || internalExpandedItems;

    const toggleExpand = useCallback(
        (itemId: string): void => {
            if (onToggleExpand) {
                onToggleExpand(itemId);
                return;
            }

            setInternalExpandedItems((prev) => ({
                ...prev,
                [itemId]: !prev[itemId],
            }));
        },
        [onToggleExpand],
    );

    return {
        expandedItems,
        toggleExpand,
    };
}
