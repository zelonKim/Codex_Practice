import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '집값 노트 · 아파트 실거래가',
  description: '지역과 단지별 아파트 실거래가를 간편하게 찾아보세요.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><head><meta name="theme-color" content="#f5f6f8" /><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Noto+Sans+KR:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head><body>{children}</body></html>
}
