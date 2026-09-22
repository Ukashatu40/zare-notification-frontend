import { io, type Socket } from 'socket.io-client';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { refreshSession } from '@/api/client';
import { getSession } from '@/auth/session';

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/** A state change as the dashboard gateway broadcasts it (camelCase: it bypasses the REST serializer). */
export const stateEvent = z.object({
  notificationId: z.string(),
  userId: z.string(),
  eventType: z.string(),
  channel: z.string(),
  fromStatus: z.string().nullable(),
  toStatus: z.string(),
  timestamp: z.string(),
});
export type StateEvent = z.infer<typeof stateEvent>;

let socket: Socket | null = null;
let users = 0;
/** How many times in a row the server has hung up on us on purpose. */
let serverHangups = 0;
const refusedListeners = new Set<() => void>();
const MAX_HANGUPS = 2;

/** One connection is shared by every screen that wants live data. */
function acquire(): Socket {
  users += 1;
  if (!socket) {
    socket = io(`${BASE}/dashboard`, {
      // A function, so every reconnect presents the current token rather than the one from first connect.
      auth: (cb) => cb({ token: getSession()?.accessToken ?? '' }),
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10_000,
    });
    // The server drops sockets whose token expired. Get a fresh one, then reconnect.
    // If it keeps happening the answer is "no" (feature off, or a role it refuses), not "try again".
    socket.on('disconnect', (reason) => {
      if (reason !== 'io server disconnect') return;
      serverHangups += 1;
      if (serverHangups > MAX_HANGUPS) {
        refusedListeners.forEach((f) => f());
        return;
      }
      void refreshSession().then((s) => s && socket?.connect());
    });
    socket.on('subscribed', () => {
      serverHangups = 0;
    });
  }
  return socket;
}

function release(): void {
  users = Math.max(0, users - 1);
  if (users === 0 && socket) {
    socket.disconnect();
    socket = null;
    serverHangups = 0;
  }
}

export type StreamStatus = 'connecting' | 'live' | 'unavailable';
export type Scope = 'firehose' | { userId: string };

/** Subscribes to state changes for as long as `enabled`. `unavailable` means the server refused (role, or feature off). */
export function useStateStream(scope: Scope, onEvent: (e: StateEvent) => void, enabled = true): StreamStatus {
  const [status, setStatus] = useState<StreamStatus>('connecting');
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });
  const userId = typeof scope === 'string' ? null : scope.userId;

  useEffect(() => {
    if (!enabled) return;
    const s = acquire();
    const join = () => s.emit(userId ? 'subscribe:user' : 'subscribe:firehose', userId ? { userId } : undefined);
    const onConnect = () => join();
    const onSubscribed = () => setStatus('live');
    const onDown = () => setStatus('connecting');
    const onRefused = () => setStatus('unavailable');
    const onState = (raw: unknown) => {
      const parsed = stateEvent.safeParse(raw);
      if (parsed.success) handler.current(parsed.data);
    };
    refusedListeners.add(onRefused);
    s.on('connect', onConnect);
    s.on('subscribed', onSubscribed);
    s.on('disconnect', onDown);
    s.on('error', onRefused);
    s.on('notification:state', onState);
    if (s.connected) join();
    return () => {
      refusedListeners.delete(onRefused);
      s.off('connect', onConnect);
      s.off('subscribed', onSubscribed);
      s.off('disconnect', onDown);
      s.off('error', onRefused);
      s.off('notification:state', onState);
      release();
    };
  }, [userId, enabled]);

  return enabled ? status : 'unavailable';
}
