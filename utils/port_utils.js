const knex = appRequire('init/knex').knex;

const getNewPort = async (portConfig) => {
  if (!portConfig) {
    const settings = await knex('webguiSetting').select().where({
      key: 'account',
    });
    if (!settings.length) { return Promise.reject('settings not found'); }
    portConfig = JSON.parse(settings[0].value).port;
  }
  if (portConfig.random) {
    const getRandomPort = () => Math.floor(Math.random() * (portConfig.end - portConfig.start + 1) + portConfig.start);
    let retry = 0;
    let myPort = getRandomPort();
    const checkIfPortExists = port => {
      let myPort = port;
      return knex('account_plugin').select()
        .where({ port }).then(success => {
          if (success.length && retry <= 30) {
            retry++;
            myPort = getRandomPort();
            return checkIfPortExists(myPort);
          } else if (success.length && retry > 30) {
            return Promise.reject('Can not get a random port');
          } else {
            return myPort;
          }
        });
    };
    return checkIfPortExists(myPort);
  } else {
    return knex('account_plugin').select()
      .whereBetween('port', [portConfig.start, portConfig.end])
      .orderBy('port', 'ASC').then(success => {
        const portArray = success.map(m => m.port);
        let myPort;
        for (let p = portConfig.start; p <= portConfig.end; p++) {
          if (portArray.indexOf(p) < 0) {
            myPort = p; break;
          }
        }
        if (myPort) {
          return myPort;
        } else {
          return Promise.reject('no port');
        }
      });
  }
};

exports.getNewPort = getNewPort;
