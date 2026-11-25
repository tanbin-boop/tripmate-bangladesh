import { ToastProvider } from './components/ui/ToastProvider'
import { Home } from './pages/Home'

function App() {
  return (
    <ToastProvider>
      <Home />
    </ToastProvider>
  )
}

export default App
