import { useState } from 'react';

import { MAX_GRID_SIZE } from '../types';
import type { GridEdge } from '../resize';

type GridSizeFieldProps = {
    label: string;
    value: number;
    edges: [GridEdge, GridEdge];
    defaultEdge: GridEdge;
    onResize: (edge: GridEdge, size: number) => void;
}

const stepButtonStyles = 'flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-lg font-semibold text-purple-900 transition-colors hover:bg-purple-200 disabled:cursor-not-allowed disabled:opacity-50';

export default function GridSizeField({ label, value, edges, defaultEdge, onResize }: GridSizeFieldProps) {
    const [edge, setEdge] = useState(defaultEdge);
    // What's being typed, kept apart from the real size until it's committed
    // (Enter or leaving the field), so a half-typed number never cuts the grid.
    const [draft, setDraft] = useState<string | null>(null);

    // Never force a design that's already bigger than the limit to shrink.
    const max = Math.max(MAX_GRID_SIZE, value);

    const commitDraft = () => {
        if (draft === null) return;
        setDraft(null);

        const size = Math.floor(Number(draft));
        if (!Number.isFinite(size) || size < 1) return;
        onResize(edge, Math.min(size, max));
    };

    return (
        <div role="group" aria-label={label} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-sm font-medium text-gray-600">
                {label}
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        aria-label={`Remove from ${label.toLowerCase()}`}
                        disabled={value <= 1}
                        onClick={() => onResize(edge, value - 1)}
                        className={stepButtonStyles}
                    >
                        −
                    </button>
                    <input
                        type="text"
                        inputMode="numeric"
                        aria-label={label}
                        value={draft ?? value}
                        onChange={(e) => setDraft(e.target.value)}
                        onBlur={commitDraft}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitDraft();
                            if (e.key === 'Escape') setDraft(null);
                        }}
                        className="w-14 rounded-xl border-2 border-purple-200 bg-white px-2 py-1.5 text-center text-sm font-semibold text-purple-900 focus:border-pink-400 focus:outline-none"
                    />
                    <button
                        type="button"
                        aria-label={`Add to ${label.toLowerCase()}`}
                        disabled={value >= max}
                        onClick={() => onResize(edge, value + 1)}
                        className={stepButtonStyles}
                    >
                        +
                    </button>
                </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                Add / remove at
                <div className="flex gap-1">
                    {edges.map((option) => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={edge === option}
                            onClick={() => setEdge(option)}
                            className={`rounded-full px-2.5 py-1 font-semibold capitalize transition-colors ${edge === option ? 'bg-pink-500 text-white' : 'bg-purple-100 text-purple-900 hover:bg-purple-200'}`}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
