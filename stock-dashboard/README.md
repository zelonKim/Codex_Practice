# 국내 주식시장 대시보드

Next.js App Router 프런트엔드와 Nest.js 백엔드로 구성한 국내 주식시장 대시보드입니다. 공공데이터포털의 일별 시장 데이터를 불러오며, 조회에 실패하면 예시 데이터를 보여줍니다.

## 실행

Node.js 20.9 이상을 권장합니다 (Next.js 요구사항 및 `--env-file` 옵션).

```bash
npm install
npm run dev
```

`npm test`는 워크스페이스에 정의된 테스트를 실행한 다음 Next.js 프로덕션 빌드를 수행합니다.

- 프런트엔드: http://localhost:5173
- API: http://localhost:3000/api/market/dashboard

## 데이터 연결

Next.js 프런트엔드는 `client/src/api.js`의 `getMarketDashboard()`를 통해 동일 출처의 `/api/market/dashboard`를 요청하고, Next.js rewrite가 이를 Nest 서버로 전달합니다. 서버는 공공데이터포털의 금융위원회 주식시세정보와 지수시세정보를 읽습니다. 조회가 실패하거나 응답 데이터가 불완전하면 `server/src/market-data.js`의 예시 데이터를 반환합니다.

시세는 실시간이 아닌 최신 제공 기준일의 일별 데이터입니다. 등락률 순위와 시장 상승·하락·보합 종목 수는 KOSPI·KOSDAQ 종목 데이터를 이용해 계산합니다. 업종 히트맵은 지수시세정보의 `KRX시리즈`만 사용하며, 화면의 12개 이름 중 API에 동일한 업종 지수가 있는 항목만 표시합니다. 조회 결과가 예시 데이터인지 실제 데이터인지는 화면 상단 라벨에서 확인할 수 있습니다.

관심 종목은 상단 검색창에서 종목명이나 코드로 찾아 추가하고 카드에서 해제할 수 있습니다. 선택한 종목 코드는 브라우저 `localStorage`에 저장되어 새로 고침 후에도 유지됩니다.

## 공공데이터포털 인증 키

프로젝트 루트의 `.env`에 `DATA_GO_KR_SERVICE_KEY` 값을 입력합니다. 이 파일은 `.gitignore`에 등록되어 커밋되지 않습니다. 서버 시작 스크립트가 `.env`를 읽습니다. API 키는 서버에서만 사용하며 브라우저로 전달하지 않습니다.
