const { isInBlackList } = require('../plugins/email/blackList');

describe('plugins/email/blackList', () => {
  describe('isInBlackList', () => {
    it('should return true for emails matching a blacklisted domain', () => {
      expect(isInBlackList('user@0815.ru')).toBe(true);
      expect(isInBlackList('test@10minutemail.com')).toBe(true);
      expect(isInBlackList('foo@grr.la')).toBe(true);
    });

    it('should return false for emails not in the blacklist', () => {
      expect(isInBlackList('user@gmail.com')).toBe(false);
      expect(isInBlackList('user@outlook.com')).toBe(false);
      expect(isInBlackList('hello@yahoo.com')).toBe(false);
    });

    it('should return true for blacklisted disposable email domains', () => {
      expect(isInBlackList('a@guerrillamail.com')).toBe(true);
      expect(isInBlackList('b@mailinator.com')).toBe(true);
      expect(isInBlackList('c@throwawaymail.com')).toBe(true);
    });

    it('should handle edge cases', () => {
      expect(isInBlackList('')).toBe(false);
      expect(isInBlackList('plaintext')).toBe(false);
    });

    it('should be case-sensitive (blacklist entries are lowercase)', () => {
      expect(isInBlackList('user@0815.RU')).toBe(false);
      expect(isInBlackList('user@0815.ru')).toBe(true);
    });
  });
});
