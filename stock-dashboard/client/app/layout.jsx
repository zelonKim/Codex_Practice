import '../src/styles.css';

export const metadata = {
  title: '오늘의 시장 | 국내 주식 대시보드',
  description: '오늘 국내 주식시장의 흐름을 한 화면에서 확인하는 대시보드',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
