package services_test

import (
	"math"
	"path/filepath"
	"testing"

	"github.com/jukedo/pega-rentable/backend/internal/database"
	"github.com/jukedo/pega-rentable/backend/internal/models"
	"github.com/jukedo/pega-rentable/backend/internal/seed"
	"github.com/jukedo/pega-rentable/backend/internal/services"
)

// tolerance allows for floating point representation noise only. Anything larger means
// the product disagrees with the client's spreadsheet, which is a failure.
const tolerance = 0.01

// TestBaselineReconcilesWithClientWorkbook is the acceptance test of the whole v0:
// the seeded project must reproduce, to the peso, the figures the client computes by
// hand in the EERR and CONTROL DE GASTOS sheets of
// "000 CONTROL PROTECCIONES METALICAS MUNI SERENA.xlsx".
func TestBaselineReconcilesWithClientWorkbook(t *testing.T) {
	summary := buildBaselineSummary(t)

	assertAmount(t, "ingreso reconocido", summary.RecognizedIncome, 11519479.52)
	assertAmount(t, "gasto bruto", summary.GrossSpend, 4898934.77)
	assertAmount(t, "utilidad total", summary.GrossMargin, 6620544.75)
	assertAmount(t, "utilidad por socio", summary.MarginPerPartner, 3310272.38)
}

func TestBaselineCategoryBreakdown(t *testing.T) {
	summary := buildBaselineSummary(t)

	expected := map[string]float64{
		models.CategoryRemuneration: 2267500,
		models.CategoryMaterials:    2093599.29,
		models.CategoryOverhead:     518551.53,
		models.CategoryEquipment:    19283.95,
		models.CategorySubcontract:  0,
		models.CategoryPerDiem:      0,
	}

	if len(summary.ByCategory) != len(expected) {
		t.Fatalf("expected %d categories, got %d", len(expected), len(summary.ByCategory))
	}
	for _, breakdown := range summary.ByCategory {
		want, ok := expected[breakdown.Code]
		if !ok {
			t.Fatalf("unexpected category %q", breakdown.Code)
		}
		assertAmount(t, "categoría "+breakdown.Code, breakdown.Amount, want)
	}
}

func TestBaselinePayerBreakdown(t *testing.T) {
	summary := buildBaselineSummary(t)

	expected := map[string]float64{
		"MAURO": 2018876.04,
		"CESAR": 2254469.98,
		"EDP":   625588.75,
	}

	if len(summary.ByPayer) != len(expected) {
		t.Fatalf("expected %d payer entities, got %d", len(expected), len(summary.ByPayer))
	}
	for _, breakdown := range summary.ByPayer {
		want, ok := expected[breakdown.ShortCode]
		if !ok {
			t.Fatalf("unexpected payer entity %q", breakdown.ShortCode)
		}
		assertAmount(t, "pagador "+breakdown.ShortCode, breakdown.Amount, want)
	}
}

// TestRemunerationsAreNotDocuments guards the constitution's third principle: the
// informal worker payments imported from the spreadsheet must land in their own bucket
// rather than inflating the boleta totals.
func TestRemunerationsAreNotDocuments(t *testing.T) {
	summary := buildBaselineSummary(t)

	byType := map[string]float64{}
	counts := map[string]int{}
	for _, breakdown := range summary.ByDocumentType {
		byType[breakdown.DocumentType] = breakdown.TotalAmount
		counts[breakdown.DocumentType] = breakdown.Count
	}

	assertAmount(t, "total remuneraciones", byType["REMUNERACION"], 2267500)
	if counts["REMUNERACION"] != 15 {
		t.Fatalf("expected 15 remunerations imported, got %d", counts["REMUNERACION"])
	}
	if summary.RemunerationCount != 15 {
		t.Fatalf("expected 15 remuneration records, got %d", summary.RemunerationCount)
	}
	if summary.ExpenseCount != 36 {
		t.Fatalf("expected 36 expense records, got %d", summary.ExpenseCount)
	}

	// The document split must still reconcile with the workbook's own factura/boleta
	// summary once the worker payments are removed from the boleta column.
	assertAmount(t, "facturas", byType["FACTURA"], 2252811.77)
	assertAmount(t, "boletas", byType["BOLETA"], 378623)
}

func buildBaselineSummary(t *testing.T) *services.ProjectSummary {
	t.Helper()

	db, err := database.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open database: %v", err)
	}
	if err := database.Migrate(db); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	if err := seed.Run(db, filepath.Join("..", "..", "..", "docs", "source-data", "excel-baseline.json")); err != nil {
		t.Fatalf("seed: %v", err)
	}

	var project models.Project
	if err := db.First(&project).Error; err != nil {
		t.Fatalf("load seeded project: %v", err)
	}

	summary, err := services.BuildProjectSummary(db, project)
	if err != nil {
		t.Fatalf("build summary: %v", err)
	}
	return summary
}

func assertAmount(t *testing.T, label string, got, want float64) {
	t.Helper()
	if math.Abs(got-want) > tolerance {
		t.Errorf("%s: got %.2f, want %.2f", label, got, want)
	}
}
