
const express = require("express");
const router = express.Router();

const pool = require("../db");

// Get all posts with category
router.get("/", async (req, res) => {
    try {
        const { categoryId } = req.query;

        let query = `
            SELECT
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
        `;

        const values = [];

        if (categoryId !== undefined) {
            if (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0) {
                return res.status(400).json({
                    message: "Invalid category ID"
                });
            }

            query += " WHERE posts.category_id = $1";
            values.push(categoryId);
        }

        query += " ORDER BY posts.id";

        const result = await pool.query(query, values);

        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch posts"
        });
    }
});

// Get one post by ID
router.get("/:id", async (req, res) => {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
            message: "Invalid post ID"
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
            WHERE posts.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch post"
        });
    }
});

// Create a new post
router.post("/", async (req, res) => {
    const { title, body, categoryId } = req.body;

    if (
        typeof title !== "string" || !title.trim() ||
        typeof body !== "string" || !body.trim() ||
        categoryId === undefined || categoryId === null ||
        categoryId === ""
    ) {
        return res.status(400).json({
            message: "Title, body and categoryId are required"
        });
    }

    if (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0) {
        return res.status(400).json({
            message: "Invalid categoryId"
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO posts (title, body, category_id)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [title.trim(), body.trim(), categoryId]
        );

        const newPost = await pool.query(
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
            WHERE posts.id = $1`,
            [result.rows[0].id]
        );

        res.status(201).json(newPost.rows[0]);
    } catch (error) {
        console.error(error);

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Category does not exist"
            });
        }

        res.status(500).json({
            message: "Failed to create post"
        });
    }
});

// Update a post
router.put("/:id", async (req, res) => {
    const { id } = req.params;
    const { title, body, categoryId } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
            message: "Invalid post ID"
        });
    }

    if (
        typeof title !== "string" || !title.trim() ||
        typeof body !== "string" || !body.trim() ||
        categoryId === undefined || categoryId === null ||
        categoryId === ""
    ) {
        return res.status(400).json({
            message: "Title, body and categoryId are required"
        });
    }

    if (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0) {
        return res.status(400).json({
            message: "Invalid categoryId"
        });
    }

    try {
        const result = await pool.query(
            `UPDATE posts
             SET title = $1, body = $2, category_id = $3
             WHERE id = $4
             RETURNING id`,
            [title.trim(), body.trim(), categoryId, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        const updatedPost = await pool.query(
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
            WHERE posts.id = $1`,
            [id]
        );

        res.status(200).json(updatedPost.rows[0]);
    } catch (error) {
        console.error(error);

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Category does not exist"
            });
        }

        res.status(500).json({
            message: "Failed to update post"
        });
    }
});

// Delete a post
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
            message: "Invalid post ID"
        });
    }

    try {
        const result = await pool.query(
            "DELETE FROM posts WHERE id = $1 RETURNING id",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        res.status(204).send();
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to delete post"
        });
    }
});

module.exports = router;
