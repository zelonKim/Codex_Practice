import { getMarketDashboard } from '../../../../src/server/market-service.js';

export const runtime = 'nodejs';

export async function GET() {
  const dashboard = await getMarketDashboard();
  return Response.json(dashboard);
}
