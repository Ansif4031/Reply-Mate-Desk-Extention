import React from 'react';
import { useAuth } from './hooks/useAuth.js';
import { Container } from './components/layout/Container.jsx';
import { Header } from './components/layout/Header.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { LoginPage } from './pages/Login/LoginPage.jsx';
import { HomePage } from './pages/Home/HomePage.jsx';
import { GuestModePage } from './pages/Login/GuestModePage.jsx';
import { Loading } from './components/common/Loading.jsx';

function App() {
  const { isAuthenticated, isGuestMode, isLoading } = useAuth();

  return (
    <Container>
      <Header />
      <main className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loading message="Signing you in..." />
          </div>
        ) : isGuestMode ? (
          <GuestModePage />
        ) : isAuthenticated ? (
          <HomePage />
        ) : (
          <LoginPage />
        )}
      </main>
      <Footer />
    </Container>
  );
}

export default App;
