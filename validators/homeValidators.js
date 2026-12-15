const Joi = require("joi");

/*
| Home module validators (P2)
| ---------------------------
| Covers the three Home.php sub-modules:
|   - Sliders        (tbl_home_slider)
|   - Introduction   (tbl_home_introduction)
|   - Testimonials   (tbl_testimonials)
|
| The CI3 forms post `editor1` for the rich-text description (CKEditor 4).
| We rename it to `description` so the React side can use the proper field
| name without breaking older clients.
*/

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

// ---------------- Sliders ----------------
//
// CI3 fields: slider_name (mapped to title), heading (mapped to slider_heading)

const sliderBody = Joi.object({
  slider_name: Joi.string().trim().min(1).max(255).required(),
  heading: Joi.string().trim().min(1).max(500).required(),
});

// ---------------- Introduction ----------------

const introductionBody = Joi.object({
  title: Joi.string().trim().min(1).max(255).required(),
  description: Joi.string().min(1).required(),
}).rename("editor1", "description", {
  ignoreUndefined: true,
  override: false,
});

// ---------------- Testimonials ----------------

const testimonialBodyBase = {
  name: Joi.string().trim().min(1).max(255).required(),
  designation: Joi.string().trim().max(255).allow("", null),
  description: Joi.string().min(1).required(),
};

const addTestimonialSchema = Joi.object(testimonialBodyBase).rename(
  "editor1",
  "description",
  { ignoreUndefined: true, override: false }
);

const updateTestimonialSchema = Joi.object({
  ...testimonialBodyBase,
  // CI3 has a status toggle on the update form
  status: Joi.number().integer().valid(0, 1).optional(),
}).rename("editor1", "description", {
  ignoreUndefined: true,
  override: false,
});

module.exports = {
  idParam,
  sliderBody,
  introductionBody,
  addTestimonialSchema,
  updateTestimonialSchema,
};
