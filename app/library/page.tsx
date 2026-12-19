import { Bookcase, type Shelf } from "@/components/library/bookcase";
import { Cover } from "@/components/library/cover";
import { SectionHeading } from "@/components/section-heading";
import { SiteNav } from "@/components/site-nav";
import { spineColors } from "@/lib/spine-colors";
import { books, type Book } from "@/types/library";

/** Groups books by series, in the order the series first appear. */
function toShelves(list: Book[]): Shelf[] {
    const shelves = new Map<string, Book[]>();
    for (const book of list) {
        const name = book.series ?? "Standalones";
        shelves.set(name, [...(shelves.get(name) ?? []), book]);
    }
    return Array.from(shelves, ([name, books]) => ({ name, books }));
}

/** The book marked "reading", given pride of place above the shelves. */
function CurrentlyReading({ book }: { book: Book }) {
    return (
        <section className="flex flex-col gap-6 rounded-2xl border border-border p-6 sm:flex-row sm:items-center sm:gap-8 md:p-8">
            <div className="relative aspect-2/3 w-28 shrink-0 overflow-hidden rounded-r-md rounded-l-sm bg-muted shadow-lg sm:w-32">
                <Cover book={book} sizes="128px" />
            </div>
            <div>
                <p className="flex items-center gap-2.5 font-sans text-xs uppercase tracking-[0.25em] text-brand">
                    <span aria-hidden className="relative flex size-2">
                        <span className="absolute inline-flex size-full rounded-full bg-brand opacity-60 motion-safe:animate-ping" />
                        <span className="relative inline-flex size-2 rounded-full bg-brand" />
                    </span>
                    Currently reading
                </p>
                <h2 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">{book.title}</h2>
                <p className="mt-1 text-lg text-muted-foreground">{book.author}</p>
                {book.buyLink && (
                    <a
                        href={book.buyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-underline mt-4 text-sm font-medium text-brand"
                    >
                        Buy on Amazon
                    </a>
                )}
            </div>
        </section>
    );
}

export default async function LibraryPage() {
    const reading = books.filter((b) => b.status === "reading");
    const shelves = toShelves(books.filter((b) => b.status !== "reading"));

    return (
        <>
            <SiteNav />
            <main className="mx-auto max-w-6xl px-6 pb-24 pt-32 font-crimson md:px-8">
                <SectionHeading as="h1">
                    Library
                </SectionHeading>
                <p className="mt-6 max-w-2xl text-xl text-muted-foreground">
                    Books I&apos;m reading and have read lately. Take one off the shelf.
                </p>

                <div className="mt-12 flex flex-col gap-4">
                    {reading.map((book) => (
                        <CurrentlyReading key={book.id} book={book} />
                    ))}
                </div>

                <Bookcase shelves={shelves} spines={await spineColors(books)} />
            </main>
        </>
    );
}
