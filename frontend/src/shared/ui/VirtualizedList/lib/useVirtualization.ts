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

    // TODO: Реализовать функцию calculateVisibleRange
    // Вычисляет диапазон видимых элементов на основе текущей позиции прокрутки,
    // высоты контейнера и динамических высот элементов.
    // Возвращает индексы начального и конечного элементов с учетом overscan
    // для оптимизации рендеринга виртуализированного списка
    const calculateVisibleRange = useCallback((): VisibleRange => {
        // Ваша реализация здесь
        return { start: 0, end: Math.min(10, items.length) };

        // eslint-disable-next-line react-hooks/exhaustive-deps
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
