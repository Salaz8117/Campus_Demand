import { ErrorBoundary } from './components/ErrorBoundary';
import { LabProvider, useLab } from './context/LabContext';
import { SwiggyMcpProvider } from './context/SwiggyMcpContext';
import { NarrationProvider } from './context/NarrationContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './components/LandingPage';
import { DashboardShell } from './components/dashboards/DashboardShell';
import { ToastStack } from './components/ToastStack';

function AppRouter() {
  const { view } = useLab();
  return view === 'landing' ? <LandingPage /> : <DashboardShell />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LabProvider>
          <SwiggyMcpProvider>
            <NarrationProvider>
              <AppRouter />
              <ToastStack />
            </NarrationProvider>
          </SwiggyMcpProvider>
        </LabProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
