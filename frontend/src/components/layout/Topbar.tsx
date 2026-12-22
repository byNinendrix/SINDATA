import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { clearAuth } from '../../modules/auth/hooks/useAuth';

interface TopbarProps {
  onToggleMobileSidebar: () => void;
  isMobileSidebarOpen: boolean;
}

export function Topbar({ onToggleMobileSidebar, isMobileSidebarOpen }: TopbarProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 h-16 w-full border-b border-cyan-950 bg-[#103d4c] text-white shadow-sm">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white lg:hidden"
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label="Abrir menu lateral"
            aria-expanded={isMobileSidebarOpen}
            aria-controls="mobile-navigation"
          >
            <Menu size={18} />
          </button>
          <img src="/favicon.svg" alt="Coruja SINDATA" className="hidden h-7 w-7 rounded md:block" />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-white sm:text-base">SINDATA - Inteligência Sindical</h2>
            <p className="hidden text-xs text-cyan-100/70 sm:block">Conectado ao SGS - Sistema de Gestão Sindical</p>
          </div>
        </div>

        <button type="button" onClick={handleLogout} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
          <LogOut size={16} />
          Sair
        </button>
      </div>
    </header>
  );
}
