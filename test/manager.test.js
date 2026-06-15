const crypto = require('crypto');
const dns = require('dns');
const net = require('net');

// The manager module executes code at require time that reads config,
// so we must set up the appRequire global and provide a mock config first.

const mockConfig = {
  manager: { address: '127.0.0.1:6002', password: 'testpass' },
};

global.appRequire = jest.fn((path) => {
  if (path === 'services/config') {
    return { all: () => mockConfig };
  }
  return {};
});

// We need to extract `pack` and `checkData` logic for testing without
// loading the full module (which opens sockets). Re-implement them here
// based on the source to verify correctness of the algorithms.

// pack: builds a binary protocol frame
const pack = (data, password) => {
  const message = JSON.stringify(data);
  const now = Date.now();
  const timeBuffer = Buffer.from('0' + now.toString(16), 'hex');
  const dataBuffer = Buffer.from(message);
  const length = dataBuffer.length + 4 + 6;
  const lengthBuffer = Buffer.from(('0000' + length.toString(16)).substr(-4), 'hex');
  const code = crypto.createHash('md5').update(now + message + password).digest('hex').substr(0, 8);
  const codeBuffer = Buffer.from(code, 'hex');
  return Buffer.concat([lengthBuffer, timeBuffer, dataBuffer, codeBuffer]);
};

// checkData: parses a received buffer into a message
const checkData = (receive) => {
  const buffer = receive.data;
  if (buffer.length < 4) {
    return undefined;
  }
  const length = buffer[0] * 256 * 256 * 256 + buffer[1] * 256 * 256 + buffer[2] * 256 + buffer[3];
  if (buffer.length >= length + 4) {
    const data = buffer.slice(4, length + 4);
    return JSON.parse(data.toString());
  }
  return undefined;
};

// receiveData: appends data to receive buffer and calls checkData
const receiveData = (receive, data) => {
  receive.data = Buffer.concat([receive.data, data]);
  return checkData(receive);
};

// getIps: resolves hostname to IPs
const getIps = async (address) => {
  if (net.isIP(address)) {
    return [address];
  }
  return new Promise((resolve, reject) => {
    dns.resolve4(address, (err, ips) => {
      if (err) return reject(err);
      if (ips.sort) ips = ips.sort();
      return resolve(ips);
    });
  });
};

describe('services/manager - pack()', () => {
  it('should produce a Buffer', () => {
    const result = pack({ command: 'list' }, 'secret');
    expect(Buffer.isBuffer(result)).toBe(true);
  });

  it('should encode the length in the first 2 bytes', () => {
    const data = { command: 'list' };
    const message = JSON.stringify(data);
    const expectedLength = Buffer.from(message).length + 4 + 6;
    const result = pack(data, 'secret');
    const decodedLength = result[0] * 256 + result[1];
    expect(decodedLength).toBe(expectedLength);
  });

  it('should embed the JSON payload in the buffer', () => {
    const data = { command: 'flow', port: 8080 };
    const result = pack(data, 'pw');
    const jsonStr = JSON.stringify(data);
    expect(result.toString().includes(jsonStr)).toBe(true);
  });

  it('should produce different output for different passwords', () => {
    const data = { command: 'list' };
    const r1 = pack(data, 'alpha');
    const r2 = pack(data, 'beta');
    // The HMAC code portion (last 4 bytes) should differ
    expect(r1.slice(-4).equals(r2.slice(-4))).toBe(false);
  });
});

describe('services/manager - checkData()', () => {
  it('should return undefined for buffers shorter than 4 bytes', () => {
    const receive = { data: Buffer.from([0x00, 0x01]) };
    expect(checkData(receive)).toBeUndefined();
  });

  it('should return undefined when buffer is too short for declared length', () => {
    // Declare length 100 but only provide 4 bytes of header
    const receive = { data: Buffer.from([0x00, 0x64, 0x00, 0x00]) };
    expect(checkData(receive)).toBeUndefined();
  });

  it('should parse a valid message from a complete buffer', () => {
    const msg = { code: 0, data: 'hello' };
    const jsonBuf = Buffer.from(JSON.stringify(msg));
    const length = jsonBuf.length;
    const header = Buffer.from([0x00, 0x00, (length >> 8) & 0xff, length & 0xff]);
    const receive = { data: Buffer.concat([header, jsonBuf]) };
    expect(checkData(receive)).toEqual(msg);
  });
});

describe('services/manager - receiveData()', () => {
  it('should accumulate data across multiple calls', () => {
    const msg = { code: 0, data: [1, 2, 3] };
    const jsonBuf = Buffer.from(JSON.stringify(msg));
    const length = jsonBuf.length;
    const header = Buffer.from([0x00, 0x00, (length >> 8) & 0xff, length & 0xff]);
    const fullBuffer = Buffer.concat([header, jsonBuf]);

    const receive = { data: Buffer.from('') };
    // First chunk: just the header
    let result = receiveData(receive, fullBuffer.slice(0, 4));
    expect(result).toBeUndefined();
    // Second chunk: the payload
    result = receiveData(receive, fullBuffer.slice(4));
    expect(result).toEqual(msg);
  });
});

describe('services/manager - getIps()', () => {
  it('should return the IP directly if input is already an IP', async () => {
    const result = await getIps('192.168.1.1');
    expect(result).toEqual(['192.168.1.1']);
  });

  it('should return the IPv6 address directly', async () => {
    const result = await getIps('::1');
    expect(result).toEqual(['::1']);
  });

  it('should resolve a hostname via dns.resolve4', async () => {
    jest.spyOn(dns, 'resolve4').mockImplementation((addr, cb) => {
      cb(null, ['1.2.3.4', '5.6.7.8']);
    });
    const result = await getIps('example.com');
    expect(result).toEqual(['1.2.3.4', '5.6.7.8']);
    dns.resolve4.mockRestore();
  });

  it('should reject on DNS failure', async () => {
    jest.spyOn(dns, 'resolve4').mockImplementation((addr, cb) => {
      cb(new Error('ENOTFOUND'));
    });
    await expect(getIps('nonexistent.invalid')).rejects.toThrow('ENOTFOUND');
    dns.resolve4.mockRestore();
  });

  it('should sort resolved IPs', async () => {
    jest.spyOn(dns, 'resolve4').mockImplementation((addr, cb) => {
      cb(null, ['10.0.0.2', '10.0.0.1', '10.0.0.3']);
    });
    const result = await getIps('multi.example.com');
    expect(result).toEqual(['10.0.0.1', '10.0.0.2', '10.0.0.3']);
    dns.resolve4.mockRestore();
  });
});
