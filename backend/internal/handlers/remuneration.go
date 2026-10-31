package handlers

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
)

type remunerationInput struct {
	PaymentDate   string  `json:"paymentDate"`
	PayerEntityID uint    `json:"payerEntityId"`
	WorkerName    string  `json:"workerName"`
	Amount        float64 `json:"amount"`
	Description   string  `json:"description"`
	PaymentStatus string  `json:"paymentStatus"`
	PaymentMethod string  `json:"paymentMethod"`
	Notes         string  `json:"notes"`
}

// ListRemunerations returns a project's informal worker payments.
func (h *Handler) ListRemunerations(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	query := h.DB.Where("project_id = ?", projectID).
		Preload("PayerEntity").
		Order("payment_date desc, id desc")

	if value := c.QueryParam("payerEntityId"); value != "" {
		query = query.Where("payer_entity_id = ?", value)
	}
	if value := c.QueryParam("paymentStatus"); value != "" {
		query = query.Where("payment_status = ?", strings.ToUpper(value))
	}

	var remunerations []models.Remuneration
	if err := query.Find(&remunerations).Error; err != nil {
		return serverError(c, err)
	}

	for i := range remunerations {
		remunerations[i].Attachments = h.loadAttachments(models.OwnerTypeRemuneration, remunerations[i].ID)
	}

	return c.JSON(http.StatusOK, remunerations)
}

// CreateRemuneration records a payment to a worker. No document type and no VAT are
// accepted here: a worker payment is not a purchase, and conflating the two is exactly
// what the spreadsheet is forced to do today.
func (h *Handler) CreateRemuneration(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	var input remunerationInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos de la remuneración.")
	}
	if message := validateRemuneration(input); message != "" {
		return badRequest(c, message)
	}

	remuneration := models.Remuneration{ProjectID: projectID}
	applyRemunerationInput(&remuneration, input)

	if err := h.DB.Create(&remuneration).Error; err != nil {
		return serverError(c, err)
	}
	h.DB.Preload("PayerEntity").First(&remuneration, remuneration.ID)
	return c.JSON(http.StatusCreated, remuneration)
}

// UpdateRemuneration edits a worker payment.
func (h *Handler) UpdateRemuneration(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de remuneración inválido.")
	}

	var remuneration models.Remuneration
	if err := h.DB.First(&remuneration, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return notFound(c, "No encontramos esa remuneración.")
		}
		return serverError(c, err)
	}

	var input remunerationInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos de la remuneración.")
	}
	if message := validateRemuneration(input); message != "" {
		return badRequest(c, message)
	}

	applyRemunerationInput(&remuneration, input)
	if err := h.DB.Save(&remuneration).Error; err != nil {
		return serverError(c, err)
	}
	h.DB.Preload("PayerEntity").First(&remuneration, remuneration.ID)
	return c.JSON(http.StatusOK, remuneration)
}

// DeleteRemuneration removes a worker payment and its attachments.
func (h *Handler) DeleteRemuneration(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de remuneración inválido.")
	}
	if err := h.DB.Delete(&models.Remuneration{}, id).Error; err != nil {
		return serverError(c, err)
	}
	h.deleteAttachmentsOf(models.OwnerTypeRemuneration, id)
	return c.NoContent(http.StatusNoContent)
}

func validateRemuneration(input remunerationInput) string {
	if input.PaymentDate == "" {
		return "La fecha del pago es obligatoria."
	}
	if input.PayerEntityID == 0 {
		return "Indica quién pagó esta remuneración."
	}
	if strings.TrimSpace(input.WorkerName) == "" {
		return "Indica a quién se le pagó."
	}
	if input.Amount <= 0 {
		return "El monto debe ser mayor que cero."
	}
	return ""
}

func applyRemunerationInput(remuneration *models.Remuneration, input remunerationInput) {
	remuneration.PaymentDate = parseDateOrNow(input.PaymentDate)
	remuneration.PayerEntityID = input.PayerEntityID
	remuneration.WorkerName = strings.ToUpper(strings.TrimSpace(input.WorkerName))
	remuneration.Amount = money.Round(input.Amount)
	remuneration.Description = strings.TrimSpace(input.Description)
	remuneration.PaymentMethod = strings.TrimSpace(input.PaymentMethod)
	remuneration.Notes = strings.TrimSpace(input.Notes)

	status := strings.ToUpper(strings.TrimSpace(input.PaymentStatus))
	if status != models.PaymentStatusPending {
		status = models.PaymentStatusPaid
	}
	remuneration.PaymentStatus = status
}
