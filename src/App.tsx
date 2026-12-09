import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BoardPage } from './pages/BoardPage';
import { PlayerPage } from './pages/PlayerPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<BoardPage />} />
        <Route path="/jogar" element={<PlayerPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
