// Package services holds the business logic that is not simple persistence.
package services

import (
	"sort"

	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/money"
)

// Document type labels used in the summary breakdown. "REMUNERACION" appears only here,
// as a reporting bucket; it is never a stored document type on an expense.
const documentTypeRemuneration = "REMUNERACION"

// CategoryBreakdown is spend grouped by cost category.
type CategoryBreakdown struct {
	Code   string  `json:"code"`
	Name   string  `json:"name"`
	Amount float64 `json:"amount"`
	Share  float64 `json:"share"`
}

// PayerBreakdown is spend grouped by the entity that funded it.
type PayerBreakdown struct {
	PayerEntityID uint    `json:"payerEntityId"`
	Name          string  `json:"name"`
	ShortCode     string  `json:"shortCode"`
	Amount        float64 `json:"amount"`
	Share         float64 `json:"share"`
}

// DocumentTypeBreakdown separates facturas, boletas and remuneraciones, keeping the
// three money realities visible instead of collapsing them into one column.
type DocumentTypeBreakdown struct {
	DocumentType string  `json:"documentType"`
	NetAmount    float64 `json:"netAmount"`
	VatAmount    float64 `json:"vatAmount"`
	TotalAmount  float64 `json:"totalAmount"`
	Count        int     `json:"count"`
}

// ProjectSummary is the generated equivalent of the client's hand-built EERR sheet.
// It is always computed from the underlying records, never stored, so it cannot drift
// away from the ledger.
type ProjectSummary struct {
	ProjectID          uint                    `json:"projectId"`
	ProjectName        string                  `json:"projectName"`
	ContractNetAmount  float64                 `json:"contractNetAmount"`
	ContractVatAmount  float64                 `json:"contractVatAmount"`
	FactoringDiscount  float64                 `json:"factoringDiscount"`
	RecognizedIncome   float64                 `json:"recognizedIncome"`
	GrossSpend         float64                 `json:"grossSpend"`
	GrossMargin        float64                 `json:"grossMargin"`
	MarginPercent      float64                 `json:"marginPercent"`
	PartnerCount       int                     `json:"partnerCount"`
	MarginPerPartner   float64                 `json:"marginPerPartner"`
	PaidAmount         float64                 `json:"paidAmount"`
	PendingAmount      float64                 `json:"pendingAmount"`
	ByCategory         []CategoryBreakdown     `json:"byCategory"`
	ByPayer            []PayerBreakdown        `json:"byPayer"`
	ByDocumentType     []DocumentTypeBreakdown `json:"byDocumentType"`
	BudgetPlannedTotal float64                 `json:"budgetPlannedTotal"`
	BudgetVariance     float64                 `json:"budgetVariance"`
	ExpenseCount       int                     `json:"expenseCount"`
	RemunerationCount  int                     `json:"remunerationCount"`
}

