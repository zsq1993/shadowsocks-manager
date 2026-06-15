// Test utility functions extracted from plugins/webgui/server/home.js.
// The module itself requires many appRequire dependencies at load time,
// so we test the pure functions in isolation.

// formatMacAddress from home.js
const formatMacAddress = (mac) => {
  return mac.replace(/-/g, '').replace(/:/g, '').toLowerCase();
};

// Account time period calculation logic from user.js getAccount handler
const getAccountTimePeriod = (type, createTime) => {
  const time = {
    '2': 7 * 24 * 3600000,
    '3': 30 * 24 * 3600000,
    '4': 24 * 3600000,
    '5': 3600000,
  };
  const interval = time[type];
  if (!interval) return null;

  const expire = createTime + 1 * interval; // limit=1 for simplicity
  let from = createTime;
  let to = createTime + interval;
  const now = Date.now();
  while (to <= now) {
    from = to;
    to = from + interval;
  }
  return { expire, from, to };
};

// serverAliasFilter logic from user.js getServers handler
const serverAliasFilter = (servers) => {
  return servers.map((server) => {
    if (server.host.indexOf(':') >= 0) {
      const hosts = server.host.split(':');
      const number = Math.ceil(Math.random() * (hosts.length - 1));
      server.host = hosts[number];
    }
    return server;
  });
};

describe('plugins/webgui/server/home - formatMacAddress()', () => {
  it('should remove colons from a MAC address', () => {
    expect(formatMacAddress('AA:BB:CC:DD:EE:FF')).toBe('aabbccddeeff');
  });

  it('should remove dashes from a MAC address', () => {
    expect(formatMacAddress('AA-BB-CC-DD-EE-FF')).toBe('aabbccddeeff');
  });

  it('should convert to lowercase', () => {
    expect(formatMacAddress('AABBCCDDEEFF')).toBe('aabbccddeeff');
  });

  it('should handle already-formatted addresses', () => {
    expect(formatMacAddress('aabbccddeeff')).toBe('aabbccddeeff');
  });

  it('should handle mixed separators', () => {
    expect(formatMacAddress('AA:BB-CC:DD-EE:FF')).toBe('aabbccddeeff');
  });

  it('should return empty string for empty input', () => {
    expect(formatMacAddress('')).toBe('');
  });
});

describe('plugins/webgui/server - account time period calculation', () => {
  it('should calculate weekly period for type 2', () => {
    const weekMs = 7 * 24 * 3600000;
    const createTime = Date.now() - weekMs * 2 - 1000;
    const result = getAccountTimePeriod('2', createTime);
    expect(result).not.toBeNull();
    expect(result.to).toBeGreaterThan(Date.now());
    expect(result.from).toBeLessThanOrEqual(Date.now());
    expect(result.to - result.from).toBe(weekMs);
  });

  it('should calculate monthly period for type 3', () => {
    const monthMs = 30 * 24 * 3600000;
    const createTime = Date.now() - 1000;
    const result = getAccountTimePeriod('3', createTime);
    expect(result.to - result.from).toBe(monthMs);
  });

  it('should calculate daily period for type 4', () => {
    const dayMs = 24 * 3600000;
    const createTime = Date.now() - dayMs * 3 - 500;
    const result = getAccountTimePeriod('4', createTime);
    expect(result.to - result.from).toBe(dayMs);
    expect(result.to).toBeGreaterThan(Date.now());
  });

  it('should calculate hourly period for type 5', () => {
    const hourMs = 3600000;
    const createTime = Date.now() - hourMs * 5 - 100;
    const result = getAccountTimePeriod('5', createTime);
    expect(result.to - result.from).toBe(hourMs);
  });

  it('should return null for unknown type', () => {
    expect(getAccountTimePeriod('99', Date.now())).toBeNull();
  });
});

describe('plugins/webgui/server/user - serverAliasFilter()', () => {
  it('should return servers unchanged when host has no colon', () => {
    const servers = [{ host: '10.0.0.1', name: 'A' }];
    const result = serverAliasFilter(servers);
    expect(result[0].host).toBe('10.0.0.1');
  });

  it('should pick one of the colon-separated hosts', () => {
    const servers = [{ host: '10.0.0.1:10.0.0.2:10.0.0.3', name: 'B' }];
    const result = serverAliasFilter(servers);
    expect(['10.0.0.1', '10.0.0.2', '10.0.0.3']).toContain(result[0].host);
  });

  it('should handle multiple servers', () => {
    const servers = [
      { host: '1.1.1.1', name: 'S1' },
      { host: '2.2.2.2:3.3.3.3', name: 'S2' },
    ];
    const result = serverAliasFilter(servers);
    expect(result).toHaveLength(2);
    expect(result[0].host).toBe('1.1.1.1');
    expect(['2.2.2.2', '3.3.3.3']).toContain(result[1].host);
  });
});
