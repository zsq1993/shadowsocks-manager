const clashConfig = require('../plugins/webgui/server/clash');

describe('plugins/webgui/server/clash config', () => {
  it('should export an object with Proxy, Proxy Group, and Rule keys', () => {
    expect(clashConfig).toHaveProperty('Proxy');
    expect(clashConfig).toHaveProperty('Proxy Group');
    expect(clashConfig).toHaveProperty('Rule');
  });

  it('should have Proxy as an empty array', () => {
    expect(Array.isArray(clashConfig.Proxy)).toBe(true);
    expect(clashConfig.Proxy).toHaveLength(0);
  });

  it('should have Proxy Group as an empty array', () => {
    expect(Array.isArray(clashConfig['Proxy Group'])).toBe(true);
    expect(clashConfig['Proxy Group']).toHaveLength(0);
  });

  it('should have Rule as a non-empty array of strings', () => {
    expect(Array.isArray(clashConfig.Rule)).toBe(true);
    expect(clashConfig.Rule.length).toBeGreaterThan(0);
    clashConfig.Rule.forEach((rule) => {
      expect(typeof rule).toBe('string');
    });
  });

  it('should have rules starting with DOMAIN, DOMAIN-SUFFIX, DOMAIN-KEYWORD, IP-CIDR, GEOIP, or FINAL', () => {
    const validPrefixes = ['DOMAIN,', 'DOMAIN-SUFFIX,', 'DOMAIN-KEYWORD,', 'IP-CIDR,', 'GEOIP,', 'FINAL', 'MATCH,'];
    clashConfig.Rule.forEach((rule) => {
      const matches = validPrefixes.some((prefix) => rule.startsWith(prefix));
      expect(matches).toBe(true);
    });
  });

  it('should have rules targeting either DIRECT or Proxy', () => {
    clashConfig.Rule.forEach((rule) => {
      if (!rule.startsWith('FINAL') && !rule.startsWith('MATCH')) {
        expect(rule.endsWith('DIRECT') || rule.endsWith('Proxy') || rule.endsWith('REJECT')).toBe(true);
      }
    });
  });

  it('should contain common DIRECT rules for Chinese services', () => {
    const directDomains = clashConfig.Rule.filter((r) => r.endsWith('DIRECT'));
    const hasBaidu = directDomains.some((r) => r.includes('baidu'));
    const hasQQ = directDomains.some((r) => r.includes('qq.com'));
    expect(hasBaidu).toBe(true);
    expect(hasQQ).toBe(true);
  });

  it('should contain Proxy rules for common blocked services', () => {
    const proxyRules = clashConfig.Rule.filter((r) => r.endsWith('Proxy'));
    const hasGoogle = proxyRules.some((r) => r.includes('google'));
    const hasFacebook = proxyRules.some((r) => r.includes('facebook'));
    expect(hasGoogle).toBe(true);
    expect(hasFacebook).toBe(true);
  });

  it('should have FINAL or MATCH rule as last entry', () => {
    const lastRule = clashConfig.Rule[clashConfig.Rule.length - 1];
    expect(lastRule.startsWith('FINAL') || lastRule.startsWith('MATCH')).toBe(true);
  });
});
