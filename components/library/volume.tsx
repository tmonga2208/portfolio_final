import type { CSSProperties } from "react";
import { Cover } from "@/components/library/cover";
import type { Book, Spine } from "@/types/library";

export interface Size {
    /** Spine width. */
    thickness: number;
    height: number;
}

const COVER_RATIO = 2 / 3;
export const coverWidth = (size: Size) => size.height * COVER_RATIO;

const SPINE_SHADE =
    "linear-gradient(90deg, rgb(0 0 0 / .3), rgb(255 255 255 / .14) 18%, transparent 50%, rgb(0 0 0 / .26))";
const PAPER = "repeating-linear-gradient(90deg, #efe8d8 0 1px, #d9d0bc 1px 2px)";
const FACE = "absolute overflow-hidden backface-hidden";

/**
 * A book as a solid: spine towards you, front cover on its right, pages on top.
 * Turn it -90deg about Y to bring the cover round. Every ancestor up to the one
 * that sets the perspective has to preserve 3D.
 */
export function Volume({
    book,
    label,
    spine,
    size,
    sizes,
}: {
    book: Book;
    /** The title as printed on the spine, which can be shorter than the real one. */
    label: string;
    spine: Spine;
    size: Size;
    sizes: string;
}) {
    const { thickness, height } = size;
    const depth = coverWidth(size);
    const side: CSSProperties = { width: depth, height, left: (thickness - depth) / 2, top: 0 };
    const cap: CSSProperties = { width: thickness, height: depth, left: 0, top: (height - depth) / 2, background: PAPER };
    const surname = book.author.split(",")[0].trim().split(" ").at(-1);
    const unread = book.status === "unread";
    // The band takes about eight letters' worth of spine from the title.
    const length = label.length + (unread ? 8 : 0);
    const type = height * (length > 44 ? 0.052 : length > 24 ? 0.06 : 0.072);

    return (
        <div aria-hidden className="relative transform-3d" style={{ width: thickness, height }}>
            <div
                className={`${FACE} inset-0 flex flex-col items-center justify-between`}
                style={{
                    transform: `translateZ(${depth / 2}px)`,
                    background: `${SPINE_SHADE}, ${spine.color}`,
                    color: spine.ink,
                    padding: `${height * 0.055}px 0`,
                }}
            >
                <span
                    className="min-h-0 overflow-hidden text-balance font-crimson font-bold leading-[1.05] [text-orientation:sideways] [writing-mode:vertical-rl]"
                    style={{ fontSize: type, maxWidth: thickness - 6 }}
                >
                    {label}
                </span>
                {/* The paper band a book from the shop still wears. */}
                {unread && (
                    <span
                        className="mt-2 w-full shrink-0 bg-[#faf9f6] text-center font-sans font-medium text-[#1a1a1a] shadow-sm"
                        style={{ fontSize: thickness * 0.25, lineHeight: 1.7 }}
                    >
                        Unread
                    </span>
                )}
                <span
                    className="mt-2 shrink-0 font-sans [text-orientation:sideways] [writing-mode:vertical-rl]"
                    style={{ fontSize: height * 0.042 }}
                >
                    {surname}
                </span>
            </div>
            <div className={FACE} style={{ ...side, transform: `rotateY(90deg) translateZ(${thickness / 2}px)` }}>
                <Cover book={book} sizes={sizes} />
            </div>
            <div
                className={FACE}
                style={{
                    ...side,
                    transform: `rotateY(-90deg) translateZ(${thickness / 2}px)`,
                    background: `linear-gradient(rgb(0 0 0 / .18), rgb(0 0 0 / .18)), ${spine.color}`,
                }}
            />
            <div
                className={`${FACE} inset-0`}
                style={{ transform: `rotateY(180deg) translateZ(${depth / 2}px)`, background: PAPER }}
            />
            <div className={FACE} style={{ ...cap, transform: `rotateX(90deg) translateZ(${height / 2}px)` }} />
            <div className={FACE} style={{ ...cap, transform: `rotateX(-90deg) translateZ(${height / 2}px)` }} />
        </div>
    );
}
