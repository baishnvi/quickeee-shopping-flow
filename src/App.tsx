import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout, RouteAnnouncer, ScrollToTop } from './components/Layout';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { UIProvider } from './context/UIProvider';
import BagPage from './pages/BagPage';
import CheckoutPage from './pages/CheckoutPage';
import CouponsPage from './pages/CouponsPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import SuccessPage from './pages/SuccessPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <StoreProvider>
            <UIProvider>
              <ScrollToTop />
              <RouteAnnouncer />
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="bag" element={<BagPage />} />
                  <Route path="coupons" element={<CouponsPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="success" element={<SuccessPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </UIProvider>
          </StoreProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
