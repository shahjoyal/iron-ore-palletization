import { MotionConfig } from 'framer-motion'
import { Header } from './components/layout/Header'
import { ResetToast } from './components/layout/ResetToast'
import { Dashboard } from './components/dashboard/Dashboard'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <Header />
        <Dashboard />
        <ResetToast />
      </div>
    </MotionConfig>
  )
}
