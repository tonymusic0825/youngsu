import { Route, Routes } from 'react-router'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'
import ScrollManager from './components/ScrollManager'

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/projects/:id" element={<ProjectPage />} />
        {/* Unknown address: show the home page */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  )
}
