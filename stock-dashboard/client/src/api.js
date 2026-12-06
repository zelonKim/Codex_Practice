export async function getMarketDashboard() {
  const response = await fetch('/api/market/dashboard');

  if (!response.ok) {
    throw new Error(`시장 데이터를 불러오지 못했습니다. (${response.status})`);
  }

  return response.json();
}
