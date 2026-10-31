package handlers

import (
	"net/http"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
)

type expenseInput struct {
	ExpenseDate    string   `json:"expenseDate"`
	CostCategoryID uint     `json:"costCategoryId"`
	PayerEntityID  uint     `json:"payerEntityId"`
	DocumentType   string   `json:"documentType"`
	Supplier       string   `json:"supplier"`
	SupplierTaxID  string   `json:"supplierTaxId"`
	DocumentNumber string   `json:"documentNumber"`
	Description    string   `json:"description"`
	NetAmount      float64  `json:"netAmount"`
	VatAmount      *float64 `json:"vatAmount"`
	PaymentStatus  string   `json:"paymentStatus"`
	PaymentMethod  string   `json:"paymentMethod"`
	Notes          string   `json:"notes"`
}

// ListExpenses returns a project's expenses with optional filters.
func (h *Handler) ListExpenses(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	query := h.DB.Where("project_id = ?", projectID).
		Preload("CostCategory").
		Preload("PayerEntity").
		Order("expense_date desc, id desc")

	if value := c.QueryParam("categoryId"); value != "" {
		query = query.Where("cost_category_id = ?", value)
	}
	if value := c.QueryParam("payerEntityId"); value != "" {
		query = query.Where("payer_entity_id = ?", value)
	}
	if value := c.QueryParam("documentType"); value != "" {
		query = query.Where("document_type = ?", strings.ToUpper(value))
	}
	if value := c.QueryParam("paymentStatus"); value != "" {
		query = query.Where("payment_status = ?", strings.ToUpper(value))
	}

	var expenses []models.Expense
	if err := query.Find(&expenses).Error; err != nil {
		return serverError(c, err)
	}

	for i := range expenses {
		expenses[i].Attachments = h.loadAttachments(models.OwnerTypeExpense, expenses[i].ID)
	}

	return c.JSON(http.StatusOK, expenses)
}

// CreateExpense records a purchase against a project. Only five fields are required,
// because capture speed is what makes the product better than the spreadsheet.
func (h *Handler) CreateExpense(c echo.Context) error {
	projectID, err := paramID(c, "projectId")
	if err != nil {
		return badRequest(c, "Identificador de proyecto inválido.")
	}

	var input expenseInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del gasto.")
	}
	if message := validateExpense(input); message != "" {
		return badRequest(c, message)
	}

	expense := models.Expense{ProjectID: projectID}
	applyExpenseInput(&expense, input)

	if err := h.DB.Create(&expense).Error; err != nil {
		return serverError(c, err)
	}
	h.DB.Preload("CostCategory").Preload("PayerEntity").First(&expense, expense.ID)
	return c.JSON(http.StatusCreated, expense)
}

// UpdateExpense edits a previously recorded expense.
func (h *Handler) UpdateExpense(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de gasto inválido.")
	}

	var expense models.Expense
	if err := h.DB.First(&expense, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return notFound(c, "No encontramos ese gasto.")
		}
		return serverError(c, err)
	}

	var input expenseInput
	if err := c.Bind(&input); err != nil {
		return badRequest(c, "No pudimos leer los datos del gasto.")
	}
	if message := validateExpense(input); message != "" {
		return badRequest(c, message)
	}

	applyExpenseInput(&expense, input)
	if err := h.DB.Save(&expense).Error; err != nil {
		return serverError(c, err)
	}
	h.DB.Preload("CostCategory").Preload("PayerEntity").First(&expense, expense.ID)
	return c.JSON(http.StatusOK, expense)
}

// DeleteExpense removes an expense and its attachments.
func (h *Handler) DeleteExpense(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de gasto inválido.")
	}
	if err := h.DB.Delete(&models.Expense{}, id).Error; err != nil {
		return serverError(c, err)
	}
	h.deleteAttachmentsOf(models.OwnerTypeExpense, id)
	return c.NoContent(http.StatusNoContent)
}

func validateExpense(input expenseInput) string {
	if input.ExpenseDate == "" {
		return "La fecha del gasto es obligatoria."
	}
	if input.CostCategoryID == 0 {
		return "Selecciona una categoría de costo."
	}
	if input.PayerEntityID == 0 {
		return "Indica quién pagó este gasto."
	}
	if !money.IsValidDocumentType(strings.ToUpper(input.DocumentType)) {
		return "El tipo de documento debe ser FACTURA o BOLETA."
	}
	if input.NetAmount <= 0 {
		return "El monto neto debe ser mayor que cero."
	}
	return ""
}

func applyExpenseInput(expense *models.Expense, input expenseInput) {
	documentType := strings.ToUpper(strings.TrimSpace(input.DocumentType))

	expense.ExpenseDate = parseDateOrNow(input.ExpenseDate)
	expense.CostCategoryID = input.CostCategoryID
	expense.PayerEntityID = input.PayerEntityID
	expense.DocumentType = documentType
	expense.Supplier = strings.TrimSpace(input.Supplier)
	expense.SupplierTaxID = strings.TrimSpace(input.SupplierTaxID)
	expense.DocumentNumber = strings.TrimSpace(input.DocumentNumber)
	expense.Description = strings.TrimSpace(input.Description)
	expense.NetAmount = money.Round(input.NetAmount)
	expense.PaymentMethod = strings.TrimSpace(input.PaymentMethod)
	expense.Notes = strings.TrimSpace(input.Notes)

	// VAT is derived from the document type, but always overridable: suppliers round
	// differently and the stored figures must match the paper the user is holding.
	if input.VatAmount != nil {
		expense.VatAmount = money.Round(*input.VatAmount)
	} else {
		expense.VatAmount = money.DeriveVAT(expense.NetAmount, documentType)
	}
	expense.TotalAmount = money.Round(expense.NetAmount + expense.VatAmount)

	status := strings.ToUpper(strings.TrimSpace(input.PaymentStatus))
	if status != models.PaymentStatusPending {
		status = models.PaymentStatusPaid
	}
	expense.PaymentStatus = status
}

func parseDateOrNow(value string) time.Time {
	parsed, err := time.Parse("2006-01-02", value)
	if err != nil {
		return time.Now()
	}
	return parsed
}
