import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from './components/Login';
import Lotes from "./pages/Lotes";
import ProtectedRoute from "./pages/ProtectedRoute";
import PageLayout from "./pages/PageLayout";

function App() {
  return (
    <BrowserRouter basename="/seguimiento/lotes">
      <Routes>
        <Route index path="/" element={<Login />} />

        <Route path="/page-base"
          element={
            <ProtectedRoute>
              <PageLayout>
                <Lotes />
              </PageLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
export default App
