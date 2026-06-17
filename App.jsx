import React, { createContext, useState, useEffect, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { FileSignature, LayoutDashboard, FileUp, PenTool, LogOut, User } from 'lucide-react';

// Import our consolidated pages
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import DocumentFlow from './pages/DocumentFlow';

// --- API LAYER CONFIGURATION ---
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- AUTHENTICATION CONTEXT ---
const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserLoggedIn = async () => {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          const res = await api.get('/auth/me');
          setUser({ ...parsedUser, ...res.data });
        } catch (error) {
          console.warn('Session expired or server unreachable. Logging out.');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setLoading(false);
    };
    checkUserLoggedIn();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('user', JSON.stringify(res.data));
      setUser(res.data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Login failed. Please check credentials.',
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password });
      localStorage.setItem('user', JSON.stringify(res.data));
      setUser(res.data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed. Try again.',
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- NAVIGATION NAVBAR COMPONENT ---
const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/' && (location.pathname === '/' || location.pathname === '/signatures' || location.pathname === '/profile')) {
      return true;
    }
    return location.pathname === path;
  };

  const linkClass = (path) =>
    `flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
      isActive(path)
        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center space-x-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-500/30">
            <FileSignature className="h-5.5 w-5.5" />
          </div>
          <span className="bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-xl font-bold tracking-tight text-transparent">
            SignFlow
          </span>
        </Link>

        <nav className="hidden md:flex items-center space-x-1">
          <Link to="/" className={linkClass('/')}>
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>
          <Link to="/upload" className={linkClass('/upload')}>
            <FileUp className="h-4 w-4" />
            <span>Upload Document</span>
          </Link>
          <Link to="/signatures" className={linkClass('/signatures')}>
            <PenTool className="h-4 w-4" />
            <span>Signatures</span>
          </Link>
        </nav>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3 border-r border-slate-200 pr-4">
            <Link to="/profile" className="flex items-center space-x-2 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors group-hover:bg-brand-50 group-hover:text-brand-600">
                <User className="h-4 w-4" />
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-none">{user.name}</p>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-none">{user.email}</p>
              </div>
            </Link>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 text-slate-500 hover:text-red-600 transition-colors duration-200"
            title="Log Out"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

// --- ROUTED PROTECTED ROUTES WRAPPER ---
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-400 gap-2">
        <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
        <span className="text-xs font-semibold">Verifying secure workspace...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <div className="flex-grow">
        {children}
      </div>
    </div>
  );
};

// --- APP ENTRY POINT ---
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Portal */}
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />

          {/* Public Sign Portal */}
          <Route path="/sign/:token" element={<DocumentFlow mode="sign" />} />

          {/* Protected Owner Panel */}
          <Route path="/" element={<ProtectedRoute><Dashboard activeTab="overview" /></ProtectedRoute>} />
          <Route path="/signatures" element={<ProtectedRoute><Dashboard activeTab="signatures" /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Dashboard activeTab="profile" /></ProtectedRoute>} />
          <Route path="/upload" element={<ProtectedRoute><DocumentFlow mode="upload" /></ProtectedRoute>} />
          <Route path="/documents/:id" element={<ProtectedRoute><DocumentFlow mode="details" /></ProtectedRoute>} />

          {/* Fallback routing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
