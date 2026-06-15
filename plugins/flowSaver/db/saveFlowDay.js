const { createFlowTable } = appRequire('utils/flow_table');

const createTable = createFlowTable('saveFlowDay', 'dayIndex');

exports.createTable = createTable;
