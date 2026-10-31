// Package database owns the connection and the schema migration.
//
// v0 uses an embedded SQLite file through a pure-Go driver so the prototype runs with
// no installation step. Because access goes through GORM, moving to PostgreSQL in v1
// is a driver and connection-string change rather than a rewrite.
package database

import (
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"github.com/jukedo/pega-rentable/backend/internal/models"
)

// Open connects to the SQLite database, creating its directory if needed.
func Open(path string) (*gorm.DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, fmt.Errorf("create database directory: %w", err)
	}

	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{
		// "Record not found" is a normal control-flow outcome here (upserts, lookups),
		// so it is not worth logging.
		Logger: logger.New(log.New(os.Stdout, "", log.LstdFlags), logger.Config{
			LogLevel:                  logger.Warn,
			IgnoreRecordNotFoundError: true,
		}),
	})
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}
	return db, nil
}

// Migrate creates or updates the schema for every entity.
func Migrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&models.Company{},
		&models.PayerEntity{},
		&models.CostCategory{},
		&models.Project{},
		&models.Expense{},
		&models.Remuneration{},
		&models.Attachment{},
		&models.BudgetLine{},
	)
}
