-- Passer fmorand@me.com en admin
UPDATE user_roles
SET role = 'admin'
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'fmorand@me.com'
);
