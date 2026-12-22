/** Picks a transport: our own relay server when it answers, otherwise browser to browser. */
import { NetError, type NetRoom } from '../shared/types';
import { ALPHABET, openWs } from './ws';

const HEALTH_TIMEOUT = 2500;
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

async function open(code?: string): Promise<NetRoom> {
  if (await pick() === 'ws') {
    const url = here('ws');
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return openWs(url.href, code);
  }
  const p2p = await import('./p2p').catch(() => { throw new NetError('network'); });
  return code === undefined ? p2p.hostP2p() : p2p.joinP2p(code);
}

export function createRoom(): Promise<NetRoom> {
  return open();
}

export async function joinRoom(code: string): Promise<NetRoom> {
  const clean = normalizeCode(code);
  if (clean.length !== 4) throw new NetError('not-found');
  return open(clean);
}
