module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  collectCoverageFrom: [
    'init/**/*.js',
    'models/**/*.js',
    'services/**/*.js',
    'plugins/**/*.js',
    '!plugins/webgui/libs/**',
    '!plugins/webgui/public/**',
    '!plugins/freeAccount/libs/**',
    '!**/node_modules/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov'],
};
