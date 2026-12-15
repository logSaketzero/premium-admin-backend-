const DEFAULT_CURRENT_TABLE = 'tbl_transaction_history';
const DEFAULT_ARCHIVE_TABLE = 'tbl_archive_trans_his';

class TableSelector {
  isValidDate(value) {
    return value instanceof Date && !Number.isNaN(value.getTime());
  }

  parseDate(value) {
    if (!value || value === 'null') return null;
    const parsed = new Date(value);
    return this.isValidDate(parsed) ? parsed : null;
  }

  buildCutoffDate(monthsBack) {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setMonth(now.getMonth() - monthsBack);
    return cutoff;
  }

  create(options = {}) {
    const {
      currentTable = DEFAULT_CURRENT_TABLE,
      archiveTable = DEFAULT_ARCHIVE_TABLE,
      monthsBack = 6,
      startKey = 'startDate',
      endKey = 'endDate',
      singleDateKey = 'date',
      todayKey = 'today',
      requireFilter = true
    } = options;

    return (req, res, next) => {
      try {
        const cutoffDate = this.buildCutoffDate(monthsBack);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        const query = req.query || {};

        const startDate = this.parseDate(query[startKey]);
        const endDate = this.parseDate(query[endKey]);
        const singleDate = this.parseDate(query[singleDateKey]);
        const isTodayFilter = String(query[todayKey] || '') === '1';
        const hasDateFilter = Boolean(startDate || endDate || singleDate || isTodayFilter);

        if (requireFilter && !hasDateFilter) {
          return res.status(400).json({
            success: false,
            message: 'Please select a date filter first (date, startDate/endDate, or today=1).'
          });
        }

        if (
          (startDate && startDate > today) ||
          (endDate && endDate > today) ||
          (singleDate && singleDate > today)
        ) {
          return res.status(400).json({
            success: false,
            message: 'Future dates are not allowed.'
          });
        }

        // const referenceDate = endDate || startDate || singleDate || new Date();

        // req.tableName = referenceDate >= cutoffDate ? currentTable : archiveTable;

        let tableName = currentTable;

// start + end date both selected
if (startDate && endDate) {

  const startOld = startDate < cutoffDate;
  const endOld = endDate < cutoffDate;

  // mixed range
  if (startOld && !endOld) {

    tableName = 'BOTH';
  }

  // fully old range
  else if (startOld && endOld) {

    tableName = archiveTable;
  }

  // current range
  else {

    tableName = currentTable;
  }
}
else {

  const referenceDate =
    endDate || startDate || singleDate || new Date();

  tableName =
    referenceDate >= cutoffDate
      ? currentTable
      : archiveTable;
}

req.tableName = tableName;

req.tableSelectionMeta = {
  tableName,
  cutoffDate: cutoffDate.toISOString(),
  hasDateFilter
};
      
        return next();
      } catch (err) {
        return next(err);
      }
    };
  }
}

module.exports = new TableSelector();
