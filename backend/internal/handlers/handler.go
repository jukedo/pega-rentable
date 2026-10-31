// Package handlers exposes the HTTP API. Handlers stay thin: they validate input,
// delegate to the models or services, and shape the response.
package handlers

import (
	"net/http"
	"strconv"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

// Handler carries the dependencies shared by every endpoint.
type Handler struct {
	DB             *gorm.DB
	UploadDir      string
	MaxUploadBytes int64
}

// New builds a Handler.
func New(db *gorm.DB, uploadDir string, maxUploadBytes int64) *Handler {
	return &Handler{DB: db, UploadDir: uploadDir, MaxUploadBytes: maxUploadBytes}
}

// errorResponse is the single error shape the API returns. Messages are in Spanish
// because they are shown directly to Chilean users.
type errorResponse struct {
	Error string `json:"error"`
}

func badRequest(c echo.Context, message string) error {
	return c.JSON(http.StatusBadRequest, errorResponse{Error: message})
}

func notFound(c echo.Context, message string) error {
	return c.JSON(http.StatusNotFound, errorResponse{Error: message})
}

func serverError(c echo.Context, err error) error {
	return c.JSON(http.StatusInternalServerError, errorResponse{Error: err.Error()})
}

// paramID reads a numeric path parameter.
func paramID(c echo.Context, name string) (uint, error) {
	value, err := strconv.ParseUint(c.Param(name), 10, 64)
	if err != nil {
		return 0, err
	}
	return uint(value), nil
}

// Health reports that the API is up.
func (h *Handler) Health(c echo.Context) error {
	return c.JSON(http.StatusOK, map[string]string{"status": "ok", "version": "v0"})
}
