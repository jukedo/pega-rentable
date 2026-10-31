package handlers

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"

	"github.com/jukedo/pega-rentable/backend/internal/models"
)

// ListCostCategories returns the fixed v0 cost taxonomy.
func (h *Handler) ListCostCategories(c echo.Context) error {
	var categories []models.CostCategory
	if err := h.DB.Order("sort_order asc").Find(&categories).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, categories)
}

// ListPayerEntities returns the partners and related entities that can fund spend.
func (h *Handler) ListPayerEntities(c echo.Context) error {
	var entities []models.PayerEntity
	if err := h.DB.Order("name asc").Find(&entities).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, entities)
}

type payerEntityInput struct {
	Name      string `json:"name"`
	ShortCode string `json:"shortCode"`
	Kind      string `json:"kind"`
}

// CreatePayerEntity adds a new payer entity, which can happen at any time because
// occasional partners appear per obra (assumption A-006).
func (h *Handler) CreatePayerEntity(c echo.Context) error {
	var input payerEntityInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos enviados.")
	}
	if strings.TrimSpace(input.Name) == "" {
		return badRequest(c, "El nombre de la entidad pagadora es obligatorio.")
	}

	shortCode := strings.ToUpper(strings.TrimSpace(input.ShortCode))
	if shortCode == "" {
		shortCode = strings.ToUpper(strings.TrimSpace(input.Name))
	}
	kind := input.Kind
	if kind == "" {
		kind = "partner"
	}

	entity := models.PayerEntity{
		Name:      strings.TrimSpace(input.Name),
		ShortCode: shortCode,
		Kind:      kind,
		Active:    true,
	}
	if err := h.DB.Create(&entity).Error; err != nil {
		return badRequest(c, "Ya existe una entidad pagadora con ese código.")
	}

	// Keep the many-to-many link with the single v0 company populated, so the data is
	// already shaped for the multi-company v1.
	var company models.Company
	if err := h.DB.First(&company).Error; err == nil {
		_ = h.DB.Model(&company).Association("PayerEntities").Append(&entity)
	}

	return c.JSON(http.StatusCreated, entity)
}
