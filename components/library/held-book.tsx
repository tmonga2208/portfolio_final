"use client"

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, animate, motion, useMotionValue, usePresence, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { Volume, coverWidth, type Size } from "@/components/library/volume";
import type { Book, Spine } from "@/types/library";

export interface Held {
    book: Book;
    label: string;
    size: Size;
    spine: Spine;
    /** Where the book stood on screen when it was taken. */
    from: DOMRect;
}

const STATUS: Record<Book["status"], string> = {
    read: "Read",
    reading: "Reading now",
    unread: "Bought, not read yet",
    "chose not to finish": "Didn't finish",
    "": "",
};

/** Degrees about Y. Just short of square-on, so the book still looks like an object. */
const FACING_COVER = -64;
const FACING_SPINE = -14;
const HELD_HEIGHT = 340;
/** On short screens the book gives way so its details still fit under it. */
const HELD_SHARE = 0.46;

/** The book in hand: flies from its slot, turns to show the cover, and spins when dragged. */
function Turntable({ held }: { held: Held }) {
    const stage = useRef<HTMLButtonElement>(null);
    const dragged = useRef(false);
    const still = useReducedMotion();
    const [present, safeToRemove] = usePresence();

    const [height] = useState(() => Math.min(HELD_HEIGHT, window.innerHeight * HELD_SHARE));
    const growth = height / held.size.height;
    const size = { height, thickness: held.size.thickness * growth };

    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const scale = useMotionValue(1 / growth);
    const rotateX = useMotionValue(0);
    const rotateY = useMotionValue(0);

    useEffect(() => {
        const box = stage.current!.getBoundingClientRect();
        const shelf = {
            x: held.from.x + held.from.width / 2 - (box.x + box.width / 2),
            y: held.from.y + held.from.height / 2 - (box.y + box.height / 2),
        };
        const spring = still ? { duration: 0 } : ({ type: "spring", stiffness: 130, damping: 20 } as const);
        const back = still ? { duration: 0 } : ({ duration: 0.38, ease: [0.4, 0, 0.2, 1] } as const);

        if (present) {
            x.jump(shelf.x);
            y.jump(shelf.y);
        }
        const move = present ? spring : back;
        const runs = [
            animate(x, present ? 0 : shelf.x, move),
            animate(y, present ? 0 : shelf.y, move),
            animate(scale, present ? 1 : 1 / growth, move),
            animate(rotateX, present ? -8 : 0, move),
            animate(rotateY, present ? FACING_COVER : 0, move),
        ];
        if (!present) Promise.all(runs).then(() => safeToRemove());
        return () => runs.forEach((run) => run.stop());
    }, [present, safeToRemove, held, growth, still, x, y, scale, rotateX, rotateY]);

    function turn() {
        if (dragged.current) return;
        const next = rotateY.get() < (FACING_COVER + FACING_SPINE) / 2 ? FACING_SPINE : FACING_COVER;
        animate(rotateY, next, still ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 16 });
    }

    return (
        <motion.button
            ref={stage}
            type="button"
            aria-label="Turn the book"
            onPointerDown={() => (dragged.current = false)}
            onPan={(_, info) => {
                dragged.current = true;
                rotateY.set(rotateY.get() + info.delta.x * 0.55);
                rotateX.set(Math.max(-40, Math.min(40, rotateX.get() - info.delta.y * 0.3)));
            }}
            onClick={turn}
            className="relative flex shrink-0 cursor-grab touch-none items-center justify-center rounded-lg outline-none select-none focus-visible:ring-2 focus-visible:ring-brand active:cursor-grabbing"
            style={{ width: coverWidth(size) + 60, height: height + 30, perspective: 1300 }}
        >
            <motion.div className="pointer-events-none transform-3d" style={{ x, y, scale, rotateX, rotateY }}>
                <Volume book={held.book} label={held.label} spine={held.spine} size={size} sizes="340px" />
            </motion.div>
        </motion.button>
    );
}

export function HeldBook({
    held,
    onPutBack,
    onShelved,
}: {
    held: Held | null;
    onPutBack: () => void;
    /** Called once the book is back in its slot. */
    onShelved: () => void;
}) {
    const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.3 } };

    return (
        <Dialog.Root open={held !== null} onOpenChange={(open) => !open && onPutBack()}>
            <AnimatePresence onExitComplete={onShelved}>
                {held && (
                    <Dialog.Portal key={held.book.id} forceMount>
                        <Dialog.Overlay asChild forceMount>
                            <motion.div {...fade} className="fixed inset-0 z-[60] bg-background/[0.96]" />
                        </Dialog.Overlay>
                        <Dialog.Content
                            forceMount
                            aria-describedby={undefined}
                            // There is no trigger for Radix to return to; onShelved focuses the slot.
                            onCloseAutoFocus={(event) => event.preventDefault()}
                            // Anywhere that isn't the book or its details puts it back.
                            onClick={(event) => event.target === event.currentTarget && onPutBack()}
                            className="fixed inset-0 z-[61] flex flex-col items-center justify-center gap-8 p-6 font-crimson outline-none sm:flex-row sm:gap-14"
                        >
                            <Turntable held={held} />
                            <motion.div {...fade} className="w-full max-w-sm text-center sm:text-left">
                                <Dialog.Title className="text-3xl font-bold leading-tight text-balance md:text-4xl">
                                    {held.book.title}
                                </Dialog.Title>
                                <p className="mt-2 text-xl text-muted-foreground">{held.book.author}</p>
                                <p className="mt-4 text-lg">
                                    {STATUS[held.book.status]}
                                    {held.book.series && <span className="text-muted-foreground">, from {held.book.series}</span>}
                                </p>
                                {held.book.buyLink && (
                                    <a
                                        href={held.book.buyLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="link-underline mt-5 font-sans text-sm font-medium text-brand"
                                    >
                                        Buy on Amazon
                                    </a>
                                )}
                                <p className="mt-6 text-base text-muted-foreground">Drag the book to turn it around.</p>
                            </motion.div>
                            <Dialog.Close
                                aria-label="Put the book back"
                                className="absolute right-5 top-5 rounded-full border border-border p-2.5 outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
                            >
                                <X className="size-5" />
                            </Dialog.Close>
                        </Dialog.Content>
                    </Dialog.Portal>
                )}
            </AnimatePresence>
        </Dialog.Root>
    );
}
