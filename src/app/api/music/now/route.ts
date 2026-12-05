import { NextResponse } from 'next/server';
import { getNowPlaying } from '@/lib/music';
import type { NowResponse } from '@/lib/music/types';

export const revalidate = 30;

export async function GET() {
  try {
    const track = await getNowPlaying();
    return NextResponse.json<NowResponse>({ track });
  } catch {
    // Already logged by the provider chain. 503 tells "broken" apart from "nothing played".
    return NextResponse.json<NowResponse>({ track: null, unavailable: true }, { status: 503 });
  }
}
