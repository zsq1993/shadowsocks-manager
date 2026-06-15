const sleep = time => new Promise(resolve => setTimeout(resolve, time));

const runCommand = async cmd => {
  const exec = require('child_process').exec;
  return new Promise((resolve, reject) => {
    exec(cmd, (err, stdout, stderr) => {
      if (err) {
        return reject(stderr);
      } else {
        return resolve(stdout);
      }
    });
  });
};

const formatMacAddress = mac => mac.replace(/-/g, '').replace(/:/g, '').toLowerCase();

exports.sleep = sleep;
exports.runCommand = runCommand;
exports.formatMacAddress = formatMacAddress;
