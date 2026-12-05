/** Provider-neutral shapes. Components and routes only know these, never a provider's raw payload. */
export type MusicTrack = {
  name: string;
  artist: string;
  album: string;
  url: string;
  image: string | null;
  nowPlaying: boolean;
  /** ISO timestamp. Null while the track is playing, or when the source gives no time. */
  playedAt: string | null;
};

/** `playcount` is null when the provider only ranks tracks (Spotify). */
export type TopTrack = MusicTrack & { playcount: number | null };

export type TopTracks = {
  tracks: TopTrack[];
  /** Human label of the window the provider ranks over, e.g. "last 4 weeks". */
  period: string;
};

export interface MusicProvider {
  readonly name: string;
  /** False when the env vars it needs are missing; such a provider is skipped. */
  isConfigured(): boolean;
  /** The track playing now, else the last one played. */
  getNowPlaying(): Promise<MusicTrack | null>;
  /** Newest first, and the track playing right now comes first when there is one. */
  getRecentTracks(limit: number): Promise<MusicTrack[]>;
  getTopTracks(limit: number): Promise<TopTracks>;
}

/** What the API routes send. `unavailable` means every provider failed, as opposed to nothing played. */
export type NowResponse = { track: MusicTrack | null; unavailable?: boolean };
export type RecentResponse = { tracks: MusicTrack[]; unavailable?: boolean };
