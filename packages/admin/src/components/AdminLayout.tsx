/**
 * Admin dashboard layout with sidebar navigation
 *
 * Provides:
 * - Responsive sidebar with navigation
 * - User menu with logout
 * - Impersonation banner
 * - Mobile-friendly hamburger menu
 */

import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  ChevronDown,
  User,
  AlertTriangle,
} from 'lucide-react';
import type { AdminConfig, NavItem } from '../types.js';

/**
 * Props for AdminLayout
 */
export interface AdminLayoutProps {
  /** Child content */
  children: ReactNode;

  /** Admin configuration */
  config: AdminConfig;

  /** Navigation items */
  navItems: NavItem[];

  /** Current user */
  user: {
    name: string;
    email: string;
    profile_picture?: string;
  } | null;

  /** Impersonation state */
  impersonating?: {
    active: boolean;
    targetUser?: { name: string; email: string };
    targetOrganization?: { name: string };
  };

  /** Logout handler */
  onLogout: () => void;

  /** End impersonation handler */
  onEndImpersonation?: () => void;
}

/**
 * Admin dashboard layout component
 */
export function AdminLayout({
  children,
  config,
  navItems,
  user,
  impersonating,
  onLogout,
  onEndImpersonation,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === config.dashboardPath) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Impersonation Banner */}
      {impersonating?.active && (
        <div className="bg-red-600 text-white px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>
              Viewing as <strong>{impersonating.targetUser?.name}</strong>
              {impersonating.targetOrganization && (
                <> ({impersonating.targetOrganization.name})</>
              )}
            </span>
          </div>
          {onEndImpersonation && (
            <button
              onClick={onEndImpersonation}
              className="bg-red-700 hover:bg-red-800 px-3 py-1 rounded text-sm"
            >
              End Session & Return to Admin
            </button>
          )}
        </div>
      )}

      {/* Mobile Header */}
      <div className="lg:hidden bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setSidebarOpen(true)}
          className="text-gray-400 hover:text-white"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="text-white font-semibold">{config.appTitle}</span>
        <div className="w-6" /> {/* Spacer for centering */}
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64 bg-gray-800 border-r border-gray-700
          transform transition-transform duration-200 ease-in-out
          lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-700">
          <Link
            to={config.dashboardPath || '/admin'}
            className="text-white font-semibold text-lg"
          >
            {config.logo || config.appTitle}
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2 rounded-lg transition-colors
                  ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Menu */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-700">
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
            >
              {user?.profile_picture ? (
                <img
                  src={user.profile_picture}
                  alt=""
                  className="w-8 h-8 rounded-full"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
              )}
              <div className="flex-1 text-left">
                <div className="text-sm text-white truncate">
                  {user?.name || 'Admin'}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  {user?.email}
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  userMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-gray-700 rounded-lg shadow-lg overflow-hidden">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-600 hover:text-white transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
