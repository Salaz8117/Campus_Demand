import { ErrorBoundary } from './components/ErrorBoundary';
import { LabProvider, useLab } from './context/LabContext';
import { NarrationProvider } from './context/NarrationContext';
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
      <LabProvider>
        <NarrationProvider>
          <AppRouter />
          <ToastStack />
        </NarrationProvider>
      </LabProvider>
    </ErrorBoundary>
  );
}
