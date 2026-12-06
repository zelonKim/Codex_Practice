# 국내 주식시장 대시보드

React + Vite 프런트엔드와 Nest.js 백엔드로 구성한 국내 주식시장 대시보드 MVP입니다. 현재 화면은 Nest API가 제공하는 고정 예시 데이터를 사용합니다.

## 실행

Node.js 20 이상을 권장합니다.

```bash
npm install
npm run dev
```

- 프런트엔드: http://localhost:5173
- API: http://localhost:3000/api/market/dashboard

## 데이터 연결

프런트엔드는 `client/src/api.js`의 `getMarketDashboard()`를 통해 데이터를 가져옵니다. 현재 구현은 Nest 서버의 단일 대시보드 API를 호출합니다. 예시 데이터는 `server/src/market-data.js`에 있으며 실제 시세 제공자로 교체할 때 화면 컴포넌트의 데이터 계약은 유지할 수 있습니다.

현재 시세 API, 로그인, 실시간 갱신 기능은 포함하지 않습니다. 화면의 수치에는 `예시 데이터` 라벨이 표시됩니다.
