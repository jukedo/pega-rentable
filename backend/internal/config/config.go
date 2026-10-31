// Package config resolves runtime configuration from the environment, with defaults
// chosen so that the prototype runs from a clean clone without any setup.
package config

import (
	"os"
	"path/filepath"
	"strconv"
)

// Config holds every runtime setting of the backend.
type Config struct {
	Port            string
	DatabasePath    string
	UploadDir       string
	MaxUploadBytes  int64
	AllowedOrigins  []string
	SeedOnFirstBoot bool
	SeedDataPath    string
}

// Load builds a Config from environment variables, falling back to prototype defaults.
func Load() Config {
	return Config{
		Port:            env("PR_PORT", "8099"),
		DatabasePath:    env("PR_DATABASE_PATH", filepath.Join("data", "pega-rentable.db")),
		UploadDir:       env("PR_UPLOAD_DIR", filepath.Join("data", "uploads")),
		MaxUploadBytes:  envInt("PR_MAX_UPLOAD_BYTES", 10<<20),
		AllowedOrigins:  []string{"*"}, // Prototype only: the SPA runs on a different port.
		SeedOnFirstBoot: env("PR_SEED", "true") == "true",
		SeedDataPath:    env("PR_SEED_DATA_PATH", filepath.Join("..", "docs", "source-data", "excel-baseline.json")),
	}
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func envInt(key string, fallback int64) int64 {
	if value := os.Getenv(key); value != "" {
		if parsed, err := strconv.ParseInt(value, 10, 64); err == nil {
			return parsed
		}
	}
	return fallback
}
