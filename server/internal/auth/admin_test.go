package auth

import (
	"path/filepath"
	"testing"

	"bluehexagons.com/server/internal/config"
	"bluehexagons.com/server/internal/db"
)

func TestConfiguredAdminFollowsCurrentSettings(t *testing.T) {
	database, err := db.Open(filepath.Join(t.TempDir(), "admin.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer database.Close()
	const email = "editor@example.com"
	if _, err := database.Exec(`INSERT INTO users (id, email, password_hash, created_at) VALUES (1, ?, 'unused', 0)`, email); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{AdminEmails: map[string]struct{}{email: {}}}
	if err := EnsureConfiguredAdmins(t.Context(), database, cfg); err != nil {
		t.Fatal(err)
	}
	check := func(want bool) {
		t.Helper()
		got, err := UserIsAdmin(t.Context(), database, cfg, 1)
		if err != nil || got != want {
			t.Fatalf("admin = %t, %v, want %t", got, err, want)
		}
	}
	check(true)
	cfg.AdminEmails = nil
	check(false)
	if _, err := database.Exec(`UPDATE admin_users SET source = 'manual' WHERE user_id = 1`); err != nil {
		t.Fatal(err)
	}
	check(true)
}
