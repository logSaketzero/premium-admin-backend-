const fs = require("fs");
const path = require("path");
const notificationModel = require("../models/notificationModel");

const notificationUploadDir = path.join(
  process.cwd(),
  "assets",
  "uploads",
  "notifications"
);

const deleteNotificationImage = (filename) => {
  if (!filename) {
    return;
  }

  const imagePath = path.join(
    notificationUploadDir,
    path.basename(filename)
  );

  if (fs.existsSync(imagePath)) {
    fs.unlinkSync(imagePath);
  }
};

const parseId = (id) => {
  const parsedId = Number(id);
  return Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;
};

const parseStatus = (status, defaultStatus = null) => {
  if (status === undefined || status === "") {
    return defaultStatus;
  }

  if (status !== 0 && status !== 1 && status !== "0" && status !== "1") {
    return null;
  }

  return Number(status);
};

class NotificationService {
  async getAllNotifications() {
    const data = await notificationModel.getAllNotifications();

    return {
      success: true,
      message: "Notification list fetched successfully",
      data
    };
  }

  async getNotificationById(id) {
    const notificationId = parseId(id);

    if (!notificationId) {
      return {
        success: false,
        message: "Invalid notification ID",
        data: {},
        statusCode: 400
      };
    }

    const data =
      await notificationModel.getNotificationById(notificationId);

    if (!data) {
      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    return {
      success: true,
      message: "Notification details fetched successfully",
      data
    };
  }

  async createNotification(body, file, user) {
    const notification = String(body.notification || "").trim();

    if (!notification) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Notification is required",
        data: {},
        statusCode: 400
      };
    }

    const status = parseStatus(body.status, 1);

    if (status === null) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Status must be 0 or 1",
        data: {},
        statusCode: 400
      };
    }

    const result = await notificationModel.createNotification({
      notification,
      notification_image: file ? file.filename : "",
      notification_link: String(body.notification_link || "").trim(),
      status,
      userBy: user.id
    });

    const data = await notificationModel.getNotificationById(result.insertId);

    return {
      success: true,
      message: "Notification created successfully",
      data,
      statusCode: 201
    };
  }

  async updateNotification(id, body, file, user) {
    const notificationId = parseId(id);

    if (!notificationId) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Invalid notification ID",
        data: {},
        statusCode: 400
      };
    }

    const notification = String(body.notification || "").trim();

    if (!notification) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Notification is required",
        data: {},
        statusCode: 400
      };
    }

    const existingNotification =
      await notificationModel.getNotificationById(notificationId);

    if (!existingNotification) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    const image = file
      ? file.filename
      : existingNotification.notification_image;

    const result = await notificationModel.updateNotification(notificationId, {
      notification,
      notification_image: image,
      notification_link:
        body.notification_link === undefined
          ? existingNotification.notification_link
          : String(body.notification_link || "").trim(),
      userBy: user.id
    });

    if (result.affectedRows === 0) {
      deleteNotificationImage(file ? file.filename : null);

      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    if (file) {
      deleteNotificationImage(existingNotification.notification_image);
    }

    const data =
      await notificationModel.getNotificationById(notificationId);

    return {
      success: true,
      message: "Notification updated successfully",
      data
    };
  }

  async updateNotificationStatus(id, body) {
    const notificationId = parseId(id);

    if (!notificationId) {
      return {
        success: false,
        message: "Invalid notification ID",
        data: {},
        statusCode: 400
      };
    }

    const status = parseStatus(body.status);

    if (status === null) {
      return {
        success: false,
        message: "Status must be 0 or 1",
        data: {},
        statusCode: 400
      };
    }

    const result = await notificationModel.updateNotificationStatus(
      notificationId,
      status
    );

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    const data =
      await notificationModel.getNotificationById(notificationId);

    return {
      success: true,
      message: "Notification status updated successfully",
      data
    };
  }

  async markNotificationViewed(id, user) {
    const notificationId = parseId(id);
    const userId = parseId(user && user.id);

    if (!notificationId) {
      return {
        success: false,
        message: "Invalid notification ID",
        data: {},
        statusCode: 400
      };
    }

    if (!userId) {
      return {
        success: false,
        message: "Invalid user ID",
        data: {},
        statusCode: 400
      };
    }

    const notification =
      await notificationModel.getNotificationById(notificationId);

    if (!notification) {
      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    await notificationModel.markNotificationViewed(notificationId, userId);

    return {
      success: true,
      message: "Notification marked as viewed",
      data: {
        notification_id: notificationId,
        viewed: 1
      }
    };
  }

  async deleteNotification(id) {
    const notificationId = parseId(id);

    if (!notificationId) {
      return {
        success: false,
        message: "Invalid notification ID",
        data: {},
        statusCode: 400
      };
    }

    const existingNotification =
      await notificationModel.getNotificationById(notificationId);

    if (!existingNotification) {
      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    const result =
      await notificationModel.deleteNotification(notificationId);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Notification not found",
        data: {},
        statusCode: 404
      };
    }

    deleteNotificationImage(existingNotification.notification_image);

    return {
      success: true,
      message: "Notification deleted successfully",
      data: {
        id: notificationId
      }
    };
  }
}

module.exports = new NotificationService();
