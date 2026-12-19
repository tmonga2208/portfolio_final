import data from "@/content/library.json";

/** "unread" is bought but not started yet. */
export const BOOK_STATUSES = ["reading", "unread", "read", "chose not to finish"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export interface Book {
    id: number;
    title: string;
    author: string;
    /** The series it belongs to; books sharing one sit on the same shelf. */
    series?: string;
    coverUrl: string;
    status: BookStatus | "";
    rating?: number;
    buyLink?: string;
    /** Finishes "Reading <title>, …" in the homepage Now card. Leave out for just the title. */
    nowLine?: string;
    /** The day (YYYY-MM-DD) it last changed the Now card; the editor fills this in. */
    nowUpdated?: string;
}

/**
 * The shelf lives in content/library.json so the editor at /library/edit can
 * rewrite it; this is the copy the site was built with.
 */
export const books = data as Book[];

/** How a book's spine is printed in the bookshelf view. */
export interface Spine {
    color: string;
    ink: string;
}
