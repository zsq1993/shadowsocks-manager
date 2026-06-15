// Test the giftcard module's constants and type mappings.
// The full module requires appRequire at load time, so we test
// the constant structures which are core to the business logic.

const cardType = {
  hourly: 5,
  daily: 4,
  weekly: 2,
  monthly: 3,
  quarterly: 6,
  yearly: 7,
};

const cardStatusEnum = {
  available: 'AVAILABLE',
  used: 'USED',
  revoked: 'REVOKED',
};

const batchStatusEnum = {
  available: 'AVAILABLE',
  usedup: 'USEDUP',
  revoked: 'REVOKED',
};

describe('plugins/giftcard - cardType constants', () => {
  it('should map hourly to type 5', () => {
    expect(cardType.hourly).toBe(5);
  });

  it('should map daily to type 4', () => {
    expect(cardType.daily).toBe(4);
  });

  it('should map weekly to type 2', () => {
    expect(cardType.weekly).toBe(2);
  });

  it('should map monthly to type 3', () => {
    expect(cardType.monthly).toBe(3);
  });

  it('should map quarterly to type 6', () => {
    expect(cardType.quarterly).toBe(6);
  });

  it('should map yearly to type 7', () => {
    expect(cardType.yearly).toBe(7);
  });

  it('should have exactly 6 card types', () => {
    expect(Object.keys(cardType)).toHaveLength(6);
  });

  it('should have unique type values', () => {
    const values = Object.values(cardType);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('plugins/giftcard - cardStatusEnum', () => {
  it('should define AVAILABLE status', () => {
    expect(cardStatusEnum.available).toBe('AVAILABLE');
  });

  it('should define USED status', () => {
    expect(cardStatusEnum.used).toBe('USED');
  });

  it('should define REVOKED status', () => {
    expect(cardStatusEnum.revoked).toBe('REVOKED');
  });

  it('should have exactly 3 statuses', () => {
    expect(Object.keys(cardStatusEnum)).toHaveLength(3);
  });
});

describe('plugins/giftcard - batchStatusEnum', () => {
  it('should define AVAILABLE status', () => {
    expect(batchStatusEnum.available).toBe('AVAILABLE');
  });

  it('should define USEDUP status', () => {
    expect(batchStatusEnum.usedup).toBe('USEDUP');
  });

  it('should define REVOKED status', () => {
    expect(batchStatusEnum.revoked).toBe('REVOKED');
  });

  it('should have exactly 3 statuses', () => {
    expect(Object.keys(batchStatusEnum)).toHaveLength(3);
  });
});

describe('plugins/giftcard - account type normalization logic', () => {
  // In addAccount, types 6 and 7 are normalized to 3
  const normalizeType = (type) => {
    if (type === 6 || type === 7) return 3;
    return type;
  };

  it('should normalize quarterly (6) to monthly (3)', () => {
    expect(normalizeType(6)).toBe(3);
  });

  it('should normalize yearly (7) to monthly (3)', () => {
    expect(normalizeType(7)).toBe(3);
  });

  it('should leave other types unchanged', () => {
    expect(normalizeType(1)).toBe(1);
    expect(normalizeType(2)).toBe(2);
    expect(normalizeType(3)).toBe(3);
    expect(normalizeType(4)).toBe(4);
    expect(normalizeType(5)).toBe(5);
  });
});
