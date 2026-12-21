
const express = require("express");
const router = express.Router();

const pool = require("../db");

// Get all categories
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, name FROM categories ORDER BY id"
        );

        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to fetch categories"
        });
    }
});

// Get posts belonging to a category
router.get("/:id/posts", async (req, res) => {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
            message: "Invalid category ID"
        });
    }

    try {
        const result = await pool.query(
            `SELECT
                posts.id,
                posts.title,
                posts.body,
                posts.created_at AS "createdAt",
                json_build_object(
                    'id', categories.id,
                    'name', categories.name
                ) AS category
            FROM posts
            JOIN categories
                ON posts.category_id = categories.id
            WHERE categories.id = $1
            ORDER BY posts.id`,
            [id]
        );

        const categoryCheck = await pool.query(
            "SELECT id FROM categories WHERE id = $1",
            [id]
        );

        if (categoryCheck.rows.length === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to fetch category posts"
        });
    }
});

module.exports = router;
