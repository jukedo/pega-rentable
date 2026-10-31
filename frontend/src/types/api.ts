/** API types mirroring the Go backend contracts. */

export type PaymentStatus = 'PAGADO' | 'POR_PAGAR'
export type DocumentType = 'FACTURA' | 'BOLETA'
export type ProjectStatus = 'active' | 'closed'

export interface CostCategory {
  id: number
  code: string
  name: string
  sortOrder: number
}

export interface PayerEntity {
  id: number
  name: string
  shortCode: string
  kind: string
  active: boolean
}

export interface Project {
  id: number
  companyId: number
  name: string
  code: string
  clientName: string
  contractNetAmount: number
  contractVatAmount: number
  factoringDiscount: number
  partnerCount: number
  startDate: string | null
  status: ProjectStatus
}

export interface ProjectListItem extends Project {
  recognizedIncome: number
  grossSpend: number
  grossMargin: number
  marginPercent: number
}

export interface Attachment {
  id: number
  ownerType: 'expense' | 'remuneration'
  ownerId: number
  fileName: string
  originalName: string
  mimeType: string
  sizeBytes: number
}

export interface Expense {
  id: number
  projectId: number
  costCategoryId: number
  payerEntityId: number
  expenseDate: string
  supplier: string
  supplierTaxId: string
  documentType: DocumentType
  documentNumber: string
  description: string
  netAmount: number
  vatAmount: number
  totalAmount: number
  paymentStatus: PaymentStatus
  paymentMethod: string
  notes: string
  costCategory?: CostCategory
  payerEntity?: PayerEntity
  attachments: Attachment[]
}

export interface Remuneration {
  id: number
  projectId: number
  payerEntityId: number
  paymentDate: string
  workerName: string
  amount: number
  description: string
  paymentStatus: PaymentStatus
  paymentMethod: string
  notes: string
  payerEntity?: PayerEntity
  attachments: Attachment[]
}

export interface BudgetLine {
  id: number
  projectId: number
  concept: string
  unit: string
  unitCost: number
  quantity: number
  plannedTotal: number
}

export interface CategoryBreakdown {
  code: string
  name: string
  amount: number
  share: number
}

export interface PayerBreakdown {
  payerEntityId: number
  name: string
  shortCode: string
  amount: number
  share: number
}

export interface DocumentTypeBreakdown {
  documentType: string
  netAmount: number
  vatAmount: number
  totalAmount: number
  count: number
}

export interface ProjectSummary {
  projectId: number
  projectName: string
  contractNetAmount: number
  contractVatAmount: number
  factoringDiscount: number
  recognizedIncome: number
  grossSpend: number
  grossMargin: number
  marginPercent: number
  partnerCount: number
  marginPerPartner: number
  paidAmount: number
  pendingAmount: number
  byCategory: CategoryBreakdown[]
  byPayer: PayerBreakdown[]
  byDocumentType: DocumentTypeBreakdown[]
  budgetPlannedTotal: number
  budgetVariance: number
  expenseCount: number
  remunerationCount: number
}

export interface ExpenseInput {
  expenseDate: string
  costCategoryId: number
  payerEntityId: number
  documentType: DocumentType
  supplier?: string
  supplierTaxId?: string
  documentNumber?: string
  description?: string
  netAmount: number
  vatAmount?: number | null
  paymentStatus?: PaymentStatus
  paymentMethod?: string
  notes?: string
}

export interface RemunerationInput {
  paymentDate: string
  payerEntityId: number
  workerName: string
  amount: number
  description?: string
  paymentStatus?: PaymentStatus
  paymentMethod?: string
  notes?: string
}

export interface ProjectInput {
  name: string
  code: string
  clientName: string
  contractNetAmount: number
  contractVatAmount?: number | null
  factoringDiscount: number
  partnerCount: number
  startDate?: string
}

export interface BudgetLineInput {
  concept: string
  unit: string
  unitCost: number
  quantity: number
}
