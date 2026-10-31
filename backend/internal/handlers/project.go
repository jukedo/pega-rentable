package handlers

import (
	"net/http"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
	"github.com/jukedo/pega-rentable/backend/internal/services"
)

// projectListItem enriches a project with the headline figures the owner wants to see
// without opening it: how big the contract is, how much has been spent, what is left.
type projectListItem struct {
	models.Project
	RecognizedIncome float64 `json:"recognizedIncome"`
	GrossSpend       float64 `json:"grossSpend"`
	GrossMargin      float64 `json:"grossMargin"`
	MarginPercent    float64 `json:"marginPercent"`
}

// ListProjects returns every project, optionally filtered by status.
func (h *Handler) ListProjects(c echo.Context) error {
	query := h.DB.Order("created_at desc")
	if status := c.QueryParam("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	var projects []models.Project
	if err := query.Find(&projects).Error; err != nil {
		return serverError(c, err)
	}

	items := make([]projectListItem, 0, len(projects))
	for _, project := range projects {
		summary, err := services.BuildProjectSummary(h.DB, project)
		if err != nil {
			return serverError(c, err)
		}
		items = append(items, projectListItem{
			Project:          project,
			RecognizedIncome: summary.RecognizedIncome,
			GrossSpend:       summary.GrossSpend,
			GrossMargin:      summary.GrossMargin,
			MarginPercent:    summary.MarginPercent,
		})
	}

	return c.JSON(http.StatusOK, items)
}

type projectInput struct {
	Name              string   `json:"name"`
	Code              string   `json:"code"`
	ClientName        string   `json:"clientName"`
	ContractNetAmount float64  `json:"contractNetAmount"`
	ContractVatAmount *float64 `json:"contractVatAmount"`
	FactoringDiscount float64  `json:"factoringDiscount"`
	PartnerCount      int      `json:"partnerCount"`
	StartDate         string   `json:"startDate"`
}

// CreateProject registers a new contract/obra.
func (h *Handler) CreateProject(c echo.Context) error {
	var input projectInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del proyecto.")
	}
	if strings.TrimSpace(input.Name) == "" {
		return badRequest(c, "El nombre del proyecto es obligatorio.")
	}
	if input.ContractNetAmount <= 0 {
		return badRequest(c, "El monto neto del contrato debe ser mayor que cero.")
	}

	var company models.Company
	if err := h.DB.First(&company).Error; err != nil {
		return serverError(c, err)
	}

	project := models.Project{
		CompanyID:         company.ID,
		Name:              strings.TrimSpace(input.Name),
		Code:              strings.ToUpper(strings.TrimSpace(input.Code)),
		ClientName:        strings.TrimSpace(input.ClientName),
		ContractNetAmount: input.ContractNetAmount,
		FactoringDiscount: input.FactoringDiscount,
		PartnerCount:      input.PartnerCount,
		Status:            models.ProjectStatusActive,
		StartDate:         parseOptionalDate(input.StartDate),
	}
	if project.PartnerCount <= 0 {
		project.PartnerCount = 2
	}

	// VAT is derived unless the user states otherwise, matching how the client reads
	// the contract value off the signed document.
	if input.ContractVatAmount != nil {
		project.ContractVatAmount = *input.ContractVatAmount
	} else {
		project.ContractVatAmount = money.Round(input.ContractNetAmount * money.VATRate)
	}

	if err := h.DB.Create(&project).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusCreated, project)
}

// GetProject returns a single project.
func (h *Handler) GetProject(c echo.Context) error {
	project, err := h.findProject(c)
	if err != nil {
		return err
	}
	return c.JSON(http.StatusOK, project)
}

// UpdateProject edits an existing project.
func (h *Handler) UpdateProject(c echo.Context) error {
	project, err := h.findProject(c)
	if err != nil {
		return err
	}

	var input projectInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del proyecto.")
	}

	project.Name = strings.TrimSpace(input.Name)
	project.Code = strings.ToUpper(strings.TrimSpace(input.Code))
	project.ClientName = strings.TrimSpace(input.ClientName)
	project.ContractNetAmount = input.ContractNetAmount
	project.FactoringDiscount = input.FactoringDiscount
	if input.PartnerCount > 0 {
		project.PartnerCount = input.PartnerCount
	}
	if input.ContractVatAmount != nil {
		project.ContractVatAmount = *input.ContractVatAmount
	} else {
		project.ContractVatAmount = money.Round(input.ContractNetAmount * money.VATRate)
	}
	if date := parseOptionalDate(input.StartDate); date != nil {
		project.StartDate = date
	}

	if err := h.DB.Save(project).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, project)
}

// CloseProject marks an obra as finished. Projects are closed, never deleted, so the
// financial history survives.
func (h *Handler) CloseProject(c echo.Context) error {
	project, err := h.findProject(c)
	if err != nil {
		return err
	}
	project.Status = models.ProjectStatusClosed
	if err := h.DB.Save(project).Error; err != nil {
		return serverError(c, err)
	}
	return c.JSON(http.StatusOK, project)
}

// GetProjectSummary returns the generated EERR for a project.
func (h *Handler) GetProjectSummary(c echo.Context) error {
	project, err := h.findProject(c)
	if err != nil {
		return err
	}
	summary, buildErr := services.BuildProjectSummary(h.DB, *project)
	if buildErr != nil {
		return serverError(c, buildErr)
	}
	return c.JSON(http.StatusOK, summary)
}

func (h *Handler) findProject(c echo.Context) (*models.Project, error) {
	id, err := paramID(c, "id")
	if err != nil {
		return nil, badRequest(c, "Identificador de proyecto inválido.")
	}
	var project models.Project
	if err := h.DB.First(&project, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return nil, notFound(c, "No encontramos ese proyecto.")
		}
		return nil, serverError(c, err)
	}
	return &project, nil
}

func parseOptionalDate(value string) *time.Time {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	parsed, err := time.Parse("2006-01-02", value)
	if err != nil {
		return nil
	}
	return &parsed
}
