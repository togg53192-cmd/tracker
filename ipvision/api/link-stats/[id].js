const { supabase } = require('../../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing link ID' });

  try {
    // Get the link
    const { data: link, error: linkError } = await supabase
      .from('tracked_links')
      .select('*')
      .eq('id', id)
      .single();

    if (linkError || !link) {
      return res.status(404).json({ error: 'Link not found' });
    }

    // Get click logs
    const { data: clicks, error: clicksError } = await supabase
      .from('click_logs')
      .select('*')
      .eq('link_id', id)
      .order('created_at', { ascending: false })
      .limit(500);

    if (clicksError) {
      return res.status(500).json({ error: 'Failed to fetch click data' });
    }

    const logs = clicks || [];

    // Compute summary stats
    const totalClicks = logs.length;
    const botClicks = logs.filter(c => c.is_bot).length;
    const vpnClicks = logs.filter(c => c.is_vpn).length;
    const humanClicks = totalClicks - botClicks;
    const uniqueIPs = new Set(logs.map(c => c.visitor_ip)).size;

    // Country breakdown
    const countries = {};
    logs.forEach(c => {
      if (c.country) countries[c.country] = (countries[c.country] || 0) + 1;
    });
    const topCountries = Object.entries(countries)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([country, count]) => ({ country, count }));

    // City breakdown
    const cities = {};
    logs.forEach(c => {
      if (c.city) cities[c.city] = (cities[c.city] || 0) + 1;
    });
    const topCities = Object.entries(cities)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([city, count]) => ({ city, count }));

    // Clicks over time (last 7 days, hourly)
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const recentClicks = logs.filter(c => new Date(c.created_at) > weekAgo);

    // Build tracking URL
    const host = req.headers['host'] || 'localhost:3000';
    const protocol = req.headers['x-forwarded-proto'] || 'https';

    return res.status(200).json({
      link: {
        ...link,
        tracking_url: `${protocol}://${host}/t/${link.code}`,
      },
      summary: {
        total_clicks: totalClicks,
        human_clicks: humanClicks,
        bot_clicks: botClicks,
        vpn_clicks: vpnClicks,
        unique_visitors: uniqueIPs,
        bot_percentage: totalClicks > 0 ? Math.round((botClicks / totalClicks) * 100) : 0,
        vpn_percentage: totalClicks > 0 ? Math.round((vpnClicks / totalClicks) * 100) : 0,
      },
      top_countries: topCountries,
      top_cities: topCities,
      recent_clicks: logs.slice(0, 50).map(c => ({
        id: c.id,
        ip: c.visitor_ip,
        country: c.country,
        city: c.city,
        isp: c.isp,
        is_bot: c.is_bot,
        bot_score: c.bot_score,
        bot_reasons: c.bot_reasons,
        is_vpn: c.is_vpn,
        vpn_provider: c.vpn_provider,
        user_agent: c.user_agent,
        referer: c.referer,
        created_at: c.created_at,
      })),
    });

  } catch (err) {
    console.error('Link stats error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
