const { createFlowTable } = appRequire('utils/flow_table');

const createTable = createFlowTable('saveFlow5min', '5minIndex');

exports.createTable = createTable;
