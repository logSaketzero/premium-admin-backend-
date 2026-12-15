const supportTicketModel = require("../models/supportTicketModel");
const { notifyUser } = require("../helpers/notifyUser");

class SupportTicketService {

    static async getListing(query) {

        let page = parseInt(query.page, 10);
        let limit = parseInt(query.pageSize || query.limit, 10);

        if (Number.isNaN(page) || page < 1) page = 1;
        if (Number.isNaN(limit) || limit < 1) limit = 10;
        if (limit > 100) limit = 100;

        const filter = query.filter ? String(query.filter).toLowerCase() : "all";

        const result = await supportTicketModel.getListing({
            filter,
            search: query.search,
            page,
            limit
        });

        return {
            ...result,
            page,
            limit,
            totalPages: Math.ceil(result.total / limit)
        };
    }

    static async getNewCount() {

        return await supportTicketModel.getNewCount();
    }

    // Single + Multiple Delete
    static async deleteTickets(all_tokens, adminId) {

        return await supportTicketModel.deleteTickets(all_tokens, adminId);
    }

    static async markAsNew(token_no) {

        return await supportTicketModel.markAsNew(token_no);
    }

    static async markAsRead(token_no) {

        return await supportTicketModel.markAsRead(token_no);
    }

    // Reply Ticket
    static async replyTicket(data) {

        const insertId = await supportTicketModel.replyTicket(data);

        // Fire toast to the ticket owner (userBy). Fire-and-forget; never throws.
        notifyUser(data.userBy, 'ticket_reply', {
            token_no: data.token_no,
        });

        return insertId;
    }

    // Get Ticket Messages
    static async getMessages(token_no) {

        return await supportTicketModel.getMessages(token_no);
    }

    // Returns null when nothing was closed, else the name of the admin who closed it (for the
    // panel to show at once, without waiting for the list to reload).
    static async closeTicket(token_no, adminId) {

        const closed = await supportTicketModel.closeTicket(token_no, adminId);
        if (!closed) return null;

        return { closed_by_admin_name: await supportTicketModel.getAdminName(adminId) };
    }

}

module.exports = SupportTicketService;
