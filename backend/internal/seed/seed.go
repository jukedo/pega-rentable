// Package seed imports the baseline dataset extracted from the client's real workbook
// so the prototype is never demoed empty and its figures can be checked against the
// original spreadsheet.
package seed

import (
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"time"

	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
)

// flexibleString accepts either a JSON string or a JSON number, because the source
// spreadsheet stores folios and tax ids inconsistently: some cells are typed as text,
// others as numbers.
type flexibleString string

func (f *flexibleString) UnmarshalJSON(data []byte) error {
	var asString string
	if err := json.Unmarshal(data, &asString); err == nil {
		*f = flexibleString(asString)
		return nil
	}

	var asNumber json.Number
	if err := json.Unmarshal(data, &asNumber); err != nil {
		return err
	}
	*f = flexibleString(asNumber.String())
	return nil
}

func (f *flexibleString) String() string {
	if f == nil {
		return ""
	}
	return string(*f)
}

// baselineFile mirrors docs/source-data/excel-baseline.json.
type baselineFile struct {
	Project struct {
		Name              string  `json:"name"`
		Code              string  `json:"code"`
		Client            string  `json:"client"`
		ContractNetAmount float64 `json:"contractNetAmount"`
		ContractVatAmount float64 `json:"contractVatAmount"`
		FactoringDiscount float64 `json:"factoringDiscount"`
		PartnerCount      int     `json:"partnerCount"`
	} `json:"project"`
	PayerEntities []string `json:"payerEntities"`
	Expenses      []struct {
		Date          string          `json:"date"`
		Supplier      string          `json:"supplier"`
		TaxID         *flexibleString `json:"taxId"`
		Folio         *flexibleString `json:"folio"`
		DocumentType  string          `json:"documentType"`
		Detail        string          `json:"detail"`
		Category      string          `json:"category"`
		NetAmount     float64         `json:"netAmount"`
		VatAmount     float64         `json:"vatAmount"`
		TotalAmount   float64         `json:"totalAmount"`
		Status        string          `json:"status"`
		PayerEntity   string          `json:"payerEntity"`
		PaymentMethod *string         `json:"paymentMethod"`
		Notes         *string         `json:"notes"`
	} `json:"expenses"`
	BudgetLines []struct {
		Concept      string  `json:"concept"`
		UnitCost     float64 `json:"unitCost"`
		Unit         string  `json:"unit"`
		Quantity     float64 `json:"quantity"`
		PlannedTotal float64 `json:"plannedTotal"`
	} `json:"budgetLines"`
}

// defaultCategories is the fixed v0 taxonomy (assumption A-001). The two unused ones
// are included because the client declares them in the spreadsheet summary even though
// this particular contract never spent against them.
var defaultCategories = []models.CostCategory{
	{Code: models.CategoryRemuneration, Name: "Remuneraciones", SortOrder: 1},
	{Code: models.CategoryMaterials, Name: "Materiales", SortOrder: 2},
	{Code: models.CategoryEquipment, Name: "Equipos", SortOrder: 3},
	{Code: models.CategorySubcontract, Name: "Subcontrato", SortOrder: 4},
	{Code: models.CategoryOverhead, Name: "Gastos Generales", SortOrder: 5},
	{Code: models.CategoryPerDiem, Name: "Viáticos", SortOrder: 6},
}

