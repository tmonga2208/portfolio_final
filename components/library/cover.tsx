"use client"

import { useState } from "react";
import Image from "next/image";
import type { Book } from "@/types/library";

/**
 * A book cover. The title is typeset underneath, so a cover that is slow to
 * arrive or never does (Open Library goes down often) still reads as a book.
 */
export function Cover({ book, sizes }: { book: Book; sizes: string }) {
    const [failed, setFailed] = useState(false);

    return (
        <>
            {/* Navy in both themes: the light-mode brand, which also sits well on black. */}
            <div className="absolute inset-0 flex flex-col justify-between bg-[#043360] p-2.5 text-[#faf9f6] sm:p-3">
                <p className="line-clamp-5 text-xs font-bold leading-tight break-words sm:text-sm">{book.title}</p>
                <p className="font-sans text-[0.6rem] uppercase tracking-[0.15em] opacity-75">{book.author}</p>
            </div>
            {book.coverUrl && !failed && (
                <Image
                    src={book.coverUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes={sizes}
                    onError={() => setFailed(true)}
                />
            )}
            {/* The crease where the cover meets the spine. */}
            <span
                aria-hidden
                className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 via-white/15 to-transparent"
            />
        </>
    );
}
