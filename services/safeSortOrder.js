const validDirections = ['asc', 'desc'];

const safeSortOrder = (sort, allowedColumns, defaultSort) => {
  if (!sort || typeof sort !== 'string') {
    return defaultSort;
  }
  const parts = sort.split('_');
  const direction = parts[parts.length - 1].toLowerCase();
  const column = parts.slice(0, parts.length - 1).join('_');
  if (!validDirections.includes(direction) || !allowedColumns.includes(column)) {
    return defaultSort;
  }
  return { column, direction };
};

module.exports = safeSortOrder;
