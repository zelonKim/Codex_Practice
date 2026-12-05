# 아파트 실거래가 조회 API

앱이 사용하는 서버 API와 국토교통부 원천 응답의 필드 매핑입니다.

## 앱 엔드포인트

`GET /api/transactions`

| 파라미터 | 필수 | 설명 |
| --- | --- | --- |
| `regionCode` | 예 | 시군구 법정동 코드 5자리. 기본 화면은 `11680`(서울 강남구) |
| `contractMonth` | 예 | 계약년월 `YYYYMM` 형식, 2000년 이후 |
| `page` | 아니요 | 1부터 시작하는 페이지 번호 (기본값 `1`) |
| `rows` | 아니요 | Route Handler가 원천 `numOfRows`로 전달하는 페이지당 항목 수 1~100 (기본값 `10`) |

예시: `GET /api/transactions?regionCode=11680&contractMonth=202611&page=1&rows=10`

정상 응답은 `status: "success"` 또는 `"empty"`, `source: "molit"`, 조회 조건, 전체 건수, 항목 배열을 반환합니다. 각 항목은 화면용 정규화 필드와 원천 거래 항목의 필드 모음인 `rawFields`를 포함합니다. `dealAmountEok`은 현재 앱 구현에서 표시를 위해 만든 억 단위 값입니다. 목록 화면은 한 페이지에 10건을 고정 요청하며, 하단의 이전·다음 버튼으로만 페이지를 이동합니다.

## 원천 페이지네이션

앱은 원천 API에 `pageNo`(1부터 시작)와 `numOfRows`(페이지당 항목 수)를 전달합니다. `numOfRows`는 목록에서 `10`입니다. 원천 응답의 `totalCount`는 현재 페이지의 `items` 개수가 아니라 조건에 맞는 전체 거래 건수이며, 목록은 `ceil(totalCount / numOfRows)`로 마지막 페이지를 계산해 다음 버튼을 비활성화합니다. Route Handler는 앱 응답에서 이를 각각 `page`, `rows`, `totalCount`로 전달합니다.

## 오류 응답

| HTTP | 상태/형태 | 의미 |
| --- | --- | --- |
| `400` | `{ "message": "..." }` | 지역 코드, 계약년월, 페이지 또는 행 수 오류 |
| `500` | `status: "api_error"` | 서버 인증키의 URL 인코딩 형식 오류 |
| `502` | `status: "api_auth_error"` | 공공 API 인증·이용 권한 거부 |
| `502` | `status: "api_error"` | 외부 API 호출 또는 응답 변환 실패 |
| `503` | `status: "api_key_missing"` | 서버 키 미설정 |

오류 응답에는 사용자용 메시지가 포함되며 키 값이나 원천 응답 전문은 노출하지 않습니다.

## MOLIT 거래 필드 한글 라벨

상세 화면은 각 `items.item` 필드를 한글 라벨과 원본 키로 함께 표시합니다. 아래 매핑은 [공공데이터포털 Swagger의 `getRTMSDataSvcAptTrade` Model 설명](https://www.data.go.kr/data/15126469/openapi.do#/API%20%EB%AA%A9%EB%A1%9D/getRTMSDataSvcAptTrade)을 기준으로 했습니다. 설명을 읽기 쉬운 한글로 줄이되, 단위·주체·날짜 의미는 유지했습니다. 목록은 Swagger Model 설명에 있는 거래 항목 필드 전체입니다.

| 한글 라벨 | 원본 키 | 근거 (Model 설명) |
| --- | --- | --- |
| 법정동 시군구 코드 | `sggCd` | 법정동 시군구 코드 |
| 법정동명 | `umdNm` | 법정동 읍·면·동 이름 |
| 아파트명 | `aptNm` | 아파트명 |
| 지번 | `jibun` | 지번 |
| 전용면적(㎡) | `excluUseAr` | 전용 사용 면적 |
| 계약년 | `dealYear` | 계약 연도 |
| 계약월 | `dealMonth` | 계약 월 |
| 계약일 | `dealDay` | 계약 일 |
| 거래금액(만원) | `dealAmount` | 거래 금액, 만원 단위 |
| 층 | `floor` | 층 정보 |
| 건축년도 | `buildYear` | 건축 연도 |
| 해제여부 | `cdealType` | 해제 거래 구분 |
| 해제사유발생일 | `cdealDay` | 해제 사유 발생일 |
| 거래유형 | `dealingGbn` | 중개·직거래 구분 |
| 중개사소재지 | `estateAgentSggNm` | 중개사 소재 시군구 |
| 등기일자 | `rgstDate` | 소유권 이전 등기일 |
| 아파트 동명 | `aptDong` | 아파트 동 정보 |
| 매도자 구분 | `slerGbn` | 거래 주체 중 매도자 구분 |
| 매수자 구분 | `buyerGbn` | 거래 주체 중 매수자 구분 |
| 토지임대부 아파트 여부 | `landLeaseholdGbn` | 토지임대부 아파트 여부 |

상세 화면은 위 매핑에 없는 키가 응답에 추가되어도 그 키를 원본명 그대로 표시합니다. 빈 원천 값도 `(빈 값)`으로 남깁니다.

## 원천 응답 확인 기록

2026-12-05에 아래 원천 API 응답을 확인했습니다. 인증키는 기록하지 않습니다.

- 엔드포인트: `GET https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade`
- 요청 변수: `LAWD_CD=11110`, `DEAL_YMD=202607`
- 결과: HTTP `200`, 결과 코드 `000`, 총 `43`건
- 첫 거래 항목:

```xml
<item><aptDong> </aptDong><aptNm>에비뉴청계Ⅱ</aptNm><buildYear>2025</buildYear><buyerGbn>개인</buyerGbn><cdealDay>26.08.26</cdealDay><cdealType>O</cdealType><dealAmount>25,000</dealAmount><dealDay>24</dealDay><dealMonth>7</dealMonth><dealYear>2026</dealYear><dealingGbn>중개거래</dealingGbn><estateAgentSggNm>서울 종로구</estateAgentSggNm><excluUseAr>16.95</excluUseAr><floor>8</floor><jibun>1420</jibun><landLeaseholdGbn>N</landLeaseholdGbn><rgstDate> </rgstDate><sggCd>11110</sggCd><slerGbn>개인</slerGbn><umdNm>숭인동</umdNm></item>
```

공공데이터포털 명세는 응답 데이터 형식을 XML로 안내하며, 지역 코드는 법정동 코드 앞 5자리, 계약월은 6자리로 정의합니다.
