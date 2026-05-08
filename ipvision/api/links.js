const { supabase } = require('../lib/supabase');

function generateCode(url) {
  // Create a human-friendly code based on the domain
  try {
    let domain = url.replace(/^https?:\/\//, '').split('/')[0].split('?')[0];
    domain = domain.replace('www.', '');
    const prefix = domain.split('.')[0].slice(0, 6).toLowerCase();
    const rand = Math.random().toString(36).substring(2, 7);
    return `${prefix}-${rand}`;
  } catch {
    return Math.random().toString(36).substring(2, 10);
  }
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();

  // POST - Create a new tracked link
  if (req.method === 'POST') {
    try {
      const { url, label } = req.body || {};

      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      // Validate URL format
      let normalizedUrl = url.trim();
      if (!/^https?:\/\//i.test(normalizedUrl)) {
        normalizedUrl = 'https://' + normalizedUrl;
      }
      try { new URL(normalizedUrl); } catch {
        return res.status(400).json({ error: 'Invalid URL format' });
      }

      const code = generateCode(normalizedUrl);
      const creatorIP = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
        || req.headers['x-real-ip'] || '';

      const { data, error } = await supabase
        .from('tracked_links')
        .insert({
          code,
          original_url: normalizedUrl,
          label: label || null,
          creator_ip: creatorIP,
        })
        .select()
        .single();

      if (error) {
        console.error('Insert error:', error);
        return res.status(500).json({ error: 'Failed to create link' });
      }

      // Build the tracking URL
      const host = req.headers['host'] || 'localhost:3000';
      const protocol = req.headers['x-forwarded-proto'] || 'https';
      const trackingUrl = `${protocol}://${host}/t/${code}`;

      return res.status(201).json({
        ...data,
        tracking_url: trackingUrl,
      });

    } catch (err) {
      console.error('Create link error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // GET - List all tracked links
  if (req.method === 'GET') {
    try {
      const { data, error } = await supabase
        .from('tracked_links')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch links' });
      }

      // Add tracking URLs
      const host = req.headers['host'] || 'localhost:3000';
      const protocol = req.headers['x-forwarded-proto'] || 'https';
      const enriched = (data || []).map(link => ({
        ...link,
        tracking_url: `${protocol}://${host}/t/${link.code}`,
      }));

      return res.status(200).json(enriched);
    } catch (err) {
      console.error('List links error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
