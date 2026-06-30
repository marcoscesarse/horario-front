import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useNavigate, useLocation } from '@tanstack/react-router';
import { 
  LogOut, 
  Calendar, 
  User, 
  ShieldCheck, 
  Loader2, 
  Menu, 
  X,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Carrega os dados do usuário salvos no localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('accessToken');
    
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Erro ao ler dados do usuário:", e);
      }
    } else {
      setUser(null);
    }
  }, [location.pathname]); // Reavalia sempre que o usuário muda de página

  // 💡 Oculta o cabeçalho se o usuário estiver na tela de login/cadastro
  if (location.pathname === '/auth') {
    return null;
  }

  // 💡 Lógica de logout unificada com o back-end
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      // 1. Solicita a revogação e limpeza do Cookie HttpOnly no Express
      await api.post('/accounts/logout');
    } catch (error) {
      console.error("Erro ao invalidar sessão no servidor:", error);
    } finally {
      // 2. Garante a limpeza total dos dados de sessão no front-end de qualquer forma
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      setUser(null);
      setIsLoggingOut(false);
      setIsMobileMenuOpen(false);
      
      toast.success("Sessão encerrada com sucesso!");
      
      // 3. Redireciona imediatamente para a nossa tela brasileira de login
      navigate({ to: '/auth' });
    }
  };

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo / Marca do Sistema */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
              <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <span className="font-black text-slate-900 dark:text-slate-50 text-base tracking-tight flex items-center gap-1.5">
                GradeFácil <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
              </span>
              <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider -mt-0.5">
                Gerenciador Acadêmico
              </span>
            </div>
          </div>

          {/* Menu Desktop */}
          <div className="hidden md:flex items-center gap-6">
            {user && (
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3.5 py-1.5 rounded-full border border-slate-100 dark:border-slate-700/50">
                <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {user.email}
                </span>
                <span className="text-[9px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-bold px-1.5 py-0.5 rounded-full uppercase ml-1">
                  Coordenador
                </span>
              </div>
            )}

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="bg-red-50 hover:bg-red-100 dark:bg-red-950/30 hover:dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50 rounded-xl px-4 py-2 text-xs font-bold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              {isLoggingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
              Sair do Sistema
            </button>
          </div>

          {/* Botão de Menu Mobile */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Menu Mobile Retrátil */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 px-4 py-4 space-y-4 animate-in fade-in slide-in-from-top-4 duration-200">
          {user && (
            <div className="flex flex-col gap-1 p-3 bg-white dark:bg-slate-800 border rounded-2xl shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Usuário Conectado</span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{user.email}</span>
            </div>
          )}
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full bg-red-600 hover:bg-red-700 text-white rounded-2xl py-3 text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            {isLoggingOut ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogOut className="w-3.5 h-3.5" />
            )}
            Sair do Sistema
          </button>
        </div>
      )}
    </header>
  );
}