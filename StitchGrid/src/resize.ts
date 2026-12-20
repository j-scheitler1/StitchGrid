import { CELL_SIZE, DEFAULT_CELL_COLOR, computeCellNumbers } from './types.ts';
import type { Cell, Design, QuarterTurns } from './types.ts';

// Which side of the grid columns/rows are added to or removed from.
export type GridEdge = 'left' | 'right' | 'top' | 'bottom';

// The edge that becomes the bottom after this many more clockwise turns.
const BOTTOM_EDGE_AFTER_TURNS: GridEdge[] = ['bottom', 'right', 'top', 'left'];

// Adds or removes columns/rows at one edge until that dimension is `size`.
// Every remaining stitch keeps its color and its place over the photo.
export const resizeDesign = (design: Design, edge: GridEdge, size: number): Design => {
    const { grid, photo } = design;
    const isHorizontal = edge === 'left' || edge === 'right';
    const columns = isHorizontal ? size : grid.columns;
    const rows = isHorizontal ? grid.rows : size;
    const delta = size - (isHorizontal ? grid.columns : grid.rows);
    if (delta === 0) return design;

    // Growing at the left/top pushes existing stitches along by that much.
    const shiftX = edge === 'left' ? delta : 0;
    const shiftY = edge === 'top' ? delta : 0;

    const cells: Cell[] = Array.from({ length: rows * columns }, (_, i) => {
        const oldRow = Math.floor(i / columns) - shiftY;
        const oldCol = (i % columns) - shiftX;
        const exists = oldRow >= 0 && oldRow < grid.rows && oldCol >= 0 && oldCol < grid.columns;
        const color = exists ? grid.cells[(oldRow * grid.columns) + oldCol]?.color : undefined;
        return { color: color ?? DEFAULT_CELL_COLOR, number: 0 };
    });
    const numbers = computeCellNumbers(cells, rows, columns);

    // Progress counts up from the bottom edge, so a change at that edge has
    // to shift the count to keep the same stitches marked - in this
    // orientation and in any other that has saved progress.
    const adjustProgress = (completed: number, turns: number) => {
        const shifted = completed > 0 && BOTTOM_EDGE_AFTER_TURNS[turns] === edge ? completed + delta : completed;
        return Math.min(Math.max(shifted, 0), turns % 2 === 0 ? rows : columns);
    };
    const progressByRotation = grid.progressByRotation && Object.fromEntries(
        Object.entries(grid.progressByRotation).map(([key, completed]) =>
            [key, adjustProgress(completed, (Number(key) - (grid.rotation ?? 0) + 4) % 4)]
        )
    ) as Partial<Record<QuarterTurns, number>>;

    const cellSize = CELL_SIZE * grid.scale;

    return {
        ...design,
        grid: {
            ...grid,
            rows,
            columns,
            cells: cells.map((cell, i) => ({ ...cell, number: numbers[i] })),
            offset: { x: grid.offset.x - (shiftX * cellSize), y: grid.offset.y - (shiftY * cellSize) },
            completedRows: adjustProgress(grid.completedRows, 0),
            ...(progressByRotation && { progressByRotation }),
        },
        // Pin the photo to the size it already has instead of letting it
        // re-cover the new grid, which would slide it out from under the stitches.
        ...(photo && {
            photo: { ...photo, coverGrid: photo.coverGrid ?? { columns: grid.columns, rows: grid.rows } },
        }),
    };
};

const countFilled = (design: Design) => design.grid.cells.filter((cell) => cell.color !== DEFAULT_CELL_COLOR).length;

// How many filled-in squares going from one design to the other cuts off.
export const countLostCells = (before: Design, after: Design): number => countFilled(before) - countFilled(after);
