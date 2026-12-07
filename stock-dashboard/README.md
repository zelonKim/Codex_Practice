# 국내 주식시장 대시보드

Next.js App Router와 Route Handler로 구성한 국내 주식시장 대시보드입니다. 종목 시세는 Supabase에서 읽고, 지수·시장 열기·업종 데이터는 공공데이터포털에서 불러옵니다.

## 실행

Node.js 20.9 이상을 권장합니다.

```bash
npm install
npm run dev
```

`npm test`는 워크스페이스에 정의된 테스트를 실행한 다음 Next.js 프로덕션 빌드를 수행합니다.

- 대시보드와 API: http://localhost:5173

## 데이터 연결

`/api/market/dashboard`는 Next.js Route Handler가 처리합니다. Route Handler는 서버에서 공공데이터포털의 금융위원회 지수시세정보를 조회해 지수 카드, 시장 열기, 업종 히트맵을 구성합니다. 데이터 조회에 실패하면 예시 데이터를 반환합니다.

종목 시세는 브라우저에서 공개용 Supabase 설정을 사용해 `daily_prices`의 최신 기준일 행만 읽습니다. 앱에는 시세 쓰기 경로가 없습니다. Supabase 조회에 실패하거나 데이터가 없으면 기존 API 응답의 종목 시세를 사용합니다.

시세는 실시간이 아닌 최신 제공 기준일의 일별 데이터입니다. 등락률 순위와 시장 상승·하락·보합 종목 수는 KOSPI·KOSDAQ 종목 데이터를 이용해 계산합니다. 업종 히트맵은 지수시세정보의 `KRX시리즈`만 사용하며, 화면의 12개 이름 중 API에 동일한 업종 지수가 있는 항목만 표시합니다. 조회 결과가 예시 데이터인지 실제 데이터인지는 화면 상단 라벨에서 확인할 수 있습니다.

관심 종목은 상단 검색창에서 종목명이나 코드로 찾아 추가하고 카드에서 해제할 수 있습니다. 선택한 종목 코드는 브라우저 `localStorage`에 저장되어 새로 고침 후에도 유지됩니다.

## 환경 변수

프로젝트 루트의 로컬 환경 설정에 `DATA_GO_KR_SERVICE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 지정합니다. 공공데이터포털 키는 Next.js 서버에서만 사용하고, `NEXT_PUBLIC_`로 시작하는 두 값은 브라우저에서 사용하는 공개용 Supabase 설정입니다.
