import { MOST } from './places';
import { z } from 'zod';

// Zod can speed itself up by turning text into code. The page policy forbids that, so it isn’t tried.
z.config({ jitless: true });

/** Everything that comes out of the frame. Each text has a limit, because a stranger wrote what is in it. */
const text = (most: number) => z.string().max(most);
const count = z.number().int().nonnegative().max(1_000_000);

/** A formatting tag such as “b” has no place of its own. Then this is its name, and the place is that of the tag around it. */
const inside = text(20).nullable();

const place = z.object({
  /** Which element, counted by the runner. The tool sends it back to ask where the element is. */
  ref: count,
  /** Where its tag starts in the pasted code. Null for an element that the browser added. */
  at: count.nullable(),
  inside,
  target: text(300),
  why: z.array(text(400)).max(8),
});

const blocked = z.object({ what: text(60), address: text(300) });

const ruleInfo = z.object({
  id: text(60),
  help: text(300),
  link: text(300),
  tags: z.array(text(40)).max(30),
});

const kind = z.enum(['picture', 'link', 'heading', 'field', 'button', 'title', 'language']);

const seen = z.object({
  kind,
  ref: count,
  at: count.nullable(),
  inside,
  text: text(200),
  /** For a link: the address in its code. */
  goes: text(200),
});

const ranRule = z.object({
  id: text(60),
  /** False when axe-core reports that the rule crashed. Then nobody knows what it would have found. */
  ran: z.boolean(),
  failed: z.array(place).max(MOST),
  failedCount: count,
  unsure: z.array(place).max(MOST),
  unsureCount: count,
});

/** The runner keeps to these two. A message over a limit would be thrown away, and an end that never arrives is a false “took too long”. */
export const TALLEST = 1_000_000;
export const MOST_BLOCKED = 100;

const key = text(60);

export const fromFrame = z.discriminatedUnion('is', [
  z.object({
    is: z.literal('begun'),
    key,
    axe: text(20),
    rules: z.array(ruleInfo).min(1).max(200),
    seen: z.array(seen).max(400),
    /** How many there are of each kind. The list above holds only the first ones. */
    counts: z.array(z.object({ kind, count })).max(10),
    /** Nothing in it can be seen. So what the checks say is about an empty page. */
    empty: z.boolean(),
    /** Places where another page would stand. Nothing can look into them. */
    frames: count,
  }),
  z.object({ is: z.literal('results'), key, rules: z.array(ranRule).max(200) }),
  z.object({ is: z.literal('blocked'), key, list: z.array(blocked).max(MOST_BLOCKED), count }),
  z.object({ is: z.literal('ended'), key, height: z.number().min(0).max(TALLEST) }),
  z.object({
    is: z.literal('place'),
    key,
    ref: count,
    x: z.number(),
    y: z.number(),
    width: z.number().min(0),
    height: z.number().min(0),
  }),
]);

export type FromFrame = z.infer<typeof fromFrame>;
export type Begun = Omit<Extract<FromFrame, { is: 'begun' }>, 'is' | 'key'>;
export type Place = z.infer<typeof place>;
export type Blocked = z.infer<typeof blocked>;
export type RuleInfo = z.infer<typeof ruleInfo>;
export type RanRule = z.infer<typeof ranRule>;
export type Seen = z.infer<typeof seen>;
export type Box = Omit<Extract<FromFrame, { is: 'place' }>, 'is' | 'key'>;

/** The orders. They carry no content of the page. */
export type ToFrame =
  | { readonly is: 'start'; readonly key: string }
  | { readonly is: 'show'; readonly key: string; readonly ref: number }
  | { readonly is: 'stop'; readonly key: string };
