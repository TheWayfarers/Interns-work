
INSERT INTO categories (name)
VALUES
    ('Technology'),
    ('Education'),
    ('Sports')
ON CONFLICT (name) DO NOTHING;


INSERT INTO posts (category_id, title, body)
SELECT
    c.id,
    v.title,
    v.body
FROM (
    VALUES
        ('Technology', 'Introduction to Node.js', 'Node.js is a JavaScript runtime used for backend development.'),
        ('Technology', 'Learning PostgreSQL', 'PostgreSQL is a relational database management system.'),
        ('Education', 'Importance of SQL', 'SQL helps us communicate with relational databases.'),
        ('Sports', 'Cricket Updates', 'Cricket is a popular sport around the world.'),
        ('Education', 'Online Learning', 'Online learning makes education accessible.')
) AS v(category_name, title, body)
JOIN categories c ON c.name = v.category_name
WHERE NOT EXISTS (
    SELECT 1
    FROM posts p
    WHERE p.title = v.title
);
