import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/login";
import PendaftaranSiswa from "./pages/PendaftaranSiswa";
import { FORM_DOMAIN, FORM_URL } from "./utils/biodataConfig";

function RedirectToFormDomain() {
  useEffect(() => {
    window.location.replace(FORM_URL);
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center text-gray-600">
      Mengalihkan ke halaman pendaftaran...
    </div>
  );
}

function App() {
  const isFormDomain = window.location.hostname.toLowerCase() === FORM_DOMAIN;

  if (isFormDomain) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PendaftaranSiswa />} />
          <Route path="/daftar" element={<PendaftaranSiswa />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
              <LoginPage />
            </div>
          }
        />
        <Route path="/daftar" element={<RedirectToFormDomain />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
