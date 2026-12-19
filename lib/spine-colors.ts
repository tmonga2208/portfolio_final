import { join } from "node:path";
import sharp from "sharp";
import type { Book, Spine } from "@/types/library";

const FALLBACK: Spine = { color: "#043360", ink: "#faf9f6" };
const LIGHT_INK = "#faf9f6";
const DARK_INK = "#1a1a1a";

function luminance([r, g, b]: number[]): number {
    const [lr, lg, lb] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** The colour a cover is remembered by: its most common hue, with vivid pixels counting for more. */
async function colorOf(coverUrl: string): Promise<Spine> {
    const pixels = await sharp(join(process.cwd(), "public", coverUrl))
        .resize(40, 60, { fit: "cover" })
        .flatten()
        .toColourspace("srgb")
        .removeAlpha()
        .raw()
        .toBuffer();

    const buckets = new Map<string, { weight: number; sum: number[] }>();
    for (let i = 0; i + 2 < pixels.length; i += 3) {
        const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
        const [r, g, b] = rgb;
        const max = Math.max(r, g, b);
        const chroma = max - Math.min(r, g, b);
        const hue =
            chroma === 0 ? 0 : max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
        const key = chroma < 24 ? `grey-${Math.floor(max / 86)}` : `${Math.floor(hue * 3)}-${Math.floor(max / 86)}`;
        const weight = 0.12 + chroma / 255;

        const bucket = buckets.get(key) ?? { weight: 0, sum: [0, 0, 0] };
        bucket.weight += weight;
        bucket.sum = bucket.sum.map((v, n) => v + rgb[n] * weight);
        buckets.set(key, bucket);
    }

    const top = Array.from(buckets.values()).reduce((a, b) => (b.weight > a.weight ? b : a));
    const rgb = top.sum.map((v) => Math.round(v / top.weight));
    // Whichever ink contrasts more; one of the two always clears 4.5:1.
    const light = luminance(rgb);
    return { color: `rgb(${rgb.join(" ")})`, ink: light > 0.179 ? DARK_INK : LIGHT_INK };
}

/** A spine colour for every book, worked out from its cover when the site builds. */
export async function spineColors(books: Book[]): Promise<Record<number, Spine>> {
    const entries = await Promise.all(
        books.map(async (book) => {
            if (!book.coverUrl.startsWith("/")) return [book.id, FALLBACK] as const;
            const spine = await colorOf(book.coverUrl).catch(() => FALLBACK);
            return [book.id, spine] as const;
        })
    );
    return Object.fromEntries(entries);
}
