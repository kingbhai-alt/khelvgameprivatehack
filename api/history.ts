const ALLOWED_ENDPOINTS: Record<string, (ts: number) => string> = {
  '30S': (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_30S/GetHistoryIssuePage.json?ts=${ts}`,
  WinGo_30S: (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_30S/GetHistoryIssuePage.json?ts=${ts}`,
  '1M': (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json?ts=${ts}`,
  WinGo_1M: (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json?ts=${ts}`,
  '3M': (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_3M/GetHistoryIssuePage.json?ts=${ts}`,
  WinGo_3M: (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_3M/GetHistoryIssuePage.json?ts=${ts}`,
  '5M': (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_5M/GetHistoryIssuePage.json?ts=${ts}`,
  WinGo_5M: (ts) => `https://draw.ar-lottery01.com/WinGo/WinGo_5M/GetHistoryIssuePage.json?ts=${ts}`,
  TRX_1M: (ts) => `https://draw.ar-lottery01.com/TrxWinGo/TrxWinGo_1M/GetHistoryIssuePage.json?ts=${ts}`,
  TrxWinGo_1M: (ts) => `https://draw.ar-lottery01.com/TrxWinGo/TrxWinGo_1M/GetHistoryIssuePage.json?ts=${ts}`,
  K3_1M: (ts) => `https://draw.ar-lottery01.com/K3/K3_1M/GetHistoryIssuePage.json?ts=${ts}`,
};

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }
  const qType = String(req?.query?.type || '30S').trim();
  const buildUrl = ALLOWED_ENDPOINTS[qType] || ALLOWED_ENDPOINTS['30S'];
  const upstreamUrl = buildUrl(Date.now());

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!upstream.ok) {
      return res.status(502).json({ status: 'error', message: `Upstream HTTP ${upstream.status}` });
    }
    const json = await upstream.json();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(json);
  } catch (err: any) {
    return res.status(502).json({
      status: 'error',
      message: err?.message || 'Failed to fetch live draw history',
    });
  }
}
