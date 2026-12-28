INSERT INTO categories (name) VALUES
  ('Technology'), ('Education'), ('News')
ON CONFLICT (name) DO NOTHING;

INSERT INTO tags (name) VALUES
  ('javascript'), ('postgresql'), ('react')
ON CONFLICT (name) DO NOTHING;
