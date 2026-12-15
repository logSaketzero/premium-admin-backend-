const eventModel = require("../models/eventModel");

class EventService {

  async getAllEvents() {
    const data = await eventModel.getAllEvents();

    return {
      success: true,
      message: "Event list fetched successfully",
      data
    };
  }

  async deleteEvent(id) {
    const result = await eventModel.deleteEvent(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Event already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Event deleted successfully"
    };
  }

 // ADD EVENT SERVICE
  async addEvent(body, file, user) {

    // Extract all required fields from request body
    const {
      event_title,
      event_date,
      short_description,
      editor1, // Full event description from CKEditor
      seo_title,
      seo_keywords,
      seo_description
    } = body;

    // Basic validation:
    // Event title, full description, and image are mandatory
    if (!event_title || !editor1) {
      return {
        success: false,
        message: "Event title and description are required"
      };
    }

    // Image is required
    if (!file) {
      return {
        success: false,
        message: "Event image is required"
      };
    }

    const image = file.filename;

    // Insert new event into database
    const result = await eventModel.addEvent({
      event_title,             // Event title
      event_date,              // Event date
      short_description,       // Short event description
      description: editor1,    // Full CKEditor description
      images: image,           // Uploaded image filename
      seo_title,               // SEO title
      seo_keywords,            // SEO keywords
      seo_description,         // SEO description
      userBy: user.id          // Logged-in user/admin ID
    });

    // Return success response with inserted event ID
    return {
      success: true,
      message: "Event added successfully",
      eventId: result.insertId // Newly created event ID
    };

  }

 // UPDATE EVENT SERVICE
  async updateEvent(id, body, file, user) {

    // Extract all required fields from request body
    const {
      event_title,
      event_date,
      short_description,
      editor1, // Full event description from CKEditor
      seo_title,
      seo_keywords,
      seo_description
    } = body;

    // Basic validation:
    // Event title and description are mandatory
    if (!event_title || !editor1) {
      return {
        success: false,
        message: "Event title and description are required"
      };
    }
    // Fetch existing event from database using event ID
    // This helps us:
    // 1. Check if event exists
    // 2. Keep old image if no new image uploaded
    const existingEvent = await eventModel.getEventById(id);

    // If event does not exist, return error
    if (!existingEvent) {
      return {
        success: false,
        message: "Event not found"
      };
    }

    // Image handling:
    // If new image uploaded -> use new image
    // Else -> keep old existing image
    const image = file ? file.filename : existingEvent.images;

    // Update event in database
    const result = await eventModel.updateEvent(id, {
      event_title,              // Updated event title
      event_date,               // Updated event date
      short_description,        // Updated short description
      description: editor1,     // CKEditor full description
      images: image,            // New or old image
      seo_title,                // SEO title
      seo_keywords,             // SEO keywords
      seo_description,          // SEO description
      userBy: user.id           // Logged-in user/admin ID
    });

    // Return success response
    return {
      success: true,
      message: "Event updated successfully"
    };
  }
  
}

module.exports = new EventService();