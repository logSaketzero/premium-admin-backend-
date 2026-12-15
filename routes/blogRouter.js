// routes/blogRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const blogController = require("../controllers/blogController");

router.use(protect);

router.get("/blog-list", blogController.getAllBlogs);

router.delete("/delete-blog/:id", blogController.deleteBlog);

module.exports = router;