// Run imports the baseline dataset. It is idempotent: if a company already exists the
// import is skipped, so restarting the server never duplicates data.
func Run(db *gorm.DB, dataPath string) error {
	if err := ensureCategories(db); err != nil {
		return err
	}

	var companyCount int64
	if err := db.Model(&models.Company{}).Count(&companyCount).Error; err != nil {
		return err
	}
	if companyCount > 0 {
		return nil
	}

	raw, err := os.ReadFile(dataPath)
	if err != nil {
		// Without the baseline file the prototype still runs; it just starts empty.
		return ensureFallbackCompany(db)
	}

	var baseline baselineFile
	if err := json.Unmarshal(raw, &baseline); err != nil {
		return fmt.Errorf("parse baseline dataset: %w", err)
	}

	company := models.Company{Name: "Constructora Demo", TaxID: ""}
	if err := db.Create(&company).Error; err != nil {
		return err
	}

	payersByCode, err := createPayerEntities(db, company, baseline.PayerEntities)
	if err != nil {
		return err
	}

	categoriesByCode, err := loadCategories(db)
	if err != nil {
		return err
	}

	project := models.Project{
		CompanyID:         company.ID,
		Name:              baseline.Project.Name,
		Code:              baseline.Project.Code,
		ClientName:        baseline.Project.Client,
		ContractNetAmount: baseline.Project.ContractNetAmount,
		ContractVatAmount: baseline.Project.ContractVatAmount,
		FactoringDiscount: baseline.Project.FactoringDiscount,
		PartnerCount:      baseline.Project.PartnerCount,
		Status:            models.ProjectStatusActive,
	}
	if project.PartnerCount == 0 {
		project.PartnerCount = 2
	}
	if err := db.Create(&project).Error; err != nil {
		return err
	}

	for _, row := range baseline.Expenses {
		date := parseDate(row.Date)
		payer, ok := payersByCode[strings.ToUpper(row.PayerEntity)]
		if !ok {
			continue
		}
		status := models.PaymentStatusPaid
		if strings.Contains(strings.ToUpper(row.Status), "PAGAR") {
			status = models.PaymentStatusPending
		}

		// Assumption A-007: rows categorized REM are informal worker payments recorded as
		// boletas only because the spreadsheet has nowhere else to put them. They become
		// Remuneraciones here. Other rows from the same "supplier" stay real boletas,
		// because the discriminator is the category, not the supplier.
		if row.Category == models.CategoryRemuneration {
			remuneration := models.Remuneration{
				ProjectID:     project.ID,
				PayerEntityID: payer.ID,
				PaymentDate:   date,
				WorkerName:    parseWorkerName(row.Detail),
				Amount:        row.TotalAmount,
				Description:   row.Detail,
				PaymentStatus: status,
				PaymentMethod: deref(row.PaymentMethod),
				Notes:         deref(row.Notes),
			}
			if err := db.Create(&remuneration).Error; err != nil {
				return err
			}
			continue
		}

		category, ok := categoriesByCode[row.Category]
		if !ok {
			category = categoriesByCode[models.CategoryOverhead]
		}

		expense := models.Expense{
			ProjectID:      project.ID,
			CostCategoryID: category.ID,
			PayerEntityID:  payer.ID,
			ExpenseDate:    date,
			Supplier:       row.Supplier,
			SupplierTaxID:  row.TaxID.String(),
			DocumentType:   normalizeDocumentType(row.DocumentType),
			DocumentNumber: row.Folio.String(),
			Description:    row.Detail,
			NetAmount:      row.NetAmount,
			VatAmount:      row.VatAmount,
			TotalAmount:    row.TotalAmount,
			PaymentStatus:  status,
			PaymentMethod:  deref(row.PaymentMethod),
			Notes:          deref(row.Notes),
		}
		if err := db.Create(&expense).Error; err != nil {
			return err
		}
	}

	for _, line := range baseline.BudgetLines {
		budgetLine := models.BudgetLine{
			ProjectID:    project.ID,
			Concept:      line.Concept,
			Unit:         line.Unit,
			UnitCost:     line.UnitCost,
			Quantity:     line.Quantity,
			PlannedTotal: line.PlannedTotal,
		}
		if err := db.Create(&budgetLine).Error; err != nil {
			return err
		}
	}

	return nil
}

func ensureCategories(db *gorm.DB) error {
	for _, category := range defaultCategories {
		var existing models.CostCategory
		err := db.Where("code = ?", category.Code).First(&existing).Error
		if err == gorm.ErrRecordNotFound {
			if err := db.Create(&category).Error; err != nil {
				return err
			}
			continue
		}
		if err != nil {
			return err
		}
	}
	return nil
}

func ensureFallbackCompany(db *gorm.DB) error {
	company := models.Company{Name: "Mi Constructora"}
	return db.Create(&company).Error
}

func createPayerEntities(db *gorm.DB, company models.Company, names []string) (map[string]models.PayerEntity, error) {
	result := map[string]models.PayerEntity{}
	for _, name := range names {
		entity := models.PayerEntity{
			Name:      name,
			ShortCode: strings.ToUpper(name),
			Kind:      "partner",
			Active:    true,
		}
		if err := db.Create(&entity).Error; err != nil {
			return nil, err
		}
		if err := db.Model(&company).Association("PayerEntities").Append(&entity); err != nil {
			return nil, err
		}
		result[entity.ShortCode] = entity
	}
	return result, nil
}

func loadCategories(db *gorm.DB) (map[string]models.CostCategory, error) {
	var categories []models.CostCategory
	if err := db.Find(&categories).Error; err != nil {
		return nil, err
	}
	result := map[string]models.CostCategory{}
	for _, category := range categories {
		result[category.Code] = category
	}
	return result, nil
}

// parseWorkerName extracts the person being paid from the spreadsheet's free-text
// detail, which follows a small number of recurring shapes: "PAGO WILSON",
// "SUELDOS SOLDADOR", "ADELANTO SOLDADOR". When no prefix matches, the detail itself
// is the best available label.
func parseWorkerName(detail string) string {
	cleaned := strings.TrimSpace(strings.ToUpper(detail))
	for _, prefix := range []string{"PAGO ", "SUELDOS ", "SUELDO ", "ADELANTO ", "ANTICIPO "} {
		if strings.HasPrefix(cleaned, prefix) {
			return strings.TrimSpace(strings.TrimPrefix(cleaned, prefix))
		}
	}
	if cleaned == "" {
		return "TRABAJADOR"
	}
	return cleaned
}

func normalizeDocumentType(value string) string {
	normalized := strings.ToUpper(strings.TrimSpace(value))
	if money.IsValidDocumentType(normalized) {
		return normalized
	}
	return money.DocumentTypeBoleta
}

func parseDate(value string) time.Time {
	parsed, err := time.Parse("2006-01-02", value)
	if err != nil {
		return time.Now()
	}
	return parsed
}

func deref(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}
