# SIP TEA — Safe Admin Password Reset

The API does not expose an unauthenticated password-reset endpoint. Reset an existing local admin from the server command line only.

1. Open `server/.env` and set `MONGODB_URI` to the database used by this installation.
2. Set `ADMIN_RESET_USERNAME` to the existing admin username.
3. Set `ADMIN_RESET_PASSWORD` to a new unique password with at least 12 characters. Do not share it or commit `.env`.
4. From the project root run:

```bash
npm run admin:reset
```

5. Remove `ADMIN_RESET_USERNAME` and `ADMIN_RESET_PASSWORD` from `.env` after the reset.
6. Restart the server and sign in at `/admin/login`.

The reset command changes only the password hash for the matching admin account. It does not delete or recreate the database, products, offers, categories, settings or orders. If the username does not exist, it exits with an error rather than creating another account.
