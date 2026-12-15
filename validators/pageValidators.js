const Joi = require("joi");

/*
| Page validators (P1)
|
| Source: CI3 superadmin/Pages.php (save, update, delete)
|
| Same CKEditor body field `editor1` -> `description` rename trick as the
| blog validators. Note: `redirect_description` instead of `seo_tags`.
*/

const pageBodyBase = {
  page_title: Joi.string().trim().min(1).max(255).required(),
  sub_title: Joi.string().trim().max(255).allow("", null),
  description: Joi.string().required(),
  seo_title: Joi.string().trim().max(255).allow("", null),
  seo_keywords: Joi.string().trim().max(500).allow("", null),
  seo_description: Joi.string().trim().max(1000).allow("", null),
  redirect_description: Joi.string().trim().max(1000).allow("", null),
};

const withEditorAlias = (schema) =>
  Joi.object(schema)
    .rename("editor1", "description", { ignoreUndefined: true, override: false });

const addPageSchema = withEditorAlias(pageBodyBase);
const updatePageSchema = withEditorAlias(pageBodyBase);

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  addPageSchema,
  updatePageSchema,
  idParam,
};
