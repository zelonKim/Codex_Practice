# 집값노트

지역 코드와 계약월로 아파트 매매 실거래를 조회하는 Next.js App Router 웹 앱입니다.

## 실행

```sh
npm install
npm run dev
```

거래 조회에는 국토교통부 실거래가 API 키가 필요합니다. API 호출이 실패하면 화면에 오류 메시지를 표시합니다.

## 실제 국토교통부 API 사용

1. [공공데이터포털의 국토교통부 아파트 매매 실거래가 자료](https://www.data.go.kr/data/15126469/openapi.do) 활용 신청을 완료합니다.
2. `.env.example`을 복사해 `.env`를 만들고 다음 값을 설정합니다.

```dotenv
PUBLIC_DATA_SERVICE_KEY=발급받은_일반_인증키
```

`.env.example`을 `.env`로 복사하고 발급받은 일반 인증키를 설정하세요. 서버가 국토교통부 아파트 매매 실거래가 API를 호출합니다. 일반 인증키의 디코딩 형식을 권장하며 URL 인코딩 형식도 처리합니다. 키는 Next.js 서버에서만 읽으며 브라우저 번들·요청·응답에 포함하지 않습니다. 기존 `MOLIT_SERVICE_KEY` 환경변수도 호환됩니다. 화면은 Next.js Route Handler인 `GET /api/transactions?regionCode=11680&contractMonth=202611&page=1&rows=20`을 사용합니다.

지역 코드는 시군구 법정동 코드 5자리이며 기본값은 서울 강남구 `11680`입니다. 계약년월은 `YYYYMM`, 페이지는 1부터 시작하며 페이지당 행 수는 1~100 범위로 제한합니다.

## 빌드 및 실행

```sh
npm run build
npm start
```

`PORT` 환경변수로 서비스 포트를 지정할 수 있습니다.
