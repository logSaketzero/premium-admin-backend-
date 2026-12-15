const Joi = require("joi");

/*
| Blog validators (P1)
|
| Source: CI3 superadmin/Blog.php (save, update, delete)
|
| The CI3 form uses `editor1` for the description (CKEditor name). We accept
| either `description` or `editor1` in the body for backward compatibility,
| but normalise to `description` in the controller.
*/

const blogBodyBase = {
  page_title: Joi.string().trim().min(1).max(255).required(),
  sub_title: Joi.string().trim().max(255).allow("", null),
  description: Joi.string().required(),
  seo_title: Joi.string().trim().max(255).allow("", null),
  seo_keywords: Joi.string().trim().max(500).allow("", null),
  seo_description: Joi.string().trim().max(1000).allow("", null),
  seo_tags: Joi.string().trim().max(500).allow("", null),
};

// Accept legacy CKEditor key
const withEditorAlias = (schema) =>
  Joi.object(schema)
    .rename("editor1", "description", { ignoreUndefined: true, override: false });

const addBlogSchema = withEditorAlias(blogBodyBase);

const updateBlogSchema = withEditorAlias(blogBodyBase);

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  addBlogSchema,
  updateBlogSchema,
  idParam,
};
