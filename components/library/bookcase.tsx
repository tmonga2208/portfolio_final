"use client"

import { useEffect, useRef, useState } from "react";
import { HeldBook, type Held } from "@/components/library/held-book";
import { Volume, coverWidth, type Size } from "@/components/library/volume";
import type { Book, Spine } from "@/types/library";

/** Space between two series standing on the same shelf. */
const SERIES_GAP = 22;
/** How far the last book on a shelf leans, in degrees, when there is room for it to. */
const LEAN = 7;
const BOARD = 46;
/** What the server lays shelves out for; the browser measures the real width before showing them. */
const ASSUMED_WIDTH = 1088;

export interface Shelf {
    name: string;
    books: Book[];
}

interface Standing {
    book: Book;
    label: string;
    size: Size;
}

interface Group {
    name: string;
    /** How far through the series I am, for the shelf edge. */
    progress: string;
    books: Standing[];
    width: number;
}

function progressOf(books: Book[]): string {
    const read = books.filter((b) => b.status === "read").length;
    return read === books.length ? `${read} read` : `${read} of ${books.length} read`;
}

/** The whole bookcase in a line: "40 read, 2 unread, 1 not finished". */
function tally(books: Book[]): string {
    const count = (status: Book["status"]) => books.filter((b) => b.status === status).length;
    return [
        [count("read"), "read"],
        [count("unread"), "unread"],
        [count("chose not to finish"), "not finished"],
    ]
        .filter(([n]) => n)
        .map((part) => part.join(" "))
        .join(", ");
}

/** "Harry Potter and the " printed on seven spines in a row says nothing; drop what a series shares. */
function spineLabels(shelf: Shelf): string[] {
    const titles = shelf.books.map((b) => b.title.split(" "));
    let shared = 0;
    if (titles.length > 2) {
        while (titles.every((words) => words.length > shared + 1 && words[shared] === titles[0][shared])) shared++;
    }
    // A lone "The" is part of the title, not a series name.
    if (shared < 2) return shelf.books.map((b) => b.title);
    return titles.map((words) => {
        const rest = words.slice(shared).join(" ");
        return rest[0].toUpperCase() + rest.slice(1);
    });
}

/** Sizes are made up but fixed per book: a series shares a height, thickness varies. */
function toGroup(shelf: Shelf, scale: number): Group {
    const labels = spineLabels(shelf);
    const seriesHeight = 214 + ((shelf.name.length * 7) % 5) * 8;
    const books = shelf.books.map((book, i) => {
        const loose = book.series ? 0 : ((book.id * 5) % 4) * 6;
        const thickness = Math.max(36 + ((book.id * 7) % 5) * 4, labels[i].length > 20 ? 46 : 0);
        return {
            book,
            label: labels[i],
            size: { thickness: Math.round(thickness * scale), height: Math.round((seriesHeight - loose) * scale) },
        };
    });
    return { name: shelf.name, progress: progressOf(shelf.books), books, width: books.reduce((sum, b) => sum + b.size.thickness, 0) };
}

/** Fills shelves left to right, keeping a series together unless it is wider than a whole shelf. */
function toRows(groups: Group[], width: number): Group[][] {
    const rows: Group[][] = [[]];
    let used = 0;
    const place = (group: Group) => {
        const gap = used ? SERIES_GAP : 0;
        if (used && used + gap + group.width > width) {
            rows.push([]);
            used = 0;
        }
        rows[rows.length - 1].push(group);
        used += (used ? SERIES_GAP : 0) + group.width;
    };

    for (const group of groups) {
        let part: Group = { ...group, books: [], width: 0 };
        for (const standing of group.books) {
            if (part.books.length && part.width + standing.size.thickness > width) {
                place(part);
                part = { ...group, books: [], width: 0 };
            }
            part.books.push(standing);
            part.width += standing.size.thickness;
        }
        place(part);
    }
    return rows;
}

