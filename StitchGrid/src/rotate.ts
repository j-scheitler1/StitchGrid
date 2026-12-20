import { CELL_SIZE, DEFAULT_CELL_COLOR, computeCellNumbers } from './types.ts';
import type { Cell, Design, QuarterTurns } from './types.ts';

export type RotateDirection = 'left' | 'right';

type Size = {
    width: number;
    height: number;
};

// Turns a design 90 degrees, returning a new one. photoSize is the photo's
// current displayed size in unscaled (100% zoom) pixels, or null if there
// isn't one; it's needed to keep the grid lined up with the same part of it.
export const rotateDesign = (design: Design, direction: RotateDirection, photoSize: Size | null): Design => {
    const { grid, photo } = design;
    const right = direction === 'right';
    const rows = grid.columns;
    const columns = grid.rows;

    const rotated: Cell[] = Array.from({ length: rows * columns }, (_, i) => {
        const row = Math.floor(i / columns);
        const col = i % columns;
        const oldRow = right ? grid.rows - 1 - col : col;
        const oldCol = right ? row : grid.columns - 1 - row;
        const color = grid.cells[(oldRow * grid.columns) + oldCol]?.color ?? DEFAULT_CELL_COLOR;
        return { color, number: 0 };
    });
    // Numbers count along rows, and the rows are different stitches now.
    const numbers = computeCellNumbers(rotated, rows, columns);

    const turn = (from: QuarterTurns | undefined) => (((from ?? 0) + (right ? 1 : 3)) % 4) as QuarterTurns;
    const oldRotation = grid.rotation ?? 0;
    const rotation = turn(grid.rotation);

    // Completed rows would be columns after a turn, so each orientation keeps
    // its own progress: turning back brings it back.
    const progress = { ...grid.progressByRotation, [oldRotation]: grid.completedRows };

    let offset = grid.offset;
    if (photo && photoSize) {
        // Turn the grid's position within the photo along with the photo.
        const x = grid.offset.x - photo.offset.x;
        const y = grid.offset.y - photo.offset.y;
        const gridWidth = grid.columns * CELL_SIZE * grid.scale;
        const gridHeight = grid.rows * CELL_SIZE * grid.scale;
        offset = {
            x: photo.offset.x + (right ? photoSize.height - y - gridHeight : y),
            y: photo.offset.y + (right ? x : photoSize.width - x - gridWidth),
        };
    }

    return {
        ...design,
        grid: {
            ...grid,
            rows,
            columns,
            cells: rotated.map((cell, i) => ({ ...cell, number: numbers[i] })),
            offset,
            completedRows: Math.min(progress[rotation] ?? 0, rows),
            rotation,
            progressByRotation: progress,
        },
        ...(photo && {
            photo: {
                ...photo,
                rotation: turn(photo.rotation),
                ...(photo.coverGrid && {
                    coverGrid: { columns: photo.coverGrid.rows, rows: photo.coverGrid.columns },
                }),
            },
        }),
    };
};
