const { createFlowTable } = appRequire('utils/flow_table');

const createTable = createFlowTable('saveFlowHour', 'hourIndex');

exports.createTable = createTable;