function ShelfRow({
    groups,
    width,
    spines,
    heldId,
    order,
    onTake,
}: {
    groups: Group[];
    width: number;
    spines: Record<number, Spine>;
    heldId?: number;
    /** How many books stand on the shelves above, so they settle in reading order. */
    order: number;
    onTake: (held: Held, slot: HTMLElement) => void;
}) {
    const tallest = Math.max(...groups.flatMap((g) => g.books.map((b) => b.size.height)));
    const deepest = (tallest * 2) / 3;
    const used = groups.reduce((sum, g) => sum + g.width, 0) + SERIES_GAP * (groups.length - 1);
    const last = groups.at(-1)!.books.at(-1)!;
    const leanRoom = last.size.height * Math.sin((LEAN * Math.PI) / 180);
    const leans = width - used > leanRoom + 24;
    const starts = groups.map((_, g) => groups.slice(0, g).reduce((sum, x) => sum + x.books.length, order));

    return (
        <div
            className="relative"
            style={{ perspective: 1300, perspectiveOrigin: "50% -130px", height: tallest + BOARD }}
        >
            {/* The board: its top, running back to the wall, then its front edge. */}
            <div
                aria-hidden
                className="absolute inset-x-0 bg-[color-mix(in_oklab,var(--foreground)_13%,var(--background))]"
                style={{
                    top: tallest,
                    height: deepest + 16,
                    transformOrigin: "50% 0",
                    transform: `translateZ(${-deepest}px) rotateX(-90deg) scaleY(-1)`,
                }}
            />
            <div
                aria-hidden
                className="absolute inset-x-0 bg-[color-mix(in_oklab,var(--foreground)_20%,var(--background))]"
                style={{ top: tallest, height: BOARD, transform: "translateZ(16px)" }}
            />
            <div className="absolute inset-x-0 flex items-end transform-3d" style={{ top: 0, height: tallest, gap: SERIES_GAP }}>
                {groups.map((group, g) => (
                    <section key={group.name} className="relative transform-3d" style={{ width: group.width }}>
                        <ul aria-label={group.name} className="flex items-end transform-3d">
                            {group.books.map(({ book, label, size }, b) => {
                                const leaning = leans && book === last.book;
                                return (
                                    <li
                                        key={book.id}
                                        className="group/book relative shrink-0 transform-3d"
                                        style={{
                                            width: size.thickness,
                                            height: size.height,
                                            transformOrigin: "0 100%",
                                            transform: leaning ? `translateX(${leanRoom}px) rotate(${-LEAN}deg)` : undefined,
                                        }}
                                    >
                                        <div
                                            className="pointer-events-none origin-bottom animate-shelve transform-3d motion-reduce:animate-none"
                                            style={{ animationDelay: `${(starts[g] + b) * 16}ms` }}
                                        >
                                            {/* Tips out by the top, the way a finger pulls a book from a full shelf. */}
                                            <div className="origin-bottom transition-transform duration-300 ease-out transform-3d group-hover/book:[transform:translateZ(22px)_rotateX(-17deg)] group-has-focus-visible/book:[transform:translateZ(22px)_rotateX(-17deg)] motion-reduce:transition-none">
                                                <div
                                                    className="transform-3d"
                                                    style={{
                                                        transform: `translateZ(${-coverWidth(size) / 2}px)`,
                                                        visibility: heldId === book.id ? "hidden" : undefined,
                                                    }}
                                                >
                                                    <Volume
                                                        book={book}
                                                        label={label}
                                                        spine={spines[book.id]}
                                                        size={size}
                                                        sizes="160px"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Take out ${book.title} by ${book.author}`}
                                            onClick={(event) =>
                                                onTake(
                                                    {
                                                        book,
                                                        label,
                                                        size,
                                                        spine: spines[book.id],
                                                        from: event.currentTarget.getBoundingClientRect(),
                                                    },
                                                    event.currentTarget
                                                )
                                            }
                                            className="absolute inset-0 cursor-pointer outline-offset-2 outline-brand focus-visible:outline-2"
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                        <div
                            className="absolute inset-x-0 top-full flex flex-col justify-center pl-2 text-sm leading-tight"
                            style={{ height: BOARD, transform: "translateZ(17px)" }}
                        >
                            <h2 title={group.name} className="truncate font-semibold">
                                {group.name}
                            </h2>
                            <p className="truncate">{group.progress}</p>
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}

/** The library as a bookcase: spines out, series side by side, any book yours to pick up. */
export function Bookcase({ shelves, spines }: { shelves: Shelf[]; spines: Record<number, Spine> }) {
    const ref = useRef<HTMLDivElement>(null);
    const [measured, setWidth] = useState(0);
    const width = measured || ASSUMED_WIDTH;
    const [held, setHeld] = useState<Held | null>(null);
    // Outlives `held`, so the gap on the shelf stays until the book is back in it.
    const [gap, setGap] = useState<number>();
    const slot = useRef<HTMLElement>(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);

    const rows = toRows(shelves.map((s) => toGroup(s, width < 640 ? 0.84 : 1)), width);

    return (
        <div ref={ref} className="mt-14">
            <p className="text-xl">{tally(shelves.flatMap((s) => s.books))}</p>
            <div
                // Remounted once measured, so the books settle on the shelves people actually see.
                key={measured ? "measured" : "assumed"}
                className={`mt-10 flex flex-col gap-12 ${measured ? "" : "invisible overflow-hidden"}`}
            >
                {rows.map((groups, r) => (
                    <ShelfRow
                        key={groups[0].books[0].book.id}
                        groups={groups}
                        width={width}
                        spines={spines}
                        heldId={gap}
                        order={rows.slice(0, r).flat().reduce((sum, g) => sum + g.books.length, 0)}
                        onTake={(next, from) => {
                            slot.current = from;
                            setHeld(next);
                            setGap(next.book.id);
                        }}
                    />
                ))}
            </div>
            <HeldBook
                held={held}
                onPutBack={() => setHeld(null)}
                onShelved={() => {
                    setGap(undefined);
                    slot.current?.focus({ preventScroll: true });
                }}
            />
        </div>
    );
}
