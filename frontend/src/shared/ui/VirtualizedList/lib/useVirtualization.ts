import { useEffect, useRef, useState, useCallback } from 'react';

interface VisibleRange {
    start: number;
    end: number;
}

interface UseVirtualizationProps<T extends { id: string }> {
    items: T[];
    itemHeight: number;
    overscan: number;
    scrollContainerRef: React.RefObject<HTMLDivElement>;
    getItemId?: (item: T) => string;
}

interface UseVirtualizationReturn {
    visibleRange: VisibleRange;
    totalHeight: number;
    topSpacerHeight: number;
    handleScroll: () => void;
    itemRefsMap: React.MutableRefObject<Map<string, HTMLDivElement>>;
}

/**
 * Хук для виртуализации списка с динамическими высотами элементов
 */
export function useVirtualization<T extends { id: string }>({
    items,
    itemHeight,
    overscan,
    scrollContainerRef,
    getItemId,
}: UseVirtualizationProps<T>): UseVirtualizationReturn {
    const [visibleRange, setVisibleRange] = useState<VisibleRange>({ start: 0, end: 0 });
    const itemHeightsRef = useRef<Map<string, number>>(new Map());
    const itemRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());

    // Получение высоты элемента с учетом кэша
    const getItemHeight = useCallback(
        (index: number): number => {
            const item = items[index];
            if (!item) return itemHeight;

            const itemId = getItemId ? getItemId(item) : item.id;
            const cachedHeight = itemHeightsRef.current.get(itemId);
            if (cachedHeight !== undefined) {
                return cachedHeight;
            }

            return itemHeight;
        },
        [items, itemHeight, getItemId]
    );

    // Получение смещения элемента
    const getItemOffset = useCallback(
        (index: number): number => {
            let offset = 0;
            for (let i = 0; i < index; i++) {
                offset += getItemHeight(i);
            }
            return offset;
        },
        [getItemHeight]
    );

    const calculateVisibleRange = useCallback((): VisibleRange => {
        if (items.length === 0) {
            return { start: 0, end: 0 };
        }

        const container = scrollContainerRef.current;
        if (!container) {
            return { start: 0, end: Math.min(10, items.length) };
        }

        const scrollTop = Math.max(0, container.scrollTop);
        const viewportHeight = Math.max(container.clientHeight, itemHeight);
        const viewportBottom = scrollTop + viewportHeight;

        let startIndex = 0;
        while (
            startIndex < items.length &&
            getItemOffset(startIndex) + getItemHeight(startIndex) <= scrollTop
        ) {
            startIndex++;
        }

        let endIndex = startIndex;
        while (endIndex < items.length && getItemOffset(endIndex) < viewportBottom) {
            endIndex++;
        }

        const start = Math.max(0, startIndex - overscan);
        const end = Math.min(items.length, Math.max(endIndex, start + 1) + overscan);

        return { start, end };
    }, [items.length, overscan, scrollContainerRef, getItemHeight, getItemOffset]);

    // Обработчик прокрутки
    const handleScroll = useCallback((): void => {
        const newRange = calculateVisibleRange();
        setVisibleRange(newRange);
    }, [calculateVisibleRange]);

    // Инициализация при монтировании и изменении количества элементов
    useEffect(() => {
        const newRange = calculateVisibleRange();
        setVisibleRange(newRange);
    }, [items.length, calculateVisibleRange]);

    // Общая высота всего списка с учетом динамических высот
    const totalHeight = items.reduce((sum, _, index) => sum + getItemHeight(index), 0);

    // Высота спейсера сверху
    const topSpacerHeight = getItemOffset(visibleRange.start);

    return {
        visibleRange,
        totalHeight,
        topSpacerHeight,
        handleScroll,
        itemRefsMap,
    };
}
