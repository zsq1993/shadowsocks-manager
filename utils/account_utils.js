const TIME_PERIOD = {
  '2': 7 * 24 * 3600000,
  '3': 30 * 24 * 3600000,
  '4': 24 * 3600000,
  '5': 3600000,
};

const getTimePeriod = (type) => {
  return TIME_PERIOD[type] || 0;
};

const isTimedAccount = (type) => {
  return type >= 2 && type <= 5;
};

const getExpireTime = (accountData, type) => {
  return accountData.create + accountData.limit * getTimePeriod(type);
};

const getCurrentPeriod = (accountData, type) => {
  const period = getTimePeriod(type);
  let from = accountData.create;
  let to = accountData.create + period;
  while (to <= Date.now()) {
    from = to;
    to = from + period;
  }
  return { from, to };
};

const enrichAccountData = (account) => {
  account.data = JSON.parse(account.data);
  if (isTimedAccount(account.type)) {
    const period = getCurrentPeriod(account.data, account.type);
    account.data.expire = getExpireTime(account.data, account.type);
    account.data.from = period.from;
    account.data.to = period.to;
  }
};

const extractAccountKeys = (account) => {
  account.publicKey = '';
  account.privateKey = '';
  if (account.key) {
    if (account.key.includes(':')) {
      account.publicKey = account.key.split(':')[0];
      account.privateKey = account.key.split(':')[1];
    } else {
      account.publicKey = account.key;
    }
  }
};

const parseAccountServer = (account) => {
  account.server = account.server ? JSON.parse(account.server) : account.server;
};

const isAccountExpired = (account) => {
  if (!account) { return true; }
  const accountData = typeof account.data === 'string' ? JSON.parse(account.data) : account.data;
  const expire = accountData.create + getTimePeriod(account.type) * accountData.limit;
  return expire <= Date.now();
};

exports.TIME_PERIOD = TIME_PERIOD;
exports.getTimePeriod = getTimePeriod;
exports.isTimedAccount = isTimedAccount;
exports.getExpireTime = getExpireTime;
exports.getCurrentPeriod = getCurrentPeriod;
exports.enrichAccountData = enrichAccountData;
exports.extractAccountKeys = extractAccountKeys;
exports.parseAccountServer = parseAccountServer;
exports.isAccountExpired = isAccountExpired;
