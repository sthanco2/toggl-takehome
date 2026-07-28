import { StoreProvider, useStore } from './state/store';
import { useRoute } from './state/router';
import { Sidebar } from './app/Sidebar';
import { Timer } from './routes/Timer';
import { ProjectsList } from './routes/ProjectsList';
import { ProjectDetail } from './routes/ProjectDetail';
import { Reports } from './routes/Reports';
import { Stub } from './routes/Stub';
import './App.css';

function Chrome() {
  const [route, navigate] = useRoute();
  const { resetToSeed } = useStore();

  return (
    <div className="app">
      <Sidebar route={route} onNavigate={navigate} />
      <main className="main">
        <div className={`main-inner${route.name === 'timer' ? ' is-full' : ''}`}>
          {route.name === 'timer' && <Timer onNavigate={navigate} />}
          {route.name === 'projects' && <ProjectsList onNavigate={navigate} />}
          {route.name === 'project' && (
            <ProjectDetail projectId={route.id} tab={route.tab} onNavigate={navigate} />
          )}
          {route.name === 'reports' && <Reports onNavigate={navigate} />}
          {route.name === 'stub' && <Stub page={route.page} onNavigate={navigate} />}
        </div>
      </main>

      {/* Demo control — not part of the proposed product, just a way to undo any
          "Bill it" clicks between takes without reloading. */}
      <div className="demo-bar">
        <span className="demo-label">Demo</span>
        <button
          type="button"
          onClick={() => {
            resetToSeed();
            navigate({ name: 'timer' });
          }}
        >
          Reset data
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Chrome />
    </StoreProvider>
  );
}
