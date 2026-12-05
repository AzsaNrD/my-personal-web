import { NextResponse } from 'next/server';
import { getNowPlaying } from '@/lib/music';
import type { NowResponse } from '@/lib/music/types';

// Not cached at this level: the card asks again the moment a track ends and needs the new one.
// Spotify's own answer is still cached for a few seconds inside the provider.
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const track = await getNowPlaying();
    return NextResponse.json<NowResponse>({ track });
  } catch {
    // Already logged by the provider chain. 503 tells "broken" apart from "nothing played".
    return NextResponse.json<NowResponse>({ track: null, unavailable: true }, { status: 503 });
  }
}
