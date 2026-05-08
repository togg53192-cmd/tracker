const { supabase } = require('../lib/supabase');
const { detectBot } = require('../lib/bot-detect');
const { detectVPN } = require('../lib/vpn-detect');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();

  const code = req.query.code;
  if (!code) return res.status(400).json({ error: 'Missing code' });

  try {
    // Look up the link
    const { data: link, error } = await supabase
      .from('tracked_links')
      .select('*')
      .eq('code', code)
      .single();

    if (error || !link) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html><head><title>Link Not Found</title>
        <style>body{font-family:-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f5f5f7;color:#1d1d1f;}
        .c{text-align:center}.c h1{font-size:72px;margin:0;opacity:.2}.c p{font-size:18px;color:#86868b}</style></head>
        <body><div class="c"><h1>404</h1><p>This tracking link doesn't exist or has expired.</p></div></body></html>
      `);
    }

    // Extract visitor info
    const visitorIP = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
      || req.headers['x-real-ip']
      || req.socket?.remoteAddress
      || 'unknown';

    const userAgent = req.headers['user-agent'] || '';
    const referer = req.headers['referer'] || req.headers['referrer'] || '';

    // Bot detection
    const botResult = detectBot(req.headers);

    // GeoIP lookup (non-blocking best effort)
    let geo = {};
    let vpnResult = { isVPN: false, provider: null, type: 'unknown' };

    try {
      const geoRes = await fetch(`https://ipapi.co/${visitorIP}/json/`, {
        signal: AbortSignal.timeout(3000)
      });
      if (geoRes.ok) {
        geo = await geoRes.json();
        if (!geo.error) {
          vpnResult = detectVPN(geo.org || '', geo.asn || '');
        }
      }
    } catch (e) {
      // GeoIP failed, continue without it
    }

    // Log the click
    await supabase.from('click_logs').insert({
      link_id: link.id,
      visitor_ip: visitorIP,
      user_agent: userAgent,
      referer: referer,
      is_bot: botResult.isBot,
      bot_score: botResult.score,
      bot_reasons: botResult.reasons,
      is_vpn: vpnResult.isVPN,
      vpn_provider: vpnResult.provider,
      country: geo.country_name || null,
      city: geo.city || null,
      region: geo.region || null,
      isp: geo.org || null,
      latitude: geo.latitude || null,
      longitude: geo.longitude || null,
    });

    // Increment click count
    await supabase
      .from('tracked_links')
      .update({ click_count: (link.click_count || 0) + 1 })
      .eq('id', link.id);

    // Redirect to original URL
    let targetUrl = link.original_url;
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    res.writeHead(302, { Location: targetUrl });
    res.end();

  } catch (err) {
    console.error('Redirect error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
