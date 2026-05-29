import { useAuth } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';

function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="fullscreen-loader">
        <div className="fullscreen-loader-spinner"></div>
      </div>
    );
  }

  return <AppRoutes />;
}

export default App;
