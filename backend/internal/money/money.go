// Package money centralizes all monetary rules so that VAT derivation and rounding
// live in exactly one place.
//
// Amounts are handled as float64 with decimals preserved. The client's spreadsheet
// carries fractional pesos produced by VAT splits (for example 2.093.599,29), and the
// prototype must reconcile with it to the cent, so rounding to whole pesos in storage
// is not an option. Rounding happens only at display time, in the frontend.
package money

import "math"

// VATRate is the Chilean IVA rate applied to facturas.
const VATRate = 0.19

// Document types recognized by the system. Remunerations are deliberately absent:
// a worker payment is a separate record type, never a document.
const (
	DocumentTypeFactura = "FACTURA"
	DocumentTypeBoleta  = "BOLETA"
)

// Round normalizes a monetary amount to two decimal places, which is enough to keep
// the spreadsheet's fractional pesos while removing floating point noise from sums.
func Round(amount float64) float64 {
	return math.Round(amount*100) / 100
}

// DeriveVAT returns the VAT owed for a net amount given the document type.
// Only facturas carry recoverable VAT; boletas do not.
func DeriveVAT(netAmount float64, documentType string) float64 {
	if documentType == DocumentTypeFactura {
		return Round(netAmount * VATRate)
	}
	return 0
}

// IsValidDocumentType reports whether the given value is an accepted document type.
func IsValidDocumentType(documentType string) bool {
	return documentType == DocumentTypeFactura || documentType == DocumentTypeBoleta
}

// Share returns the percentage that part represents of total, rounded to two decimals.
// A zero total yields zero rather than NaN, so callers never have to guard.
func Share(part, total float64) float64 {
	if total == 0 {
		return 0
	}
	return Round(part / total * 100)
}
