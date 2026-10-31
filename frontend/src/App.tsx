import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProjectListPage from './features/projects/ProjectListPage'
import NewProjectPage from './features/projects/NewProjectPage'
import ProjectLayout from './features/projects/ProjectLayout'
import SummaryPage from './features/summary/SummaryPage'
import ExpenseListPage from './features/expenses/ExpenseListPage'
import NewExpensePage from './features/expenses/NewExpensePage'
import RemunerationListPage from './features/remunerations/RemunerationListPage'
import NewRemunerationPage from './features/remunerations/NewRemunerationPage'
import BudgetPage from './features/budget/BudgetPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<ProjectListPage />} />
        <Route path="proyectos/nuevo" element={<NewProjectPage />} />
        <Route path="proyectos/:projectId" element={<ProjectLayout />}>
          <Route index element={<SummaryPage />} />
          <Route path="gastos" element={<ExpenseListPage />} />
          <Route path="gastos/nuevo" element={<NewExpensePage />} />
          <Route path="remuneraciones" element={<RemunerationListPage />} />
          <Route path="remuneraciones/nuevo" element={<NewRemunerationPage />} />
          <Route path="presupuesto" element={<BudgetPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
