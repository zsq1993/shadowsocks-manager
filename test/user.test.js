const crypto = require('crypto');

// Re-implement the pure functions from plugins/user/index.js for isolated testing.
// The actual module cannot be required directly because it depends on appRequire('init/knex')
// and appRequire('init/redis') at module scope.

const md5 = (text) => {
  return crypto.createHash('md5').update(text).digest('hex');
};

const createPassword = (password, username) => {
  return md5(password + username);
};

describe('plugins/user - md5()', () => {
  it('should return a 32-character hex string', () => {
    const result = md5('hello');
    expect(result).toHaveLength(32);
    expect(result).toMatch(/^[0-9a-f]{32}$/);
  });

  it('should produce the known MD5 of an empty string', () => {
    expect(md5('')).toBe('d41d8cd98f00b204e9800998ecf8427e');
  });

  it('should produce the known MD5 of "hello"', () => {
    expect(md5('hello')).toBe('5d41402abc4b2a76b9719d911017c592');
  });

  it('should produce different hashes for different inputs', () => {
    expect(md5('abc')).not.toBe(md5('def'));
  });

  it('should produce the same hash for the same input', () => {
    expect(md5('test123')).toBe(md5('test123'));
  });
});

describe('plugins/user - createPassword()', () => {
  it('should concatenate password + username before hashing', () => {
    const password = 'myPass';
    const username = 'admin';
    const expected = md5(password + username);
    expect(createPassword(password, username)).toBe(expected);
  });

  it('should produce different results for different usernames', () => {
    expect(createPassword('same', 'user1')).not.toBe(createPassword('same', 'user2'));
  });

  it('should produce different results for different passwords', () => {
    expect(createPassword('pass1', 'user')).not.toBe(createPassword('pass2', 'user'));
  });

  it('should handle empty strings', () => {
    const result = createPassword('', '');
    expect(result).toBe(md5(''));
  });

  it('should handle unicode characters', () => {
    const result = createPassword('密码', '用户');
    expect(result).toHaveLength(32);
    expect(result).toMatch(/^[0-9a-f]{32}$/);
  });
});
