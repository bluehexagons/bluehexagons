package main

import (
	"context"
	"database/sql"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"bluehexagons.com/server/internal/config"
	"bluehexagons.com/server/internal/db"
	"bluehexagons.com/server/internal/payment"
)

type checkoutResult struct {
	cancel  context.CancelFunc
	session *payment.CheckoutSession
	err     error
}

func (g checkoutResult) Configured() bool { return true }
func (g checkoutResult) CreateCheckoutSession(context.Context, payment.CheckoutParams) (*payment.CheckoutSession, error) {
	g.cancel() // The browser disconnected while the gateway was responding.
	return g.session, g.err
}

func TestCheckoutAfterDisconnect(t *testing.T) {
	for _, tc := range []struct {
		name              string
		session           *payment.CheckoutSession
		err               error
		code              int
		status, sessionID string
	}{
		{"gateway error", nil, errors.New("gateway failed"), 502, "cancelled", ""},
		{"missing ID", &payment.CheckoutSession{URL: "https://stripe.test/c"}, nil, 502, "cancelled", ""},
		{"success", &payment.CheckoutSession{ID: "cs_1", URL: "https://stripe.test/c"}, nil, 200, "pending", "cs_1"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			database, err := db.Open(filepath.Join(t.TempDir(), "checkout.db"))
			if err != nil {
				t.Fatal(err)
			}
			defer database.Close()
			_, err = database.Exec(`
				INSERT INTO users (id, email, password_hash, created_at) VALUES (1, 'buyer@example.com', 'unused', 0);
				INSERT INTO products (id, sku, name, price_cents) VALUES (1, 'p1', 'Key', 123);
				INSERT INTO product_keys (product_id, key_text, created_at) VALUES (1, 'one', 0);
				INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES ('fixture', 1, 0, ?)`,
				time.Now().Add(time.Hour).Unix())
			if err != nil {
				t.Fatal(err)
			}

			ctx, cancel := context.WithCancel(t.Context())
			defer cancel()
			cfg := config.Config{FrontendOrigin: "https://front.test"}
			router := newRouter(database, cfg, slog.New(slog.NewTextHandler(io.Discard, nil)), checkoutResult{cancel, tc.session, tc.err})
			req := httptest.NewRequestWithContext(ctx, http.MethodPost, "/api/checkout",
				strings.NewReader(`{"items":[{"product_id":1,"quantity":1}]}`))
			req.Header.Set("Origin", cfg.FrontendOrigin)
			req.Header.Set("Content-Type", "application/json")
			req.AddCookie(&http.Cookie{Name: "bx_session", Value: "fixture"})
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			var status string
			var id sql.NullString
			if err := database.QueryRow(`SELECT status, stripe_session_id FROM orders`).Scan(&status, &id); err != nil {
				t.Fatal(err)
			}
			if rec.Code != tc.code || status != tc.status || id.String != tc.sessionID {
				t.Fatalf("got response %d, order %q, session %q", rec.Code, status, id.String)
			}
		})
	}
}
