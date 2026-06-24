import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { createSemesterSchema, type CreateSemesterInput } from '@/validators/semesterValidator';
import { Calendar, Plus, Loader2, ArrowRight } from 'lucide-react';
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

// Importação das Abas Separadas
import { AbaDisciplinas } from './components/AbaDisciplinas';
import { AbaCursos } from './components/AbaCursos';

export const Route = createFileRoute('/')({
  component: DashboardSemestres,
});

function DashboardSemestres() {
  const queryClient = useQueryClient();
  
  // =========================================================================
  // ESTADOS (APENAS O NECESSÁRIO PARA ABA DE SEMESTRES E CONTROLE GERAL)
  // =========================================================================
  const [activeTab, setActiveTab] = useState<'semestres' | 'cursos' | 'disciplinas'>('semestres');
  const [newSemesterName, setNewSemesterName] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // =========================================================================
  // QUERIES E MUTATIONS (APENAS PARA SEMESTRES)
  // =========================================================================
  const { data: semesters, isLoading, isError } = useQuery({
    queryKey: ['semesters'],
    queryFn: async () => (await api.get('/semesters')).data,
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

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6 mt-6">
      
      {/* Cabeçalho Superior */}
      <div className="flex justify-between items-center border-b pb-5">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Gerenciador de Horários</h1>
          <p className="text-slate-500 text-sm mt-1">Gerencie os períodos ativos e a estrutura básica das matrizes curriculares dos cursos.</p>
        </div>

        {activeTab === 'semestres' && (
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <button className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Novo Semestre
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
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('semestres')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all ${
            activeTab === 'semestres' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Períodos Letivos (Semestres)
        </button>
        <button
          onClick={() => setActiveTab('cursos')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all ${
            activeTab === 'cursos' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Cursos & Matrizes Base
        </button>
        <button
          onClick={() => setActiveTab('disciplinas')}
          className={`pb-3 text-sm font-semibold border-b-2 px-1 transition-all ${
            activeTab === 'disciplinas' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Catálogo de Disciplinas (Global)
        </button>
      </div>

      {/* CONTEÚDO RENDERIZADO VIA CONTROLE DE ESTADO DA ABA */}
      {activeTab === 'semestres' && (
        <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-slate-50/70 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-500" />
            <h2 className="font-semibold text-slate-700 text-sm">Períodos Letivos Ativos</h2>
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
              Nenhum período cadastrado. Clique em "Novo Semestre" para começar.
            </div>
          )}

          {!isLoading && semesters?.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">Identificação</TableHead>
                  <TableHead>Identificador Único (ID)</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {semesters.map((semester: any) => (
                  <TableRow key={semester.id} className="group">
                    <TableCell className="font-bold text-slate-900">
                      <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md text-xs">
                        {semester.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">{semester.id}</TableCell>
                    <TableCell className="text-right">
                      <Link 
                        to="/semestre/$id" 
                        params={{ id: semester.id }}
                        className="inline-flex items-center gap-1 text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-md hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                      >
                        Acessar Painel <ArrowRight className="w-3.5 h-3.5" />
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