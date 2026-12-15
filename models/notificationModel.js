const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class NotificationModel {
  async getAllNotifications() {
    const query = `
      SELECT
        n.id,
        n.notification,
        n.notification_image,
        n.notification_link,
        n.status,
        n.userBy,
        n.created,
        n.modified,
        COALESCE(nu.view_count, 0) AS view_count
      FROM tbl_notification n
      LEFT JOIN (
        SELECT
          notification_id,
          COUNT(DISTINCT user_id) AS view_count
        FROM tbl_notification_user
        WHERE viewed = 1
        GROUP BY notification_id
      ) nu ON nu.notification_id = n.id
      ORDER BY n.id DESC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }

  async getNotificationById(id) {
    const query = `
      SELECT
        n.id,
        n.notification,
        n.notification_image,
        n.notification_link,
        n.status,
        n.userBy,
        n.created,
        n.modified,
        COALESCE(nu.view_count, 0) AS view_count
      FROM tbl_notification n
      LEFT JOIN (
        SELECT
          notification_id,
          COUNT(DISTINCT user_id) AS view_count
        FROM tbl_notification_user
        WHERE viewed = 1
        GROUP BY notification_id
      ) nu ON nu.notification_id = n.id
      WHERE n.id = ?
    `;

    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }

  async createNotification(data) {
    const query = `
      INSERT INTO tbl_notification (
        notification,
        notification_image,
        notification_link,
        status,
        userBy,
        created,
        modified
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      data.notification,
      data.notification_image,
      data.notification_link,
      data.status,
      data.userBy,
      getISTTime(),
      getISTTime()
    ];

    const [result] = await pool.execute(query, values);
    return result;
  }

  async updateNotification(id, data) {
    const query = `
      UPDATE tbl_notification
      SET
        notification = ?,
        notification_image = ?,
        notification_link = ?,
        userBy = ?,
        modified = ?
      WHERE id = ?
    `;

    const values = [
      data.notification,
      data.notification_image,
      data.notification_link,
      data.userBy,
      getISTTime(),
      id
    ];

    const [result] = await pool.execute(query, values);
    return result;
  }

  async updateNotificationStatus(id, status) {
    const query = `
      UPDATE tbl_notification
      SET
        status = ?,
        modified = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [status, getISTTime(), id]);
    return result;
  }

  async markNotificationViewed(notificationId, userId) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [updateResult] = await connection.execute(
        `
          UPDATE tbl_notification_user
          SET viewed = 1
          WHERE notification_id = ? AND user_id = ?
        `,
        [notificationId, userId]
      );

      if (updateResult.affectedRows === 0) {
        await connection.execute(
          `
            INSERT INTO tbl_notification_user (
              notification_id,
              user_id,
              viewed
            )
            SELECT ?, ?, 1
            WHERE NOT EXISTS (
              SELECT 1
              FROM tbl_notification_user
              WHERE notification_id = ? AND user_id = ?
            )
          `,
          [notificationId, userId, notificationId, userId]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async deleteNotification(id) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      await connection.execute(
        "DELETE FROM tbl_notification_user WHERE notification_id = ?",
        [id]
      );

      const [result] = await connection.execute(
        "DELETE FROM tbl_notification WHERE id = ?",
        [id]
      );

      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new NotificationModel();
