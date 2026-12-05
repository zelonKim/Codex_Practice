# 아파트 매매 실거래가 API 안내

## 자료 개요

공공데이터포털의 **국토교통부_아파트 매매 실거래가 자료**는 「부동산 거래신고 등에 관한 법률」에 따라 신고된 아파트 매매 내역을 지역과 계약월 기준으로 조회하는 REST 오픈 API입니다. 무료이며 기본 제공 형식은 XML입니다. 공개 데이터에는 층 정보가 제공되고, 소유권 이전등기가 완료된 일부 거래에 동 정보가 추가될 수 있습니다.

- 제공기관: 국토교통부
- 자료 식별자: 15126469
- 상세 안내 및 활용 신청: [공공데이터포털 자료 페이지](https://www.data.go.kr/data/15126469/openapi.do)
- 기본 호출 주소: `https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade`

## 요청 조건

원천 API의 필수 조건은 다음과 같습니다.

| 파라미터 | 설명 | 예시 |
|---|---|---|
| `LAWD_CD` | 법정동 코드 10자리 중 앞 5자리인 지역 코드 | 강남구 `11680` |
| `DEAL_YMD` | 계약년월 6자리(`YYYYMM`) | `202611` |
| `serviceKey` | 공공데이터포털에서 발급한 인증키(URL 인코딩) | 서버 환경변수로 전달 |

이 앱은 기본 XML 응답을 사용하고 페이지 조회에 `pageNo`, `numOfRows`를 추가합니다. 앱 내부 요청은 인증키를 받지 않습니다.

## 앱에서 조회하는 방법

화면은 브라우저에서 아래 내부 Route Handler로 조회 조건을 전달합니다.

```text
GET /api/transactions?regionCode=11680&contractMonth=202611&page=1&rows=20
```

- `regionCode`: 현재 강남구 `11680`만 허용
- `contractMonth`: 유효한 `YYYYMM`
- `page`: 1 이상의 정수
- `rows`: 1~100 정수(기본 20)

실 API 모드를 사용할 때만 서버가 원천 API를 호출합니다. `.env` 또는 배포 서버 환경에 `DATA_SOURCE=molit`과 `PUBLIC_DATA_SERVICE_KEY`를 설정합니다. 기존 `MOLIT_SERVICE_KEY`도 호환됩니다. 기본값은 `DATA_SOURCE=mock`입니다. API 키를 `NEXT_PUBLIC_` 변수로 만들거나 브라우저에 전달하지 마세요.

## 응답과 표시 데이터

앱은 원천 XML 또는 JSON을 `src/types.ts`의 `TransactionResponse`와 `AptTransaction` 형식으로 정규화합니다. 거래 항목에는 단지명, 법정동, 거래 금액, 전용면적, 층, 계약일, 건축년도가 포함됩니다. 화면은 금액을 억 원 및 남은 만 원으로 표시합니다.

원천 `dealAmount`는 만 원 단위입니다. 앱의 변환 코드는 이를 숫자로 파싱한 뒤 `dealAmountEok` 억 원 값으로 변환합니다. 예를 들어 원천 값 `348000`은 `348000만 원`, 즉 `34억 8,000만원`입니다. 누락되거나 숫자로 바꿀 수 없는 금액은 임의로 0으로 보정하지 않고 응답 파싱 오류로 처리합니다.

앱 내부 상태는 정상 거래 `success`, 유효한 결과 없음 `empty`, 서버 키 미설정 `api_key_missing`, 원천 인증 거부 `api_auth_error`, 그 밖의 원천 API/파싱 실패 `api_error`로 구분됩니다. 잘못된 조회 조건은 HTTP 400으로 반환됩니다.

## 관련 구현 파일

- `app/api/transactions/route.ts`: 조건 검증, 목업/실 API 분기, 서버 인증키 사용, 응답 상태 구성
- `server/molit-response.ts`: 원천 XML/JSON 해석과 거래 데이터 변환
- `server/mock-data.mjs`: 기본 목업 응답
- `src/types.ts`: 앱 내부 요청·응답 타입
- `app/page.tsx`: 조회 요청과 결과·상태 표시
- `.env.example`: 서버 환경변수 예시

## 유의사항

공공데이터포털의 원문 명세와 활용 신청 상태를 확인한 뒤 사용하세요. 거래 정보는 신고, 정정, 해제에 따라 달라질 수 있습니다. 목업 데이터가 기본이며, 실 API 사용은 서버 환경에서 `DATA_SOURCE=molit`으로 전환해야 합니다.
