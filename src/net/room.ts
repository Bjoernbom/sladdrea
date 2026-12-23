/** Picks a transport: our own relay server when it answers, otherwise browser to browser. */
import { NetError, type NetRoom } from '../shared/types';
import { ALPHABET, openWs, resumeWs, savedSeat } from './ws';

const HEALTH_TIMEOUT = 2500;
/** Room server on another address, for a page that only serves files (GitHub Pages). See cloud/. */
const RELAY = String(import.meta.env?.VITE_RELAY ?? '').trim();
const here = (file: string) => new URL(file, document.baseURI);

/** Upper-cases and keeps the first four valid letters. Shorter input gives a shorter string. */
export function normalizeCode(s: string): string {
  return [...s.toUpperCase()].filter((c) => ALPHABET.includes(c)).slice(0, 4).join('');
}

let known: 'ws' | 'p2p' | null = null;

async function pick(): Promise<'ws' | 'p2p'> {
  const forced = new URLSearchParams(location.search).get('net');
  if (forced === 'ws' || forced === 'p2p') return forced;
  if (known) return known;
  try {
    const res = await fetch(here('health'), { cache: 'no-store', signal: AbortSignal.timeout(HEALTH_TIMEOUT) });
    const body = res.ok ? await res.json().catch(() => null) : null;
    known = body?.app === 'sladdrea' ? 'ws' : 'p2p';
    return known;
  } catch {
    return 'p2p'; // no answer at all: may be temporary, so ask again next time
  }
}

async function p2pRoom(code?: string): Promise<NetRoom> {
  const p2p = await import('./p2p').catch(() => { throw new NetError('network'); });
  return code === undefined ? p2p.hostP2p() : p2p.joinP2p(code);
}

const relayUrl = (base: string | URL, code?: string) => {
  const url = new URL('ws', base);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  if (code === undefined) url.searchParams.set('ny', '1'); else url.searchParams.set('rum', code);
  return url.href;
};

async function open(code?: string): Promise<NetRoom> {
  const forced = new URLSearchParams(location.search).get('net');
  if (RELAY && !forced) {
    try { return await openWs(relayUrl(RELAY.endsWith('/') ? RELAY : RELAY + '/', code), code); }
    catch (e) {
      // Server out of reach or out of quota: the host opened a direct room instead, so look there too.
      if (e instanceof NetError && e.code === 'full') throw e;
      try { return await p2pRoom(code); } catch { throw e; }
    }
  }
  return await pick() === 'ws' ? openWs(relayUrl(here('./'), code), code) : p2pRoom(code);
}

export function createRoom(): Promise<NetRoom> {
  return open();
}

export async function joinRoom(code: string): Promise<NetRoom> {
  const clean = normalizeCode(code);
  if (clean.length !== 4) throw new NetError('not-found');
  return open(clean);
}

/** The page was loaded again in a tab that has a seat in this room. */
export const hasSeat = (code: string) => savedSeat(code) !== null;
export async function resumeRoom(code: string): Promise<NetRoom | null> {
  const seat = savedSeat(code);
  return seat && resumeWs(seat);
}
