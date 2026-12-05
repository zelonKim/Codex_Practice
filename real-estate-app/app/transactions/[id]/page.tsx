import Link from "next/link";
import { ArrowLeft, Building2, CalendarDays, MapPin } from "lucide-react";

const FIELD_LABELS: Record<string, string> = {
  sggCd: "법정동 시군구 코드",
  umdNm: "법정동명",
  aptNm: "아파트명",
  jibun: "지번",
  excluUseAr: "전용면적(㎡)",
  dealYear: "계약년",
  dealMonth: "계약월",
  dealDay: "계약일",
  dealAmount: "거래금액(만원)",
  floor: "층",
  buildYear: "건축년도",
  cdealType: "해제여부",
  cdealDay: "해제사유발생일",
  dealingGbn: "거래유형",
  estateAgentSggNm: "중개사소재지",
  rgstDate: "등기일자",
  aptDong: "아파트 동명",
  slerGbn: "매도자 구분",
  buyerGbn: "매수자 구분",
  landLeaseholdGbn: "토지임대부 아파트 여부",
};

type DetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getText(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function formatAmount(value: number) {
  const eok = Math.floor(value);
  const remainder = Math.round((value - eok) * 10_000);
  if (remainder === 0) return `${eok.toLocaleString("ko-KR")}억원`;
  return `${eok ? `${eok.toLocaleString("ko-KR")}억 ` : ""}${remainder.toLocaleString("ko-KR")}만원`;
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
}

export default async function TransactionDetailPage({
  params,
  searchParams,
}: DetailPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const regionCode = getText(query.regionCode);
  const complexName = getText(query.complexName);
  const legalDong = getText(query.legalDong);
  const contractDate = getText(query.contractDate);
  const numericValues = [
    getText(query.dealAmountEok),
    getText(query.exclusiveAreaSqm),
    getText(query.floor),
    getText(query.buildYear),
  ];
  const [dealAmountEok, exclusiveAreaSqm, floor, buildYear] = numericValues.map(Number);
  let rawFields: Record<string, string> = {};
  try {
    const parsedFields: unknown = JSON.parse(getText(query.fields));
    if (parsedFields && typeof parsedFields === "object" && !Array.isArray(parsedFields)) {
      rawFields = Object.fromEntries(
        Object.entries(parsedFields).map(([key, value]) => [key, String(value ?? "")]),
      );
    }
  } catch {
    rawFields = {};
  }
  const valid =
    Boolean(id && complexName && /^\d{4}-\d{2}-\d{2}$/.test(contractDate)) &&
    numericValues.every((value) => value.trim() !== "") &&
    [dealAmountEok, exclusiveAreaSqm, floor, buildYear].every(Number.isFinite) &&
    Object.keys(rawFields).length > 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="집값노트 홈">
          <span className="brand-mark"><Building2 size={18} strokeWidth={2.5} /></span>
          <span>집값노트</span>
        </Link>
        <nav className="main-nav" aria-label="주요 메뉴">
          <Link className="active" href="/">실거래 조회</Link>
        </nav>
      </header>

      <main className="page-wrap detail-wrap">
        <Link className="detail-back" href="/">
          <ArrowLeft size={16} /> 거래 목록으로
        </Link>
        {valid ? (
          <>
            <section className="detail-hero">
              <span className="detail-icon"><Building2 size={22} /></span>
              <div>
                <div className="eyebrow"><span /> 아파트 매매 실거래</div>
                <h1>{complexName}</h1>
                <p><MapPin size={14} /> 지역 코드 {regionCode} · {legalDong}</p>
              </div>
            </section>

            <section className="detail-card" aria-label="거래 상세 정보">
              <div className="detail-price">
                <small>거래 금액</small>
                <strong>{formatAmount(dealAmountEok)}</strong>
                <span><CalendarDays size={14} /> {formatDate(contractDate)}</span>
              </div>
              <div className="raw-fields-heading">
                <h2>거래 상세 필드</h2>
                <span>{Object.keys(rawFields).length}개 항목</span>
              </div>
              <dl className="raw-field-list">
                {Object.entries(rawFields).map(([key, value]) => (
                  <div key={key}>
                    <dt>
                      <span>{FIELD_LABELS[key] ?? "기타 응답 항목"}</span>
                    </dt>
                    <dd>{value || "(빈 값)"}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        ) : (
          <section className="detail-card detail-invalid">
            <b>거래 상세 정보를 찾을 수 없습니다</b>
            <p>목록으로 돌아가 거래 항목을 다시 선택해 주세요.</p>
          </section>
        )}
      </main>
    </div>
  );
}
