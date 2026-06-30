import React, { useState } from 'react';
import { api } from '@/lib/api'; // Importando o seu cliente Axios configurado
import { useNavigate } from '@tanstack/react-router'; // Para redirecionar o usuário após o login
import { 
  Mail, 
  Lock, 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  Loader2, 
  AlertCircle, 
  KeyRound, 
  UserPlus, 
  LogIn 
} from 'lucide-react';

type AuthView = 'login' | 'register' | 'recover';

export default function App() {
  const [view, setView] = useState<AuthView>('login');
  const navigate = useNavigate(); // Hook do TanStack Router para navegação
  
  // Estados do Formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Estados de Interface e Feedback
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Alternador de Visualização limpo
  const handleSwitchView = (newView: AuthView) => {
    setView(newView);
    setErrorMessage(null);
    setSuccessMessage(null);
    setPassword('');
    setConfirmPassword('');
  };

  // 💡 SUBMISSÃO DO LOGIN (INTEGRAÇÃO REAL)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage("Por favor, preencha todos os campos.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // Chamada real para a sua rota de autenticação configurada no Express
      const response = await api.post('/accounts/login', { email, password });
      
      const { accessToken, user } = response.data;
      
      // Armazena o token de acesso de curto prazo em memória ou localStorage
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('user', JSON.stringify(user));
      
      setSuccessMessage("Sessão iniciada com sucesso! Redirecionando...");
      
      // Redireciona o usuário para a dashboard principal de semestres após 1.2 segundos
      setTimeout(() => {
        navigate({ to: '/' });
      }, 1200);
    } catch (err: any) {
      // Captura o erro do seu AccountController.js ou mensagem genérica de falha de rede
      setErrorMessage(err.response?.data?.error || "Credenciais inválidas ou erro de conexão com o servidor.");
    } finally {
      setIsLoading(false);
    }
  };

  // 💡 SUBMISSÃO DO CADASTRO (INTEGRAÇÃO REAL)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) {
      setErrorMessage("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("As senhas digitadas não coincidem.");
      return;
    }

    if (!agreeTerms) {
      setErrorMessage("É necessário aceitar os Termos de Uso.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // Chamada real para o método register do seu AccountController
      await api.post('/accounts/register', { email, password });
      
      setSuccessMessage("Conta criada com sucesso! Redirecionando para o login...");
      
      // Limpa os campos e joga o usuário na tela de login após 2 segundos
      setTimeout(() => {
        handleSwitchView('login');
      }, 2000);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || "Ocorreu um erro ao realizar o seu cadastro.");
    } finally {
      setIsLoading(false);
    }
  };

  // SUBMISSÃO DE RECUPERAÇÃO DE SENHA (Opcional - Rota Mockada)
  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMessage("Por favor, digite seu endereço de e-mail.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // Caso futuramente crie uma rota de disparo de recuperação no back-end
      await api.post('/accounts/recover-password', { email });
      setSuccessMessage("Se o e-mail existir em nosso sistema, você receberá um link de recuperação em breve.");
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || "Erro ao processar a solicitação. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden p-8 space-y-6">
        
        {/* Logotipo / Cabeçalho */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900/50">
            {view === 'login' && <LogIn className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />}
            {view === 'register' && <UserPlus className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />}
            {view === 'recover' && <KeyRound className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />}
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
            {view === 'login' && 'Iniciar Sessão'}
            {view === 'register' && 'Criar Nova Conta'}
            {view === 'recover' && 'Recuperar Acesso'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {view === 'login' && 'Gerador e Organizador de Horários Acadêmicos'}
            {view === 'register' && 'Crie suas credenciais de coordenação'}
            {view === 'recover' && 'Digite seu e-mail para receber as instruções de redefinição'}
          </p>
        </div>

        {/* Banners de Notificação (Feedback) */}
        {errorMessage && (
          <div className="flex gap-2.5 items-start bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-4 rounded-2xl text-xs text-red-700 dark:text-red-400 animate-in fade-in slide-in-from-top-2 duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <div>
              <span className="font-bold block">Ocorreu um problema</span>
              {errorMessage}
            </div>
          </div>
        )}

        {successMessage && (
          <div className="flex gap-2.5 items-start bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-4 rounded-2xl text-xs text-emerald-700 dark:text-emerald-400 animate-in fade-in slide-in-from-top-2 duration-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
            <div>
              <span className="font-bold block">Ação Concluída</span>
              {successMessage}
            </div>
          </div>
        )}

        {/* 1. FORMULÁRIO DE LOGIN */}
        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Endereço de E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="exemplo@instituicao.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Senha</label>
                <button 
                  type="button"
                  onClick={() => handleSwitchView('recover')}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:underline"
                >
                  Esqueceu a senha?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-1">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-slate-50 dark:bg-slate-800"
                />
                Lembrar de mim neste dispositivo
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Entrar no Sistema'}
            </button>
          </form>
        )}

        {/* 2. FORMULÁRIO DE CADASTRO */}
        {view === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Endereço de E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="coordenador@instituicao.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Nova Senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  required
                  placeholder="Mín. 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Confirmar Senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="password" 
                  required
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 py-1">
              <input 
                type="checkbox" 
                id="agreeTerms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="rounded mt-0.5 border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-slate-50 dark:bg-slate-800"
              />
              <label htmlFor="agreeTerms" className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none leading-relaxed">
                Eu li e concordo com os <span className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Termos de Uso</span> e políticas de privacidade da instituição.
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar Conta de Acesso'}
            </button>
          </form>
        )}

        {/* 3. FORMULÁRIO DE RECUPERAÇÃO DE SENHA */}
        {view === 'recover' && (
          <form onSubmit={handleRecoverSubmit} className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">E-mail Cadastrado</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="Digite seu e-mail cadastrado"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/50 focus:border-indigo-500 outline-none bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:bg-white dark:focus:bg-slate-900 transition-all font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Solicitar Link de Recuperação'}
            </button>

            <button
              type="button"
              onClick={() => handleSwitchView('login')}
              className="w-full py-2.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Login
            </button>
          </form>
        )}

        {/* Rodapé Alternador de Ação Geral */}
        {view !== 'recover' && (
          <div className="text-center border-t border-slate-100 dark:border-slate-800/80 pt-4 text-xs">
            {view === 'login' ? (
              <p className="text-slate-500 dark:text-slate-400">
                Novo coordenador na instituição?{' '}
                <button 
                  type="button" 
                  onClick={() => handleSwitchView('register')}
                  className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:underline"
                >
                  Cadastre-se aqui
                </button>
              </p>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                Já possui uma conta de acesso?{' '}
                <button 
                  type="button" 
                  onClick={() => handleSwitchView('login')}
                  className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:underline"
                >
                  Faça login
                </button>
              </p>
            )}
          </div>
        )}

      </div>
    </div>
  );
}