// BuildProjectSummary aggregates every expense and remuneration of a project into the
// financial picture the owner needs: is this obra making money, where did the money go,
// and who put it in.
func BuildProjectSummary(db *gorm.DB, project models.Project) (*ProjectSummary, error) {
	var expenses []models.Expense
	if err := db.Where("project_id = ?", project.ID).Find(&expenses).Error; err != nil {
		return nil, err
	}

	var remunerations []models.Remuneration
	if err := db.Where("project_id = ?", project.ID).Find(&remunerations).Error; err != nil {
		return nil, err
	}

	var categories []models.CostCategory
	if err := db.Order("sort_order asc").Find(&categories).Error; err != nil {
		return nil, err
	}

	var payers []models.PayerEntity
	if err := db.Find(&payers).Error; err != nil {
		return nil, err
	}

	var budgetLines []models.BudgetLine
	if err := db.Where("project_id = ?", project.ID).Find(&budgetLines).Error; err != nil {
		return nil, err
	}

	summary := &ProjectSummary{
		ProjectID:         project.ID,
		ProjectName:       project.Name,
		ContractNetAmount: project.ContractNetAmount,
		ContractVatAmount: project.ContractVatAmount,
		FactoringDiscount: project.FactoringDiscount,
		RecognizedIncome:  money.Round(project.RecognizedIncome()),
		PartnerCount:      project.PartnerCount,
		ExpenseCount:      len(expenses),
		RemunerationCount: len(remunerations),
	}

	categoryAmounts := map[uint]float64{}
	payerAmounts := map[uint]float64{}
	documentTotals := map[string]*DocumentTypeBreakdown{}

	var grossSpend, paid, pending float64

	for _, expense := range expenses {
		grossSpend += expense.TotalAmount
		categoryAmounts[expense.CostCategoryID] += expense.TotalAmount
		payerAmounts[expense.PayerEntityID] += expense.TotalAmount

		if expense.PaymentStatus == models.PaymentStatusPending {
			pending += expense.TotalAmount
		} else {
			paid += expense.TotalAmount
		}

		bucket, ok := documentTotals[expense.DocumentType]
		if !ok {
			bucket = &DocumentTypeBreakdown{DocumentType: expense.DocumentType}
			documentTotals[expense.DocumentType] = bucket
		}
		bucket.NetAmount += expense.NetAmount
		bucket.VatAmount += expense.VatAmount
		bucket.TotalAmount += expense.TotalAmount
		bucket.Count++
	}

	// Remunerations always land in the Remuneraciones category: the category is implicit
	// rather than selectable, which is what prevents a worker payment from being misfiled.
	remunerationCategoryID := categoryIDByCode(categories, models.CategoryRemuneration)

	for _, remuneration := range remunerations {
		grossSpend += remuneration.Amount
		categoryAmounts[remunerationCategoryID] += remuneration.Amount
		payerAmounts[remuneration.PayerEntityID] += remuneration.Amount

		if remuneration.PaymentStatus == models.PaymentStatusPending {
			pending += remuneration.Amount
		} else {
			paid += remuneration.Amount
		}

		bucket, ok := documentTotals[documentTypeRemuneration]
		if !ok {
			bucket = &DocumentTypeBreakdown{DocumentType: documentTypeRemuneration}
			documentTotals[documentTypeRemuneration] = bucket
		}
		bucket.NetAmount += remuneration.Amount
		bucket.TotalAmount += remuneration.Amount
		bucket.Count++
	}

	summary.GrossSpend = money.Round(grossSpend)
	summary.GrossMargin = money.Round(summary.RecognizedIncome - summary.GrossSpend)
	summary.MarginPercent = money.Share(summary.GrossMargin, summary.RecognizedIncome)
	summary.PaidAmount = money.Round(paid)
	summary.PendingAmount = money.Round(pending)

	if project.PartnerCount > 0 {
		summary.MarginPerPartner = money.Round(summary.GrossMargin / float64(project.PartnerCount))
	}

	for _, category := range categories {
		amount := money.Round(categoryAmounts[category.ID])
		summary.ByCategory = append(summary.ByCategory, CategoryBreakdown{
			Code:   category.Code,
			Name:   category.Name,
			Amount: amount,
			Share:  money.Share(amount, summary.GrossSpend),
		})
	}

	for _, payer := range payers {
		amount, used := payerAmounts[payer.ID]
		if !used {
			continue
		}
		summary.ByPayer = append(summary.ByPayer, PayerBreakdown{
			PayerEntityID: payer.ID,
			Name:          payer.Name,
			ShortCode:     payer.ShortCode,
			Amount:        money.Round(amount),
			Share:         money.Share(amount, summary.GrossSpend),
		})
	}
	sort.Slice(summary.ByPayer, func(i, j int) bool {
		return summary.ByPayer[i].Amount > summary.ByPayer[j].Amount
	})

	for _, documentType := range []string{money.DocumentTypeFactura, money.DocumentTypeBoleta, documentTypeRemuneration} {
		bucket, ok := documentTotals[documentType]
		if !ok {
			bucket = &DocumentTypeBreakdown{DocumentType: documentType}
		}
		summary.ByDocumentType = append(summary.ByDocumentType, DocumentTypeBreakdown{
			DocumentType: bucket.DocumentType,
			NetAmount:    money.Round(bucket.NetAmount),
			VatAmount:    money.Round(bucket.VatAmount),
			TotalAmount:  money.Round(bucket.TotalAmount),
			Count:        bucket.Count,
		})
	}

	var planned float64
	for _, line := range budgetLines {
		planned += line.PlannedTotal
	}
	summary.BudgetPlannedTotal = money.Round(planned)
	summary.BudgetVariance = money.Round(planned - summary.GrossSpend)

	if summary.ByCategory == nil {
		summary.ByCategory = []CategoryBreakdown{}
	}
	if summary.ByPayer == nil {
		summary.ByPayer = []PayerBreakdown{}
	}

	return summary, nil
}

func categoryIDByCode(categories []models.CostCategory, code string) uint {
	for _, category := range categories {
		if category.Code == code {
			return category.ID
		}
	}
	return 0
}
