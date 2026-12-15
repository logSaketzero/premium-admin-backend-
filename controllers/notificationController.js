const notificationService = require("../services/notificationService");

class NotificationController {
  async getAllNotifications(req, res, next) {
    try {
      const result = await notificationService.getAllNotifications();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getNotificationById(req, res, next) {
    try {
      const result = await notificationService.getNotificationById(
        req.params.id
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async createNotification(req, res, next) {
    try {
      const result = await notificationService.createNotification(
        req.body,
        req.file,
        req.user
      );

      return res.status(result.statusCode || 201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateNotification(req, res, next) {
    try {
      const result = await notificationService.updateNotification(
        req.params.id,
        req.body,
        req.file,
        req.user
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateNotificationStatus(req, res, next) {
    try {
      const result = await notificationService.updateNotificationStatus(
        req.params.id,
        req.body
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async markNotificationViewed(req, res, next) {
    try {
      const result = await notificationService.markNotificationViewed(
        req.params.id,
        req.user
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async deleteNotification(req, res, next) {
    try {
      const result = await notificationService.deleteNotification(
        req.params.id
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new NotificationController();
