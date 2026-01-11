import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  ClipboardList, 
  LayoutDashboard, 
  Dumbbell,
  LogOut,
  BarChart3,
  Settings,
  DollarSign
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const navigation = [
  { name: 'Manage', href: '/manage', icon: Settings },
  { name: 'Attendance', href: '/attendance', icon: ClipboardList },
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Statistics', href: '/statistics', icon: BarChart3 },
  { name: 'Revenue', href: '/revenue', icon: DollarSign },
];

export default function Layout() {
  const { gym, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  // Get initials from gym owner name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50">
      {/* Sidebar - Fixed position on desktop */}
      <aside className="w-full md:w-64 md:fixed md:inset-y-0 md:left-0 bg-gradient-to-b from-cyan-600 to-sky-700 text-white flex-shrink-0 flex flex-col md:h-screen">
        <div className="p-4 flex items-center gap-3 border-b border-cyan-500/30">
          <div className="p-2 bg-white/20 rounded-lg">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg">{gym?.name || 'The Body Studio'}</h1>
            <p className="text-xs text-cyan-100">Fitness Center</p>
          </div>
        </div>
        
        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white shadow-sm'
                    : 'text-cyan-100 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* User section at bottom - pushed to bottom with flex */}
        <div className="p-4 border-t border-cyan-500/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <span className="font-semibold">{gym?.owner_name ? getInitials(gym.owner_name) : 'U'}</span>
            </div>
            <div>
              <p className="font-medium text-sm">{gym?.owner_name || 'Owner'}</p>
              <p className="text-xs text-cyan-100">Owner</p>
            </div>
          </div>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 text-cyan-200 hover:text-white transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content - Add left margin on desktop to account for fixed sidebar */}
      <main className="flex-1 md:ml-64 overflow-auto">
        <div className="p-6 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
