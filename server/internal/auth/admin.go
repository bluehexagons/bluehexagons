package auth

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"bluehexagons.com/server/internal/config"
)

func EnsureConfiguredAdmins(ctx context.Context, database *sql.DB, cfg config.Config) error {
	for _, email := range cfg.ConfiguredAdminEmails() {
		if err := grantConfiguredAdminEmail(ctx, database, email); err != nil {
			return err
		}
	}
	return nil
}

func UserIsAdmin(ctx context.Context, database *sql.DB, cfg config.Config, userID int64) (bool, error) {
	var source, email string
	err := database.QueryRowContext(ctx,
		`SELECT a.source, u.email FROM admin_users a JOIN users u ON u.id = a.user_id
		 WHERE a.user_id = ?`, userID).Scan(&source, &email)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	// Configuration changes take effect even for sessions created before restart.
	return source == "manual" || (source == "configured" && cfg.IsAdminEmail(email)), nil
}

func grantConfiguredAdminEmail(ctx context.Context, database *sql.DB, email string) error {
	var userID int64
	err := database.QueryRowContext(ctx, `SELECT id FROM users WHERE email = ?`, email).Scan(&userID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	return grantConfiguredAdmin(ctx, database, userID, email)
}

func grantConfiguredAdmin(ctx context.Context, database *sql.DB, userID int64, email string) error {
	_, err := database.ExecContext(ctx,
		`INSERT INTO admin_users (user_id, email, source, granted_at)
		 VALUES (?, ?, 'configured', ?)
		 ON CONFLICT(user_id) DO UPDATE SET
		 email = excluded.email`,
		userID, email, time.Now().Unix())
	return err
}
