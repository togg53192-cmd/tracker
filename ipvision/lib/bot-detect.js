// Known bot user-agent patterns
const BOT_PATTERNS = [
  /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i, /baiduspider/i,
  /yandexbot/i, /sogou/i, /exabot/i, /facebot/i, /facebookexternalhit/i,
  /ia_archiver/i, /alexa/i, /msnbot/i, /archive\.org_bot/i,
  /semrushbot/i, /ahrefsbot/i, /mj12bot/i, /dotbot/i, /rogerbot/i,
  /screaming frog/i, /majestic/i, /linkdex/i, /blexbot/i,
  /twitterbot/i, /linkedinbot/i, /slackbot/i, /telegrambot/i,
  /discordbot/i, /whatsapp/i, /pinterestbot/i, /applebot/i,
  /petalbot/i, /bytespider/i, /gptbot/i, /claudebot/i, /anthropic/i,
  /chatgpt/i, /perplexity/i,
];

// Headless browser / automation patterns
const HEADLESS_PATTERNS = [
  /headlesschrome/i, /phantomjs/i, /selenium/i, /webdriver/i,
  /puppeteer/i, /playwright/i, /nightmare/i, /cypress/i,
  /chrome-lighthouse/i, /pagespeed/i,
];

// Suspicious short or generic user agents
const SUSPICIOUS_PATTERNS = [
  /^mozilla\/5\.0$/i, /^mozilla\/4\.0$/i, /^$/,
  /python-requests/i, /python-urllib/i, /java\//i, /libwww/i,
  /wget/i, /curl/i, /httpie/i, /axios/i, /node-fetch/i, /got\//i,
  /scrapy/i, /mechanize/i, /aiohttp/i, /okhttp/i, /go-http/i,
  /ruby/i, /perl/i, /php\//i, /apache-httpclient/i,
];

/**
 * Analyze a request for bot signals
 * @param {object} headers - request headers
 * @returns {{ isBot: boolean, score: number, reasons: string[] }}
 */
function detectBot(headers) {
  const ua = headers['user-agent'] || '';
  const reasons = [];
  let score = 0;

  // 1. Known bot UA
  for (const pattern of BOT_PATTERNS) {
    if (pattern.test(ua)) {
      score += 0.9;
      reasons.push(`Known bot pattern: ${pattern.source}`);
      break;
    }
  }

  // 2. Headless browser
  for (const pattern of HEADLESS_PATTERNS) {
    if (pattern.test(ua)) {
      score += 0.8;
      reasons.push(`Headless browser: ${pattern.source}`);
      break;
    }
  }

  // 3. Suspicious/scripting UA
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(ua)) {
      score += 0.7;
      reasons.push(`Suspicious UA: ${pattern.source}`);
      break;
    }
  }

  // 4. Empty or very short UA
  if (!ua || ua.length < 20) {
    score += 0.6;
    reasons.push('Empty or very short user-agent');
  }

  // 5. Missing Accept-Language (real browsers always send this)
  if (!headers['accept-language']) {
    score += 0.2;
    reasons.push('Missing Accept-Language header');
  }

  // 6. Missing Accept header
  if (!headers['accept']) {
    score += 0.15;
    reasons.push('Missing Accept header');
  }

  // 7. Missing Sec-Fetch headers (modern browsers send these)
  if (!headers['sec-fetch-mode'] && !headers['sec-fetch-site']) {
    score += 0.1;
    reasons.push('Missing Sec-Fetch headers');
  }

  // 8. Has webdriver flag in UA
  if (/webdriver/i.test(ua) || ua.includes('HeadlessChrome')) {
    score += 0.3;
    reasons.push('WebDriver detected');
  }

  // Cap score at 1
  score = Math.min(score, 1.0);

  return {
    isBot: score >= 0.5,
    score: Math.round(score * 100) / 100,
    reasons
  };
}

module.exports = { detectBot };
