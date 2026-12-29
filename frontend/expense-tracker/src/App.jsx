import SessionGate from "./SessionGate";
// const Demo = lazy(() => import('./pages/Demo.jsx'));
// import { lazy, Suspense } from 'react';
import { lazy, Suspense } from 'react';
const Demo = lazy(() => import('./pages/Demo.jsx'));
const Dues = lazy(() => import('./pages/Dashboard/Dues'));
const Profile = lazy(() => import('./pages/Dashboard/Profile'));
const DataManagementPage = lazy(() => import('./pages/Dashboard/DataManagementPage'));
const Budget = lazy(() => import('./pages/Dashboard/Budget'));


import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import Login from './pages/auth/Login.jsx';
import SignUp from './pages/auth/SignUp.jsx';
const Home = lazy(() => import('./pages/Dashboard/Home.jsx'));
const Expense = lazy(() => import('./pages/Dashboard/Expense.jsx'));
const Income = lazy(() => import('./pages/Dashboard/Income.jsx'));

import UserProvider from './context/userContext.jsx';
import ThemeProvider from './context/ThemeProvider.jsx';

const Root = () => <Navigate to={localStorage.getItem('token') ? '/home' : '/login'} replace />;

const App = () => {
  return (
    <ThemeProvider>
      <UserProvider>
        <Router>
          <div className="min-h-screen">
            <Suspense fallback={<p className="theme-muted p-6">Loading…</p>}>
            <Routes>
              <Route path="/" element={<Root />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route element={<SessionGate />}>
              <Route path="/home" element={<Home />} />
              <Route path="/dashboard" element={<Home />} />
              <Route path="/expense" element={<Expense />} />
              <Route path="/income" element={<Income />} />
              <Route path="/budget" element={<Budget />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/data-management" element={<DataManagementPage />} />
              <Route path="/dues" element={<Dues />} />
              </Route>
              <Route path="*" element={<Root />} />
            </Routes>
            </Suspense>
          </div>
        </Router>
      </UserProvider>
    </ThemeProvider>
  );
};

export default App;
