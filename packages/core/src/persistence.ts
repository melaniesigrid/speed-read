/**
 * Persistence boundary.
 *
 * v1 is local-only, but reading position and stats sit behind this interface so a
 * cloud-sync implementation can be added later WITHOUT changing call sites. No
 * concrete store is implemented yet — that is the next increment (local first,
 * e.g. IndexedDB on web / a storage adapter on RN). Defining the seam now is
 * deliberate; implementing storage prematurely is not.
 *
 * Stats are intentionally modelled as derived from recorded EVENTS (sessions and
 * tokens actually shown), never estimates — so streaks, totals and milestones can
 * always be recomputed from the event log rather than trusted blindly.
 */

export interface ReadingPosition {
  /** Stable identifier for the source document (e.g. content hash or imported id). */
  sourceId: string;
  /** Token-exact resume position. */
  tokenIndex: number;
  updatedAt: number;
}

export interface ReadingSessionEvent {
  sourceId: string;
  startedAt: number;
  endedAt: number;
  /** Tokens shown during this session (the basis for "words read"). */
  tokensShown: number;
  startIndex: number;
  endIndex: number;
}

export interface ReadingPositionStore {
  getPosition(sourceId: string): Promise<ReadingPosition | null>;
  savePosition(position: ReadingPosition): Promise<void>;
  appendSession(event: ReadingSessionEvent): Promise<void>;
  listSessions(sourceId?: string): Promise<ReadingSessionEvent[]>;
}
