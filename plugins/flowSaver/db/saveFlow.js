const { createFlowTable } = appRequire('utils/flow_table');

const createTable = createFlowTable('saveFlow', 'index');

exports.createTable = createTable;
