const supportTicketService = require("../services/supportTicketService");
const ticketStatisticsService = require("../services/ticketStatisticsService");

class SupportTicketController {

    static async getListing(req, res) {

        try {

            const result = await supportTicketService.getListing(req.query);

            return res.status(200).json({
                success: true,
                message: "Ticket listing fetched successfully",
                data: result.data,
                meta: {
                    total: result.total,
                    page: result.page,
                    currentPage: result.page,
                    limit: result.limit,
                    totalPages: result.totalPages,
                    total_pages: result.totalPages,
                    hasNextPage: result.page < result.totalPages,
                    hasPrevPage: result.page > 1
                }
            });

        } catch (error) {

            console.log("Support Ticket Listing Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    static async getNewCount(req, res) {

        try {

            const count = await supportTicketService.getNewCount();

            return res.status(200).json({
                success: true,
                message: "New tickets count fetched successfully",
                data: { count }
            });

        } catch (error) {

            console.log("Support Ticket New Count Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    // static async getDetails(req, res) {

    //     try {

    //         const { token_no } = req.params;

    //         const result = await supportTicketService.getDetails(token_no);

    //         if (!result) {
    //             return res.status(404).json({
    //                 success: false,
    //                 message: "Ticket not found"
    //             });
    //         }

    //         return res.status(200).json({
    //             success: true,
    //             message: "Ticket details fetched successfully",
    //             data: result
    //         });

    //     } catch (error) {

    //         console.log("Support Ticket Details Error:", error);

    //         return res.status(500).json({
    //             success: false,
    //             message: "Internal Server Error"
    //         });
    //     }
    // }


    // Single + Multiple Soft Delete

    static async deleteTickets(req, res) {

        try {

            const { all_tokens } = req.body;

            // Validation
            if (!all_tokens || !Array.isArray(all_tokens) || !all_tokens.length) {

                return res.status(400).json({
                    success: false,
                    message: "all_tokens array is required"
                });
            }

            const result = await supportTicketService.deleteTickets(all_tokens, req.user.id);

            if (!result) {

                return res.status(404).json({
                    success: false,
                    message: "Tickets already deleted or not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Tickets deleted successfully"
            });

        } catch (error) {

            console.log("Delete Ticket Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    static async markAsNew(req, res) {

        try {

            const { token_no } = req.params;

            const result = await supportTicketService.markAsNew(token_no);

            if (!result) {
                return res.status(404).json({
                    success: false,
                    message: "Ticket not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Ticket marked as new successfully"
            });

        } catch (error) {

            console.log("Mark As New Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    static async markAsRead(req, res) {

        try {

            const { token_no } = req.params;

            const result = await supportTicketService.markAsRead(token_no);

            if (!result) {
                return res.status(404).json({
                    success: false,
                    message: "Ticket not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Ticket marked as read successfully"
            });

        } catch (error) {

            console.log("Mark As Read Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    // Reply Ticket
    static async replyTicket(req, res) {

        try {

            const {
                token_no,
                issues,
                remarks,
                status,
                userBy,
                admin_id
            } = req.body;

            // Attachment
            let attachment = null;

            if (req.file) {
                attachment = req.file.filename;
            }

                if (!token_no) {
                return res.json({
                    success: false,
                    message: "token_no is required"
                });
                }

                if (!remarks && !req.file) {
                return res.json({
                    success: false,
                    message: "Either remarks or attachment is required"
                });
                }

            const result = await supportTicketService.replyTicket({
                token_no,
                issues,
                remarks,
                attachment,
                status,
                userBy,
                admin_id
            });

            return res.status(200).json({
                success: true,
                message: "Reply submitted successfully",
                insert_id: result
            });

        } catch (error) {

            console.log("Reply Ticket Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }


    // Get Ticket Messages
    static async getMessages(req, res) {

        try {

            const { token_no } = req.params;

            const result =
                await supportTicketService.getMessages(token_no);

            return res.status(200).json({
                success: true,
                message: "Messages fetched successfully",
                data: result
            });

        } catch (error) {

            console.log("Get Messages Error:", error);

            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    static async closeTicket(req, res) {
        try {
            const { token_no } = req.body;

            if (!token_no) {
                return res.json({
                    success: false,
                    message: "Token number is missing."
                });
            }

            const result = await supportTicketService.closeTicket(token_no, req.user.id);

            if (result) {
                return res.json({
                    success: true,
                    message: "Ticket has been closed successfully.",
                    data: { closed_by_admin_name: result.closed_by_admin_name }
                });
            } else {
                return res.json({
                    success: false,
                    message: "Failed to close the ticket. Please try again."
                });
            }

        } catch (error) {
            console.log("Close Ticket Error:", error);
            return res.status(500).json({
                success: false,
                message: "Internal Server Error"
            });
        }
    }

    // Ticket Statistics: new tickets, admin-wise replies and response times for a date range (IST dates, both included)
    static async getStatistics(req, res, next) {
        try {
            const data = await ticketStatisticsService.getStatistics({
                from: req.query.from,
                to: req.query.to,
            });
            return res.status(200).json({ success: true, message: "Ticket statistics fetched successfully.", data });
        } catch (error) {
            return next(error);
        }
    }

}

module.exports = SupportTicketController;
