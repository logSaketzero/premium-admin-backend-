const AppError = require("../errors/AppError");

/*
| Generic Joi validation middleware
|
| Usage:
|   router.post("/x", validate(schema), handler)
|   router.post("/x", validate({ body: bodySchema, query: querySchema, params: paramsSchema }), handler)
|
| Default target is `body`.
*/

const validateOne = (schema, payload) => {

  const { error, value } = schema.validate(payload, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const message = error.details
      .map((d) => d.message.replace(/['"]/g, ""))
      .join(", ");

    throw new AppError(message, 400);
  }

  return value;
};

module.exports = (schemas) => (req, _res, next) => {

  try {

    // If a single Joi schema is passed, treat as body
    if (schemas && typeof schemas.validate === "function") {
      req.body = validateOne(schemas, req.body);
      return next();
    }

    if (schemas?.body) {
      req.body = validateOne(schemas.body, req.body);
    }

    if (schemas?.query) {
      req.query = validateOne(schemas.query, req.query);
    }

    if (schemas?.params) {
      req.params = validateOne(schemas.params, req.params);
    }

    return next();

  } catch (error) {
    return next(error);
  }
};
