/**
 * Main App Component with Session Management
 */

import { SessionProvider } from './contexts/SessionContext';
import { Sidebar } from './components/Sidebar';
import { ExcalidrawCanvas } from './components/ExcalidrawCanvas';
import './App.css';

function App() {
  return (
    <SessionProvider>
      <div className="App">
        <Sidebar />
        <ExcalidrawCanvas />
      </div>
    </SessionProvider>
  );
}

export default App;
