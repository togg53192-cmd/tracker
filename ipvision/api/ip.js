const { detectVPN } = require('../lib/vpn-detect');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const visitorIP = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
    || req.headers['x-real-ip']
    || req.socket?.remoteAddress
    || 'unknown';

  // Optional: lookup a specific IP
  const targetIP = req.query.ip || visitorIP;

  try {
    const geoRes = await fetch(`https://ipapi.co/${targetIP}/json/`, {
      signal: AbortSignal.timeout(5000)
    });

    if (!geoRes.ok) {
      return res.status(200).json({ ip: targetIP, error: 'GeoIP lookup failed' });
    }

    const geo = await geoRes.json();

    if (geo.error) {
      return res.status(200).json({ ip: targetIP, error: geo.reason || 'Lookup failed' });
    }

    const vpnResult = detectVPN(geo.org || '', geo.asn || '');

    return res.status(200).json({
      ip: geo.ip,
      version: geo.version || (geo.ip?.includes(':') ? 'IPv6' : 'IPv4'),
      city: geo.city,
      region: geo.region,
      country: geo.country_name,
      country_code: geo.country_code,
      postal: geo.postal,
      latitude: geo.latitude,
      longitude: geo.longitude,
      timezone: geo.timezone,
      utc_offset: geo.utc_offset,
      isp: geo.org,
      asn: geo.asn,
      currency: geo.currency,
      currency_name: geo.currency_name,
      languages: geo.languages,
      vpn: vpnResult,
    });

  } catch (err) {
    console.error('IP lookup error:', err);
    return res.status(200).json({ ip: targetIP, error: 'Lookup timed out' });
  }
};
