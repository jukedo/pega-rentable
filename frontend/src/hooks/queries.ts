import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type {
  BudgetLine,
  BudgetLineInput,
  CostCategory,
  Expense,
  ExpenseInput,
  PayerEntity,
  Project,
  ProjectInput,
  ProjectListItem,
  ProjectSummary,
  Remuneration,
  RemunerationInput,
} from '../types/api'

/**
 * Every write invalidates the project's summary as well as its list, because the whole
 * point of the product is that the financial picture is never stale.
 */
function invalidateProject(queryClient: ReturnType<typeof useQueryClient>, projectId: number) {
  queryClient.invalidateQueries({ queryKey: ['projects'] })
  queryClient.invalidateQueries({ queryKey: ['summary', projectId] })
  queryClient.invalidateQueries({ queryKey: ['expenses', projectId] })
  queryClient.invalidateQueries({ queryKey: ['remunerations', projectId] })
  queryClient.invalidateQueries({ queryKey: ['budget-lines', projectId] })
}

export function useCostCategories() {
  return useQuery({
    queryKey: ['cost-categories'],
    queryFn: () => api.get<CostCategory[]>('/cost-categories'),
    staleTime: Infinity,
  })
}

export function usePayerEntities() {
  return useQuery({
    queryKey: ['payer-entities'],
    queryFn: () => api.get<PayerEntity[]>('/payer-entities'),
  })
}

export function useCreatePayerEntity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { name: string; shortCode?: string }) =>
      api.post<PayerEntity>('/payer-entities', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payer-entities'] }),
  })
}

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get<ProjectListItem[]>('/projects'),
  })
}

export function useProject(projectId: number | undefined) {
  return useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.get<Project>(`/projects/${projectId}`),
    enabled: Boolean(projectId),
  })
}

export function useCreateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProjectInput) => api.post<Project>('/projects', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useCloseProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (projectId: number) => api.post<Project>(`/projects/${projectId}/close`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useProjectSummary(projectId: number | undefined) {
  return useQuery({
    queryKey: ['summary', projectId],
    queryFn: () => api.get<ProjectSummary>(`/projects/${projectId}/summary`),
    enabled: Boolean(projectId),
  })
}

export function useExpenses(projectId: number | undefined, filters: Record<string, string> = {}) {
  const search = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ''),
  ).toString()

  return useQuery({
    queryKey: ['expenses', projectId, search],
    queryFn: () =>
      api.get<Expense[]>(`/projects/${projectId}/expenses${search ? `?${search}` : ''}`),
    enabled: Boolean(projectId),
  })
}

export function useCreateExpense(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ExpenseInput) =>
      api.post<Expense>(`/projects/${projectId}/expenses`, input),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useDeleteExpense(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (expenseId: number) => api.delete(`/expenses/${expenseId}`),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useRemunerations(
  projectId: number | undefined,
  filters: Record<string, string> = {},
) {
  const search = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ''),
  ).toString()

  return useQuery({
    queryKey: ['remunerations', projectId, search],
    queryFn: () =>
      api.get<Remuneration[]>(`/projects/${projectId}/remunerations${search ? `?${search}` : ''}`),
    enabled: Boolean(projectId),
  })
}

export function useCreateRemuneration(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RemunerationInput) =>
      api.post<Remuneration>(`/projects/${projectId}/remunerations`, input),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useDeleteRemuneration(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (remunerationId: number) => api.delete(`/remunerations/${remunerationId}`),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useBudgetLines(projectId: number | undefined) {
  return useQuery({
    queryKey: ['budget-lines', projectId],
    queryFn: () => api.get<BudgetLine[]>(`/projects/${projectId}/budget-lines`),
    enabled: Boolean(projectId),
  })
}

export function useCreateBudgetLine(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BudgetLineInput) =>
      api.post<BudgetLine>(`/projects/${projectId}/budget-lines`, input),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useDeleteBudgetLine(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (budgetLineId: number) => api.delete(`/budget-lines/${budgetLineId}`),
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}

export function useUploadAttachment(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      ownerType,
      ownerId,
      file,
    }: {
      ownerType: 'expense' | 'remuneration'
      ownerId: number
      file: File
    }) => {
      const form = new FormData()
      form.append('ownerType', ownerType)
      form.append('ownerId', String(ownerId))
      form.append('file', file)
      return api.upload<{ id: number }>('/attachments', form)
    },
    onSuccess: () => invalidateProject(queryClient, projectId),
  })
}
