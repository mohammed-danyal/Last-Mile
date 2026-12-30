import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { showcase } from '../fixtures/showcase'
import { RunSheetView } from './ui/RunSheetView'
import './ui/run-sheet.css'
import './ui/planner.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RunSheetView sheet={showcase} />
  </StrictMode>,
)
