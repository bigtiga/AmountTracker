import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppInterface from "./components/AppInterface";  // Fixed the import path

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppInterface />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App