import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { createSemesterSchema, type CreateSemesterInput } from '@/validators/semesterValidator';
import { 
  Calendar, 
  Plus, 
  Loader2, 
  ArrowRight, 
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

// Importações dos componentes do shadcn/ui
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// Importação das Abas Separadas e do Componente de Boas-Vindas
import { BoasVindas } from './components/BoasVindas';
import { AbaDisciplinas } from './components/AbaDisciplinas';
import { AbaCursos } from './components/AbaCursos';

export const Route = createFileRoute('/')({
  component: DashboardSemestres,
});

function DashboardSemestres() {
  const queryClient = useQueryClient();
  
  
  // Estados de Controle de Autenticação Local
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Estados do Dashboard de Semestres
  const [activeTab, setActiveTab] = useState<'semestres' | 'cursos' | 'disciplinas'>('semestres');
  const [newSemesterName, setNewSemesterName] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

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
    setCheckingAuth(false);
  }, []);

  // Queries e Mutations para Semestres (Habilitadas apenas se estiver logado)
  const { data: semesters, isLoading, isError } = useQuery({
    queryKey: ['semesters'],
    queryFn: async () => (await api.get('/semesters/')).data,
    enabled: !!user, // Executa a busca apenas se o usuário estiver autenticado
  });

  const { mutate: handleCreateSemester, isPending } = useMutation({
    mutationFn: async (data: CreateSemesterInput) => (await api.post('/semesters', data)).data,
    onSuccess: () => {
      toast.success('Semestre letivo criado com sucesso!');
      setNewSemesterName('');
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['semesters'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao criar semestre.');
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = createSemesterSchema.safeParse({ name: newSemesterName });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }
    handleCreateSemester(result.data);
  };

  // Loader neutro enquanto valida se o usuário está logado ou não
  if (checkingAuth) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="text-xs font-semibold text-slate-500">Validando credenciais...</span>
      </div>
    );
  }

  // =========================================================================
  // 💡 SE NÃO ESTIVER LOGADO: EXIBE TELA DE BOAS-VINDAS / LANDING PAGE (BR)
  // =========================================================================
  if (!user) {
    return <BoasVindas />;
  }

  // =========================================================================
  // 2. RENDERIZAÇÃO ORIGINAL DO DASHBOARD DE SEMESTRES (PARA USUÁRIOS LOGADOS)
  // =========================================================================
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6 mt-6 animate-in fade-in duration-300">
      
      {/* Cabeçalho Superior */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b pb-5 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2">
            GradeFácil <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Gerencie os períodos ativos e a estrutura básica das matrizes curriculares dos cursos.</p>
        </div>

        {activeTab === 'semestres' && (
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <button className="w-full md:w-auto bg-indigo-600 text-white text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Novo Semestre Letivo
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Criar Novo Período</DialogTitle>
                <DialogDescription>Insira a identificação do semestre letivo. Exemplo: 2026.1</DialogDescription>
              </DialogHeader>
              <form onSubmit={onSubmit} className="space-y-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Identificação</label>
                  <input type="text" placeholder="Ex: 2026.1" value={newSemesterName} onChange={(e) => setNewSemesterName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white" />
                </div>
                <button type="submit" disabled={isPending} className="w-full bg-indigo-600 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:bg-slate-300">
                  {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Semestre'}
                </button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* SELETOR DE ABAS DA DASHBOARD INICIAL */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab('semestres')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all whitespace-nowrap ${
            activeTab === 'semestres' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Períodos Letivos (Semestres)
        </button>
        <button
          onClick={() => setActiveTab('cursos')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all whitespace-nowrap ${
            activeTab === 'cursos' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Cursos & Matrizes Base
        </button>
        <button
          onClick={() => setActiveTab('disciplinas')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all whitespace-nowrap ${
            activeTab === 'disciplinas' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Catálogo de Disciplinas (Global)
        </button>
      </div>

      {/* CONTEÚDO RENDERIZADO VIA CONTROLE DE ESTADO DA ABA */}
      {activeTab === 'semestres' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden transition-colors">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/30 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-500" />
            <h2 className="font-bold text-slate-700 dark:text-slate-200 text-sm">Períodos Letivos Ativos</h2>
          </div>

          {isLoading && (
            <div className="flex justify-center items-center p-12 text-slate-400 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin" /> Buscando dados do Express...
            </div>
          )}

          {isError && (
            <div className="p-6 text-center text-red-600 text-sm">
              Erro ao conectar ao servidor. Certifique-se de que o back-end está ativo.
            </div>
          )}

          {!isLoading && semesters?.length === 0 && (
            <div className="p-12 text-center text-slate-400 text-sm border-dashed m-4 border rounded-lg">
              Nenhum período cadastrado. Clique em "Novo Semestre Letivo" para começar.
            </div>
          )}

          {!isLoading && semesters?.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Identificação</TableHead>
                  <TableHead>Identificador Único (ID)</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {semesters.map((semester: any) => (
                  <TableRow key={semester.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <TableCell className="font-bold text-slate-900 dark:text-slate-100">
                      <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 px-3 py-1 rounded-lg text-xs border border-indigo-100/60 dark:border-indigo-900/30 shadow-sm">
                        {semester.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">{semester.id}</TableCell>
                    <TableCell className="text-right">
                      <Link 
                        to="/semestre/$id" 
                        params={{ id: semester.id }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-100 hover:bg-indigo-600 dark:bg-slate-800 text-slate-700 dark:text-slate-300 dark:hover:bg-indigo-600 dark:hover:text-white px-3 py-2 rounded-xl transition-all shadow-sm"
                      >
                        Acessar Panel <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      {/* COMPONENTES EXTERNOS INJETADOS */}
      {activeTab === 'cursos' && <AbaCursos />}
      {activeTab === 'disciplinas' && <AbaDisciplinas />}

    </div>
  );
}