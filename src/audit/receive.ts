import { fromFrame } from './messages';
import type { Begun, Blocked, Box, FromFrame, RanRule, ToFrame } from './messages';

/** After this the frame is taken away. The rules that are done by then stay. */
export const TIME_LIMIT = 20_000;

/** How an audit ended. “again” means that the frame loaded a second time, so nobody knows whose results these are. */
export type Ending = 'done' | 'stopped' | 'time' | 'again';

export interface Listener {
  readonly begun: (begun: Begun) => void;
  readonly results: (rules: readonly RanRule[]) => void;
  readonly blocked: (list: readonly Blocked[], count: number) => void;
  readonly ended: (how: Ending, height: number) => void;
  readonly place: (box: Box) => void;
}

export interface Session {
  readonly show: (ref: number) => void;
  readonly stop: () => void;
  /** Stops listening. The frame itself belongs to the screen. */
  readonly close: () => void;
}

/** Starts the checks in one frame and takes in what comes back, but only from this frame and for this audit. */
export function receive(frame: HTMLIFrameElement, on: Listener): Session {
  // A new key for each audit. An answer that arrives late, for the page before, doesn’t have it.
  const key = crypto.randomUUID();
  let phase: 'loading' | 'running' | 'ended' | 'closed' = 'loading';
  let begun = false;
  let asked = false;
  const waiting = new Set<string>();
  // The frame has no address of its own, so there is none to name. The orders carry nothing about the page.
  const send = (order: ToFrame) => frame.contentWindow?.postMessage(order, '*');

  const end = (how: Ending, height = 0) => {
    clearTimeout(timer);
    phase = 'ended';
    on.ended(how, height);
  };

  const take = (m: FromFrame) => {
    switch (m.is) {
      case 'begun':
        if (phase !== 'running' || begun) return;
        begun = true;
        for (const rule of m.rules) waiting.add(rule.id);
        on.begun({
          axe: m.axe,
          rules: m.rules,
          seen: m.seen,
          counts: m.counts,
          empty: m.empty,
          frames: m.frames,
        });
        return;
      case 'results': {
        // Each rule counts once, and only if it was announced.
        const news = phase === 'running' ? m.rules.filter((r) => waiting.delete(r.id)) : [];
        if (news.length > 0) on.results(news);
        return;
      }
      case 'blocked':
        on.blocked(m.list, m.count);
        return;
      case 'ended':
        if (phase === 'running') end(asked && waiting.size > 0 ? 'stopped' : 'done', m.height);
        return;
      case 'place':
        on.place(m);
    }
  };

  const onMessage = (e: MessageEvent<unknown>) => {
    // A sandboxed frame has the origin “null”. Nothing else that could talk to this page does.
    if (e.source !== frame.contentWindow || e.origin !== 'null') return;
    const m = fromFrame.safeParse(e.data);
    if (m.success && m.data.key === key) take(m.data);
  };

  const onLoad = () => {
    if (phase === 'loading') {
      phase = 'running';
      send({ is: 'start', key });
    } else {
      close();
      on.ended('again', 0);
    }
  };

  const close = () => {
    clearTimeout(timer);
    phase = 'closed';
    window.removeEventListener('message', onMessage);
    frame.removeEventListener('load', onLoad);
  };

  const timer = setTimeout(() => end('time'), TIME_LIMIT);
  window.addEventListener('message', onMessage);
  frame.addEventListener('load', onLoad);

  return {
    show: (ref) => send({ is: 'show', key, ref }),
    stop: () => {
      asked = true;
      send({ is: 'stop', key });
    },
    close,
  };
}
