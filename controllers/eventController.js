const eventService = require("../services/eventService");

class EventController {

  async getAllEvents(req, res, next) {
    try {
      const result = await eventService.getAllEvents();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      const result = await eventService.deleteEvent(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async addEvent(req, res, next) {
    try {
      const result = await eventService.addEvent(req.body, req.file, req.user);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  
   async updateEvent(req, res, next) {
    try {
      const result = await eventService.updateEvent(
        req.params.id,
        req.body,
        req.file,
        req.user
      );

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new EventController();