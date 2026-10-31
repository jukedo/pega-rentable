// Package models defines the persistent entities of Pega Rentable.
//
// The shape already anticipates the multi-tenant v1: projects hang off a company and
// payer entities relate to companies many-to-many, even though v0 seeds a single
// company and runs without authentication.
package models

import "time"

// Payment statuses shared by expenses and remunerations.
const (
	PaymentStatusPaid    = "PAGADO"
	PaymentStatusPending = "POR_PAGAR"
)

// Project statuses.
const (
	ProjectStatusActive = "active"
	ProjectStatusClosed = "closed"
)

// Attachment owner types.
const (
	OwnerTypeExpense      = "expense"
	OwnerTypeRemuneration = "remuneration"
)

// Cost category codes used by the seeded taxonomy. Assumption A-001 fixes this list
// for v0; per-company categories are v1 work.
const (
	CategoryRemuneration = "REM"
	CategoryMaterials    = "MAT"
	CategoryEquipment    = "EQUI"
	CategorySubcontract  = "S/C"
	CategoryOverhead     = "GG"
	CategoryPerDiem      = "VIATICOS"
)

// Base carries the fields every entity shares.
type Base struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// Company is the construction business. v0 seeds exactly one.
type Company struct {
	Base
	Name          string        `gorm:"not null" json:"name"`
	TaxID         string        `json:"taxId"`
	PayerEntities []PayerEntity `gorm:"many2many:company_payer_entities;" json:"payerEntities,omitempty"`
}

// PayerEntity is a partner or related entity that actually funds spend.
// In a pyme constructora there is no company credit card: partners pay out of pocket
// and reconcile later, so every peso records who funded it.
type PayerEntity struct {
	Base
	Name      string `gorm:"not null" json:"name"`
	ShortCode string `gorm:"uniqueIndex;not null" json:"shortCode"`
	Kind      string `gorm:"default:partner" json:"kind"`
	Active    bool   `gorm:"default:true" json:"active"`
}

// CostCategory tags spend for the financial summary breakdown.
type CostCategory struct {
	Base
	Code      string `gorm:"uniqueIndex;not null" json:"code"`
	Name      string `gorm:"not null" json:"name"`
	SortOrder int    `json:"sortOrder"`
}

// Project is one signed contract ("obra"), which is also the cost centre.
type Project struct {
	Base
	CompanyID         uint       `gorm:"index;not null" json:"companyId"`
	Name              string     `gorm:"not null" json:"name"`
	Code              string     `json:"code"`
	ClientName        string     `json:"clientName"`
	ContractNetAmount float64    `json:"contractNetAmount"`
	ContractVatAmount float64    `json:"contractVatAmount"`
	FactoringDiscount float64    `json:"factoringDiscount"`
	PartnerCount      int        `gorm:"default:2" json:"partnerCount"`
	StartDate         *time.Time `json:"startDate"`
	Status            string     `gorm:"default:active" json:"status"`
}

// RecognizedIncome is the income the project can actually book: the gross contract
// value less the factoring discount the client applies in the spreadsheet (A-002).
func (p Project) RecognizedIncome() float64 {
	return p.ContractNetAmount + p.ContractVatAmount - p.FactoringDiscount
}

// Expense is an invoiced or receipted purchase. It never holds a worker payment.
type Expense struct {
	Base
	ProjectID      uint      `gorm:"index;not null" json:"projectId"`
	CostCategoryID uint      `gorm:"index;not null" json:"costCategoryId"`
	PayerEntityID  uint      `gorm:"index;not null" json:"payerEntityId"`
	ExpenseDate    time.Time `gorm:"not null" json:"expenseDate"`
	Supplier       string    `json:"supplier"`
	SupplierTaxID  string    `json:"supplierTaxId"`
	DocumentType   string    `gorm:"not null" json:"documentType"`
	DocumentNumber string    `json:"documentNumber"`
	Description    string    `json:"description"`
	NetAmount      float64   `gorm:"not null" json:"netAmount"`
	VatAmount      float64   `json:"vatAmount"`
	TotalAmount    float64   `json:"totalAmount"`
	PaymentStatus  string    `gorm:"default:PAGADO" json:"paymentStatus"`
	PaymentMethod  string    `json:"paymentMethod"`
	Notes          string    `json:"notes"`

	CostCategory *CostCategory `gorm:"foreignKey:CostCategoryID" json:"costCategory,omitempty"`
	PayerEntity  *PayerEntity  `gorm:"foreignKey:PayerEntityID" json:"payerEntity,omitempty"`
	Attachments  []Attachment  `gorm:"-" json:"attachments"`
}

// Remuneration is an informal worker payment ("pagarle al viejo"): a bank transfer to a
// named person with no tax document and no VAT. It is a first-class record type
// precisely so it is never filed as a boleta, which is what the spreadsheet is forced
// to do today.
type Remuneration struct {
	Base
	ProjectID     uint      `gorm:"index;not null" json:"projectId"`
	PayerEntityID uint      `gorm:"index;not null" json:"payerEntityId"`
	PaymentDate   time.Time `gorm:"not null" json:"paymentDate"`
	WorkerName    string    `gorm:"not null" json:"workerName"`
	Amount        float64   `gorm:"not null" json:"amount"`
	Description   string    `json:"description"`
	PaymentStatus string    `gorm:"default:PAGADO" json:"paymentStatus"`
	PaymentMethod string    `json:"paymentMethod"`
	Notes         string    `json:"notes"`

	PayerEntity *PayerEntity `gorm:"foreignKey:PayerEntityID" json:"payerEntity,omitempty"`
	Attachments []Attachment `gorm:"-" json:"attachments"`
}

// Attachment is the documentary backup of a record: the photo of the factura or the
// screenshot of the transfer. It is polymorphic so expenses and remunerations share
// one upload path.
type Attachment struct {
	Base
	OwnerType    string `gorm:"index;not null" json:"ownerType"`
	OwnerID      uint   `gorm:"index;not null" json:"ownerId"`
	FileName     string `gorm:"not null" json:"fileName"`
	OriginalName string `json:"originalName"`
	MimeType     string `json:"mimeType"`
	SizeBytes    int64  `json:"sizeBytes"`
}

// BudgetLine is the lightweight planned cost the client sketches in the Presup sheet.
type BudgetLine struct {
	Base
	ProjectID    uint    `gorm:"index;not null" json:"projectId"`
	Concept      string  `gorm:"not null" json:"concept"`
	Unit         string  `json:"unit"`
	UnitCost     float64 `json:"unitCost"`
	Quantity     float64 `json:"quantity"`
	PlannedTotal float64 `json:"plannedTotal"`
}
