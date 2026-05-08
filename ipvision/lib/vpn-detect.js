// Known VPN provider keywords in ISP/Org names
const VPN_KEYWORDS = [
  'mullvad', 'nordvpn', 'nord vpn', 'expressvpn', 'express vpn',
  'protonvpn', 'proton vpn', 'proton ag', 'surfshark', 'cyberghost',
  'private internet access', 'pia ', 'ipvanish', 'purevpn', 'pure vpn',
  'torguard', 'astrill', 'windscribe', 'hide.me', 'hidemy',
  'hotspot shield', 'tunnelbear', 'strongvpn', 'vyprvpn',
  'ivacy', 'zenmate', 'opera vpn', 'kaspersky', 'bitdefender vpn',
  'mozilla vpn', 'wireguard', 'ovpn', 'azirevpn', 'airvpn',
  'vpn', 'proxy', 'anonymizer', 'tor exit',
];

// Known datacenter/hosting provider keywords
const DATACENTER_KEYWORDS = [
  'digitalocean', 'amazon', 'aws', 'ec2', 'google cloud', 'gcp',
  'microsoft azure', 'azure', 'linode', 'akamai connected',
  'vultr', 'hetzner', 'ovh', 'oracle cloud', 'oracle corporation',
  'rackspace', 'choopa', 'contabo', 'scaleway', 'upcloud',
  'kamatera', 'hostinger', 'ionos', 'leaseweb', 'hostwinds',
  'cloudflare', 'fastly', 'incapsula', 'sucuri', 'stackpath',
  'quadranet', 'psychz', 'cogent', 'zscaler', 'forcepoint',
  'data center', 'datacenter', 'hosting', 'server', 'cloud',
  'colocation', 'colo ', 'vps ',
];

/**
 * Detect if an IP is likely using a VPN, proxy, or datacenter
 * @param {string} org - ISP/Organization name
 * @param {string} asn - ASN string
 * @returns {{ isVPN: boolean, confidence: string, provider: string|null, type: string }}
 */
function detectVPN(org, asn) {
  if (!org) return { isVPN: false, confidence: 'low', provider: null, type: 'unknown' };

  const lower = org.toLowerCase();

  // Check VPN providers
  for (const keyword of VPN_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        isVPN: true,
        confidence: 'high',
        provider: keyword.trim(),
        type: 'vpn'
      };
    }
  }

  // Check datacenter providers
  for (const keyword of DATACENTER_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        isVPN: true,
        confidence: 'medium',
        provider: keyword.trim(),
        type: 'datacenter'
      };
    }
  }

  return { isVPN: false, confidence: 'low', provider: null, type: 'residential' };
}

module.exports = { detectVPN };
