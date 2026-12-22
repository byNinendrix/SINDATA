import { BarChart3, ChevronDown, ChevronLeft, ChevronRight, Database, FileSpreadsheet, FileText, LayoutDashboard, Settings, Users, Wallet, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface MenuChild { label: string; path: string }
interface MenuItem { label: string; icon: typeof LayoutDashboard; path?: string; children?: MenuChild[] }
const items: MenuItem[] = [
  { label: 'Visão Geral', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Pessoas e Filiações', icon: Users, path: '/pessoas' },
  { label: 'Financeiro', icon: Wallet },
  { label: 'Relatórios', icon: FileText, children: [
    { label: 'Gerador de Relatórios', path: '/relatorios/gerador' },
    { label: 'Modelos Salvos', path: '/relatorios/modelos' }
  ] },
  { label: 'Dashboards', icon: BarChart3 },
  { label: 'Qualidade de Dados', icon: Database },
  { label: 'Exportações', icon: FileSpreadsheet },
  { label: 'Configurações', icon: Settings, children: [
    { label: 'Ente Público Estadual', path: '/configuracoes' },
    { label: 'Modelos de Carteirinha', path: '/configuracoes/modelos-carteirinha' }
  ] }
];

interface SidebarProps { isCollapsed: boolean; onToggleCollapse: () => void; isMobileOpen: boolean; onCloseMobile: () => void }

function SidebarContent({ isCollapsed, onExpand, onCloseMobile }: { isCollapsed: boolean; onExpand?: () => void; onCloseMobile?: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const isActive = (path?: string) => Boolean(path && (pathname === path || pathname.startsWith(`${path}/`)));
  return <nav aria-label="Navegação principal" className={`space-y-1 py-3 ${isCollapsed ? 'px-2' : 'px-3'}`}>
    {items.map((item) => {
      const Icon = item.icon;
      const childActive = Boolean(item.children?.some((child) => isActive(child.path)));
      const active = isActive(item.path) || childActive;
      const open = openGroups[item.label] ?? childActive;
      const unavailable = !item.path && !item.children;
      return <div key={item.label}>
        <button type="button" title={unavailable ? `${item.label} — indisponível` : item.label}
          aria-label={item.label} aria-expanded={item.children ? open && !isCollapsed : undefined}
          aria-current={isActive(item.path) ? 'page' : undefined} disabled={unavailable}
          onClick={() => {
            if (item.children) {
              if (isCollapsed) { setOpenGroups((groups) => ({ ...groups, [item.label]: true })); onExpand?.(); }
              else setOpenGroups((groups) => ({ ...groups, [item.label]: !open }));
            } else if (item.path) { navigate(item.path); onCloseMobile?.(); }
          }}
          className={`relative flex min-h-12 w-full items-center gap-3 rounded-xl text-left text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 ${isCollapsed ? 'justify-center px-1' : 'px-2'} ${active ? 'bg-cyan-50 font-semibold text-cyan-800' : 'text-slate-600 hover:bg-slate-50'} ${unavailable ? 'cursor-default opacity-55' : ''}`}>
          {active && <span className="absolute left-0 h-6 w-1 rounded-r-full bg-cyan-600" />}
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-cyan-600 text-white shadow-sm' : 'bg-slate-100 text-slate-500'}`}><Icon size={18} strokeWidth={1.8} /></span>
          {!isCollapsed && <><span className="min-w-0 flex-1">{item.label}</span>{item.children && <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} />}</>}
        </button>
        {!isCollapsed && open && item.children && <div className="ml-6 mt-1 space-y-1 border-l border-slate-200 pl-5">
          {item.children.map((child) => <button type="button" key={child.path} aria-current={pathname === child.path ? 'page' : undefined}
            onClick={() => { navigate(child.path); onCloseMobile?.(); }}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 ${pathname === child.path ? 'bg-cyan-50 font-semibold text-cyan-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
            {child.label}
          </button>)}
        </div>}
      </div>;
    })}
  </nav>;
}

export function Sidebar({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }: SidebarProps) {
  const mobileRef = useFocusTrap<HTMLElement>(isMobileOpen, onCloseMobile);
  useEffect(() => {
    if (!isMobileOpen) return;
    const media = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (media.matches) onCloseMobile(); };
    media.addEventListener('change', closeOnDesktop);
    closeOnDesktop();
    return () => media.removeEventListener('change', closeOnDesktop);
  }, [isMobileOpen, onCloseMobile]);
  return <>
    <aside className={`sticky top-16 hidden h-[calc(100vh-5.5rem)] shrink-0 flex-col overflow-hidden rounded-r-2xl border-r border-cyan-900/15 bg-white shadow-sm transition-[width] duration-300 lg:flex ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className={`sidebar-brand flex h-12 shrink-0 items-start pt-3 ${isCollapsed ? 'justify-center' : 'px-5'}`}>
        {!isCollapsed && <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-100/80">Navegação</span>}
      </div>
      <div className={`relative flex h-11 shrink-0 items-center border-b border-slate-100 ${isCollapsed ? 'justify-center' : 'justify-between px-5'}`}>
        {!isCollapsed && <span aria-hidden="true" />}
        <button type="button" onClick={onToggleCollapse} aria-label={isCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'} title={isCollapsed ? 'Expandir menu' : 'Recolher menu'} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-cyan-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600">{isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
      </div>
      <div className="sidebar-scroll min-h-0 flex-1 overflow-y-auto"><SidebarContent isCollapsed={isCollapsed} onExpand={onToggleCollapse} /></div>
    </aside>
    {isMobileOpen && <div className="fixed inset-x-0 bottom-0 top-16 z-40 lg:hidden">
      <button type="button" aria-label="Fechar menu lateral" onClick={onCloseMobile} className="absolute inset-0 bg-slate-900/40" />
      <aside ref={mobileRef} id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Menu de navegação" tabIndex={-1} className="relative flex h-[calc(100%-1.5rem)] w-72 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-r-2xl bg-white shadow-xl">
        <div className="sidebar-brand flex h-12 shrink-0 items-start px-5 pt-3"><span className="text-[10px] font-bold uppercase tracking-widest text-cyan-100/80">Navegação</span></div>
        <div className="relative flex h-11 shrink-0 items-center justify-end border-b border-slate-100 px-5"><button type="button" onClick={onCloseMobile} aria-label="Fechar menu lateral" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600"><X size={18} /></button></div>
        <div className="sidebar-scroll min-h-0 flex-1 overflow-y-auto"><SidebarContent isCollapsed={false} onCloseMobile={onCloseMobile} /></div>
      </aside>
    </div>}
  </>;
}
