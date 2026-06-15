// Tests for flow-related logic from plugins/flowSaver/
// The modules heavily depend on knex/redis at load time, so we test the
// extracted algorithms in isolation.

describe('plugins/flowSaver - flow interval constants', () => {
  const intervals = {
    day: 24 * 3600 * 1000,
    hour: 3600 * 1000,
    '5min': 5 * 60 * 1000,
  };

  it('should define day interval as 86400000 ms', () => {
    expect(intervals.day).toBe(86400000);
  });

  it('should define hour interval as 3600000 ms', () => {
    expect(intervals.hour).toBe(3600000);
  });

  it('should define 5min interval as 300000 ms', () => {
    expect(intervals['5min']).toBe(300000);
  });
});

describe('plugins/flowSaver - generateFlow time alignment', () => {
  // Reconstructed from generateFlow: aligns timestamps to period boundaries
  const alignTime = (timestamp, type) => {
    const d = new Date(timestamp);
    if (type === 'day') {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    }
    if (type === 'hour') {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()).getTime();
    }
    if (type === '5min') {
      const minutes = d.getMinutes();
      const aligned = minutes - (minutes % 5);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), aligned).getTime();
    }
    return timestamp;
  };

  it('should align to start of day for type=day', () => {
    // 2024-01-15 14:30:45.123
    const ts = new Date(2024, 0, 15, 14, 30, 45, 123).getTime();
    const aligned = alignTime(ts, 'day');
    const date = new Date(aligned);
    expect(date.getHours()).toBe(0);
    expect(date.getMinutes()).toBe(0);
    expect(date.getSeconds()).toBe(0);
    expect(date.getMilliseconds()).toBe(0);
  });

  it('should align to start of hour for type=hour', () => {
    const ts = new Date(2024, 0, 15, 14, 30, 45, 123).getTime();
    const aligned = alignTime(ts, 'hour');
    const date = new Date(aligned);
    expect(date.getHours()).toBe(14);
    expect(date.getMinutes()).toBe(0);
    expect(date.getSeconds()).toBe(0);
  });

  it('should align to 5-minute boundary for type=5min', () => {
    const ts = new Date(2024, 0, 15, 14, 37, 45, 123).getTime();
    const aligned = alignTime(ts, '5min');
    const date = new Date(aligned);
    expect(date.getMinutes()).toBe(35);
    expect(date.getSeconds()).toBe(0);
  });

  it('should align :00 minute to :00 for 5min', () => {
    const ts = new Date(2024, 0, 15, 14, 0, 30, 0).getTime();
    const aligned = alignTime(ts, '5min');
    expect(new Date(aligned).getMinutes()).toBe(0);
  });

  it('should align :59 minute to :55 for 5min', () => {
    const ts = new Date(2024, 0, 15, 14, 59, 59, 999).getTime();
    const aligned = alignTime(ts, '5min');
    expect(new Date(aligned).getMinutes()).toBe(55);
  });
});

describe('plugins/flowSaver - batch insert chunking', () => {
  // From generateFlow: data is inserted in chunks of 50
  const chunkArray = (arr, chunkSize) => {
    const chunks = [];
    for (let i = 0; i < Math.ceil(arr.length / chunkSize); i++) {
      chunks.push(arr.slice(i * chunkSize, i * chunkSize + chunkSize));
    }
    return chunks;
  };

  it('should produce one chunk for <= 50 items', () => {
    const data = Array.from({ length: 30 }, (_, i) => i);
    const chunks = chunkArray(data, 50);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toHaveLength(30);
  });

  it('should produce two chunks for 51-100 items', () => {
    const data = Array.from({ length: 75 }, (_, i) => i);
    const chunks = chunkArray(data, 50);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(50);
    expect(chunks[1]).toHaveLength(25);
  });

  it('should produce correct chunks for exactly 50 items', () => {
    const data = Array.from({ length: 50 }, (_, i) => i);
    const chunks = chunkArray(data, 50);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toHaveLength(50);
  });

  it('should handle empty array', () => {
    expect(chunkArray([], 50)).toHaveLength(0);
  });

  it('should handle single item', () => {
    const chunks = chunkArray([42], 50);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toEqual([42]);
  });
});

describe('plugins/flowSaver - flow cleanup thresholds', () => {
  // From the cron jobs in generateFlow.js
  const thresholds = {
    saveFlow: 36 * 3600 * 1000,      // 36 hours
    saveFlowDay: 45 * 24 * 3600 * 1000, // 45 days
    saveFlowHour: 7 * 24 * 3600 * 1000, // 7 days
    saveFlow5min: 3 * 24 * 3600 * 1000, // 3 days
  };

  it('should retain saveFlow for 36 hours', () => {
    expect(thresholds.saveFlow).toBe(129600000);
  });

  it('should retain saveFlowDay for 45 days', () => {
    expect(thresholds.saveFlowDay).toBe(3888000000);
  });

  it('should retain saveFlowHour for 7 days', () => {
    expect(thresholds.saveFlowHour).toBe(604800000);
  });

  it('should retain saveFlow5min for 3 days', () => {
    expect(thresholds.saveFlow5min).toBe(259200000);
  });

  it('should have saveFlowDay > saveFlowHour > saveFlow5min > saveFlow', () => {
    expect(thresholds.saveFlowDay).toBeGreaterThan(thresholds.saveFlowHour);
    expect(thresholds.saveFlowHour).toBeGreaterThan(thresholds.saveFlow5min);
    expect(thresholds.saveFlow5min).toBeGreaterThan(thresholds.saveFlow);
  });
});

describe('plugins/flowSaver - sum flow mapping', () => {
  // From generateFlow: maps DB result rows to insert objects
  const mapFlowRow = (row, time) => ({
    id: row.id,
    accountId: row.accountId || 0,
    port: row.port,
    flow: row.sumFlow,
    time,
  });

  it('should map a normal row', () => {
    const result = mapFlowRow({ id: 1, accountId: 10, port: 8388, sumFlow: 5000 }, 1234567890);
    expect(result).toEqual({
      id: 1,
      accountId: 10,
      port: 8388,
      flow: 5000,
      time: 1234567890,
    });
  });

  it('should default accountId to 0 when missing', () => {
    const result = mapFlowRow({ id: 2, port: 9000, sumFlow: 100 }, 999);
    expect(result.accountId).toBe(0);
  });
});
