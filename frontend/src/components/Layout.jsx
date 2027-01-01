import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearSession, getUser } from '../lib/auth.js';

export default function Layout() {
  const navigate = useNavigate();
  const user = getUser();

  function handleLogout() {
    if (['cloud','demo'].includes(import.meta.env.MODE)) {
      sessionStorage.removeItem('pitt-fitness-demo-v1'); sessionStorage.removeItem('rec-cloud');
      window.location.hash = '/dashboard';
      window.location.reload();
      return;
    }
    clearSession();
    navigate('/login', { replace: true });
  }

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-slate-700 hover:bg-slate-200'
    }`;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-blue-700">Pitt Fitness</h1>
            <nav className="flex items-center gap-2">
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/workouts/new" className={navLinkClass}>
                Log Workout
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user?.email && (
              <span className="text-sm text-slate-600 hidden sm:inline">
                {user.email}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 text-sm rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              {['cloud','demo'].includes(import.meta.env.MODE) ? 'Reset demo' : 'Log out'}
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">
        {import.meta.env.MODE === 'demo' && <p className="mb-5 text-blue-900">Guest demo · Use fictional data only. Workouts stay in this tab. Reset demo clears your entries.</p>}
        {import.meta.env.MODE === 'cloud' && <p className="mb-5 text-blue-900">Use fictional entries only. This demo stores entries on the server for about one hour. Reset starts a separate guest session. A restart clears the database.</p>}
        <Outlet />
      </main>
    </div>
  );
}
