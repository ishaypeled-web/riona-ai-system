import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { PlansProvider } from './context/PlansContext';
import Index from './pages/Index';
import Plans from './pages/Plans';
import './App.css'

function App() {
  return (
    <PlansProvider>
      <Router>
        <div className="min-h-screen bg-background" dir="rtl">
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/plans" element={<Plans />} />
          </Routes>
        </div>
      </Router>
    </PlansProvider>
  );
}

export default App;
