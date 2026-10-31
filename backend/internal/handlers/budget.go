package handlers

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
)

type budgetLineInput struct {
	Concept  string  `json:"concept"`
	Unit     string  `json:"unit"`
	UnitCost float64 `json:"unitCost"`
	Quantity float64 `json:"quantity"`
}

// ListBudgetLines returns the planned costs of a project.
func (h *Handler) ListBudgetLines(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	var lines []models.BudgetLine
	if err := h.DB.Where("project_id = ?", projectID).Order("id asc").Find(&lines).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, lines)
}

// CreateBudgetLine adds a planned cost.
func (h *Handler) CreateBudgetLine(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	var input budgetLineInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del presupuesto.")
	}
	if message := validateBudgetLine(input); message != "" {
		return badRequest(c, message)
	}

	line := models.BudgetLine{ProjectID: projectID}
	applyBudgetLineInput(&line, input)

	if err := h.DB.Create(&line).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusCreated, line)
}

// UpdateBudgetLine edits a planned cost.
func (h *Handler) UpdateBudgetLine(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de línea inválido.")
	}

	var line models.BudgetLine
	if err := h.DB.First(&line, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return notFound(c, "No encontramos esa línea de presupuesto.")
		}
		return serverError(c, err)
	}

	var input budgetLineInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del presupuesto.")
	}
	if message := validateBudgetLine(input); message != "" {
		return badRequest(c, message)
	}

	applyBudgetLineInput(&line, input)
	if err := h.DB.Save(&line).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, line)
}

// DeleteBudgetLine removes a planned cost.
func (h *Handler) DeleteBudgetLine(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de línea inválido.")
	}
	if err := h.DB.Delete(&models.BudgetLine{}, id).Error; err != nil {
		return serverError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

func validateBudgetLine(input budgetLineInput) string {
	if strings.TrimSpace(input.Concept) == "" {
		return "El concepto es obligatorio."
	}
	if input.UnitCost <= 0 {
		return "El costo unitario debe ser mayor que cero."
	}
	if input.Quantity <= 0 {
		return "La cantidad debe ser mayor que cero."
	}
	return ""
}

func applyBudgetLineInput(line *models.BudgetLine, input budgetLineInput) {
	line.Concept = strings.ToUpper(strings.TrimSpace(input.Concept))
	line.Unit = strings.TrimSpace(input.Unit)
	line.UnitCost = money.Round(input.UnitCost)
	line.Quantity = input.Quantity
	line.PlannedTotal = money.Round(input.UnitCost * input.Quantity)
}
