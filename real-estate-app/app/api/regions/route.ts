import { NextRequest, NextResponse } from 'next/server'
import { searchLegalDongRegions } from '../../../server/legal-dong-codes.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() ?? ''
  if (query.length > 30) {
    return NextResponse.json({ suggestions: [] }, { status: 400 })
  }

  try {
    const suggestions = await searchLegalDongRegions(query)
    return NextResponse.json({ suggestions }, {
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 500 })
  }
}
