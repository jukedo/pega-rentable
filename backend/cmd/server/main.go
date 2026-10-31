// Command server runs the Pega Rentable v0 API.
//
// On boot it opens the embedded database, migrates the schema and seeds the baseline
// dataset extracted from the client's workbook, so a fresh clone starts with real,
// verifiable numbers instead of an empty screen.
package main

import (
	"log"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"

	"github.com/jukedo/pega-rentable/backend/internal/config"
	"github.com/jukedo/pega-rentable/backend/internal/database"
	"github.com/jukedo/pega-rentable/backend/internal/handlers"
	"github.com/jukedo/pega-rentable/backend/internal/seed"
)

func main() {
	cfg := config.Load()

	db, err := database.Open(cfg.DatabasePath)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	if err := database.Migrate(db); err != nil {
		log.Fatalf("migrate: %v", err)
	}
	if cfg.SeedOnFirstBoot {
		if err := seed.Run(db, cfg.SeedDataPath); err != nil {
			log.Fatalf("seed: %v", err)
		}
	}

	handler := handlers.New(db, cfg.UploadDir, cfg.MaxUploadBytes)

	e := echo.New()
	e.HideBanner = true
	e.Use(middleware.Recover())
	e.Use(middleware.Logger())
	// Prototype only: the SPA is served by Vite on another port during development.
	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{AllowOrigins: cfg.AllowedOrigins}))

	api := e.Group("/api")
	api.GET("/health", handler.Health)

	api.GET("/cost-categories", handler.ListCostCategories)
	api.GET("/payer-entities", handler.ListPayerEntities)
	api.POST("/payer-entities", handler.CreatePayerEntity)

	api.GET("/projects", handler.ListProjects)
	api.POST("/projects", handler.CreateProject)
	api.GET("/projects/:id", handler.GetProject)
	api.PUT("/projects/:id", handler.UpdateProject)
	api.POST("/projects/:id/close", handler.CloseProject)
	api.GET("/projects/:id/summary", handler.GetProjectSummary)

	api.GET("/projects/:projectId/expenses", handler.ListExpenses)
	api.POST("/projects/:projectId/expenses", handler.CreateExpense)
	api.PUT("/expenses/:id", handler.UpdateExpense)
	api.DELETE("/expenses/:id", handler.DeleteExpense)

	api.GET("/projects/:projectId/remunerations", handler.ListRemunerations)
	api.POST("/projects/:projectId/remunerations", handler.CreateRemuneration)
	api.PUT("/remunerations/:id", handler.UpdateRemuneration)
	api.DELETE("/remunerations/:id", handler.DeleteRemuneration)

	api.GET("/projects/:projectId/budget-lines", handler.ListBudgetLines)
	api.POST("/projects/:projectId/budget-lines", handler.CreateBudgetLine)
	api.PUT("/budget-lines/:id", handler.UpdateBudgetLine)
	api.DELETE("/budget-lines/:id", handler.DeleteBudgetLine)

	api.POST("/attachments", handler.UploadAttachment)
	api.GET("/attachments/:id/file", handler.ServeAttachment)
	api.DELETE("/attachments/:id", handler.DeleteAttachment)

	log.Printf("Pega Rentable API listening on :%s", cfg.Port)
	if err := e.Start(":" + cfg.Port); err != nil {
		log.Fatalf("server: %v", err)
	}
}
