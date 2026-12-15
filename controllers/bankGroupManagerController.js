const bankGroupManagerService = require("../services/bankGroupManagerService");

class BankGroupManagerController {
  /**
   * Save a new bank range (POST /api/bank-group-manager/save)
   */
  async save(req, res, next) {
    try {
      const result = await bankGroupManagerService.save(req.body);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Get all bank ranges (GET /api/bank-group-manager/list or GET /api/bank-group-manager)
   */
  async index(req, res, next) {
    try {
      const result = await bankGroupManagerService.getBankRanges();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Get single range by ID (GET /api/bank-group-manager/edit/:id)
   */
  async edit(req, res, next) {
    try {
      const { id } = req.params;
      const result = await bankGroupManagerService.editRange(id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Update an existing range (POST /api/bank-group-manager/update)
   */
  async update(req, res, next) {
    try {
      const result = await bankGroupManagerService.updateRange(req.body);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Enable/Disable bank range (POST /api/bank-group-manager/active)
   */
  async active(req, res, next) {
    try {
      const id = req.params.id || req.body.id;
      const status = req.params.status !== undefined ? req.params.status : req.body.status;

      const result = await bankGroupManagerService.toggleStatus({ id, status });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Get all bank groups for a range (GET /api/bank-group-manager/groups/:rangeId)
   */
  async manageGroups(req, res, next) {
    try {
      const rangeId = req.params.rangeId || req.query.range_id || req.query.rangeId;
      const result = await bankGroupManagerService.manageGroups(rangeId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Save a new bank group for a range (POST /api/bank-group-manager/save-group)
   */
  async saveGroup(req, res, next) {
    try {
      const body = {
        ...req.body,
        range_id: req.params.range_id || req.params.rangeId || req.body.range_id || req.body.rangeId
      };
      const result = await bankGroupManagerService.saveGroup(body);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Enable/Disable bank group (POST /api/bank-group-manager/active-group)
   */
  async activeGroup(req, res, next) {
    try {
      const id = req.params.id || req.body.id || req.body.group_id;
      const status = req.params.status !== undefined ? req.params.status : (req.body.status !== undefined ? req.body.status : req.body.is_active);

      const result = await bankGroupManagerService.toggleGroupStatus({ id, status });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Get single group by ID for editing (GET /api/bank-group-manager/edit-group/:group_id)
   */
  async editGroup(req, res, next) {
    try {
      const groupId = req.params.group_id || req.params.groupId || req.params.id;
      const result = await bankGroupManagerService.editGroup(groupId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Update an existing group (POST /api/bank-group-manager/update-group)
   */
  async updateGroup(req, res, next) {
    try {
      const body = {
        ...req.body,
        id: req.params.group_id || req.params.id || req.body.id || req.body.group_id
      };
      const result = await bankGroupManagerService.updateGroup(body);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Check priority availability (POST /api/bank-group-manager/check-priority)
   */
  async checkPriority(req, res, next) {
    try {
      const data = {
        priority: req.body.priority !== undefined ? req.body.priority : req.query.priority,
        group_id: req.body.group_id || req.body.id || req.query.group_id || req.query.id,
        range_id: req.body.range_id || req.query.range_id
      };
      const result = await bankGroupManagerService.checkPriority(data);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Get accounts for assignment (GET /api/bank-group-manager/assign-accounts/:range_id/:group_id)
   */
  async assignAccounts(req, res, next) {
    try {
      const data = {
        range_id: req.params.range_id || req.params.rangeId || req.query.range_id || req.query.rangeId,
        group_id: req.params.group_id || req.params.groupId || req.query.group_id || req.query.groupId
      };
      const result = await bankGroupManagerService.getAssignAccounts(data);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Save assigned accounts for a group (POST /api/bank-group-manager/save-assigned-accounts)
   */
  async saveAssignedAccounts(req, res, next) {
    try {
      const data = {
        range_id: req.params.range_id || req.params.rangeId || req.body.range_id || req.body.rangeId,
        group_id: req.params.group_id || req.params.groupId || req.body.group_id || req.body.groupId,
        bank_ids: req.body.bank_ids || req.body.bankIds
      };
      const result = await bankGroupManagerService.saveAssignedAccounts(data);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new BankGroupManagerController();
