import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Package, LogOut, Users, Home, Truck, Box, FileText, BarChart3, Calendar, TrendingUp, Bell, Settings, HelpCircle } from 'lucide-react';
// import toast from 'react-hot-toast';
import {Toaster,toast} from 'sonner'
import axios from 'axios';

export default function Layout() {
  const [user, setUser] = React.useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth/me', { withCredentials: true });
        setUser(res.data.user);
        // toast.success("dashboard loaded sucess")
      } catch (error) {
        navigate('/login');
      }
    };
    fetchUser();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await axios.post('http://localhost:5000/api/auth/logout', {}, { withCredentials: true });
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const navLinks = [
    { to: "/dashboard", icon: Home, label: "Dashboard", color: "text-blue-600" },
    { to: "/stockin", icon: Truck, label: "Stock In", color: "text-green-600" },
    { to: "/stockout", icon: Box, label: "Stock Out", color: "text-orange-600" },
    { to: "/reports", icon: FileText, label: "Reports", color: "text-purple-600" },
  ];

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200">
      <Toaster/>
      
      <nav className="bg-white/95 backdrop-blur-md shadow-xl sticky top-0 z-50 border-b border-gray-200 print:hidden">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            <div className="flex items-center gap-2 sm:gap-4">
              <Link to="/dashboard" className="flex items-center gap-2 group">
                <div className="relative">
                  <Package className="w-7 h-7 sm:w-8 sm:h-8 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </div>
                <span className="text-lg sm:text-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
                  StockManager
                </span>
              </Link>
            </div>

            
            <div className="hidden md:flex items-center gap-1 lg:gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 hover:text-white hover:bg-gradient-to-r hover:from-purple-600 hover:to-blue-600 transition-all duration-300 group"
                >
                  <link.icon size={18} className="group-hover:scale-110 transition-transform" />
                  <span className="font-medium">{link.label}</span>
                </Link>
              ))}
              
              {user?.role === 'admin' && (
                <Link
                  to="/users"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 hover:text-white hover:bg-gradient-to-r hover:from-purple-600 hover:to-blue-600 transition-all duration-300 group"
                >
                  <Users size={18} className="group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Users</span>
                </Link>
              )}
            </div>

            
            <div className="flex items-center gap-3 sm:gap-4">
           

              {/* User Info */}
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <div className="text-sm font-bold text-gray-800">{user?.fullName}</div>
                  <div className="text-xs">
                    <span className={`px-2 py-0.5 rounded-full ${
                      user?.role === 'admin' 
                        ? 'bg-gradient-to-r from-purple-100 to-purple-200 text-purple-700' 
                        : 'bg-gradient-to-r from-green-100 to-green-200 text-green-700'
                    }`}>
                      {user?.role}
                    </span>
                  </div>
                </div>
                
                
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold shadow-lg">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </div>

                
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  <LogOut size={18} />
                  <span className="hidden sm:inline">Logout</span>
                </button>

                
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-all duration-300"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {mobileMenuOpen ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    )}
                  </svg>
                </button>
              </div>
            </div>
          </div>

        
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-gray-200 animate-slideDown">
              <div className="flex flex-col gap-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 transition-all duration-300 group"
                  >
                    <link.icon size={20} className={link.color} />
                    <span className="font-medium text-gray-700">{link.label}</span>
                  </Link>
                ))}
                
                {user?.role === 'admin' && (
                  <Link
                    to="/users"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 transition-all duration-300 group"
                  >
                    <Users size={20} className="text-pink-600" />
                    <span className="font-medium text-gray-700">Users</span>
                  </Link>
                )}
                
                {/* Mobile User Info */}
                <div className="pt-4 mt-2 border-t border-gray-200">
                  <div className="px-4 py-2">
                    <div className="text-sm font-bold text-gray-800">{user?.fullName}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      <span className={`px-2 py-0.5 rounded-full ${
                        user?.role === 'admin' 
                          ? 'bg-purple-100 text-purple-700' 
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {user?.role}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

     
      <main className="w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="w-full max-w-full">
          <Outlet />
        </div>
      </main>

     

      
      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}