import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { createSemesterSchema, type CreateSemesterInput } from '@/validators/semesterValidator';
import { Calendar, Plus, Loader2, ArrowRight, GraduationCap, BookOpen, Trash2, CalendarDays } from 'lucide-react';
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

import { AbaDisciplinas } from './components/AbaDisciplinas';
export const Route = createFileRoute('/')({
  component: DashboardSemestres,
});

function DashboardSemestres() {
  const queryClient = useQueryClient();
  
  // =========================================================================
  // ESTADOS ORIGINAIS + NOVOS ESTADOS (CURSO, MATRIZ E CATALOGO)
  // =========================================================================
  const [activeTab, setActiveTab] = useState<'semestres' | 'cursos' | 'disciplinas'>('semestres');
  const [newSemesterName, setNewSemesterName] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Estados para Criação de Disciplinas Globais
  const [globalSubNome, setGlobalSubNome] = useState('');
  const [globalSubCodigo, setGlobalSubCodigo] = useState('');

  // Estados para Criação de Curso
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Estados para Item da Matriz Curricular
  const [matrixSubjectId, setMatrixSubjectId] = useState('');
  const [matrixPeriodo, setMatrixPeriodo] = useState('1');
  const [matrixTempos, setMatrixTempos] = useState('4');
  const [matrixDiaObrigatorio, setMatrixDiaObrigatorio] = useState('');
  const [matrixPodeDividir, setMatrixPodeDividir] = useState(false);

  // =========================================================================
  // QUERIES E MUTATIONS (SEMESTRES, CURSOS E CATALOGO GLOBAL)
  // =========================================================================
  
  // 1. Semestres (Original)
  const { data: semesters, isLoading, isError } = useQuery({
    queryKey: ['semesters'],
    queryFn: async () => (await api.get('/semesters')).data,
  });

  // 2. Cursos (Novo)
  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  // 3. Disciplinas Puras Globais (Novo)
  const { data: globalSubjects, isLoading: loadingGlobalSubjects } = useQuery({
    queryKey: ['globalSubjects'],
    queryFn: async () => (await api.get('/subjects')).data, 
  });

  // 4. Matriz Curricular do Curso Selecionado (Novo)
  const { data: matrix, isLoading: loadingMatrix } = useQuery({
    queryKey: ['courseMatrix', selectedCourseId],
    queryFn: async () => {
      if (!selectedCourseId) return [];
      const response = await api.get(`/courses/${selectedCourseId}/matrix`);
      return response.data;
    },
    enabled: !!selectedCourseId,
  });

  // Mutation: Criar Semestre (Original)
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

  // Mutation: Criar Curso (Novo)
  const createCourseMutation = useMutation({
    mutationFn: async (newCourse: { name: string; codigo: string }) => await api.post('/courses', newCourse),
    onSuccess: () => {
      toast.success('Curso criado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCourseName(''); setCourseCode('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao criar curso'),
  });

  // Mutation: Vincular à Matriz (Novo)
  const addMatrixMutation = useMutation({
    mutationFn: async (payload: any) => await api.post(`/courses/${selectedCourseId}/matrix`, payload),
    onSuccess: () => {
      toast.success('Disciplina vinculada à matriz!');
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
      setMatrixSubjectId(''); setMatrixDiaObrigatorio(''); setMatrixPodeDividir(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao salvar na matriz'),
  });

  // Mutation: Remover da Matriz (Novo)
  const removeMatrixMutation = useMutation({
    mutationFn: async (subjectId: string) => await api.delete(`/courses/${selectedCourseId}/matrix/${subjectId}`),
    onSuccess: () => {
      toast.success('Disciplina removida da matriz.');
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
    },
  });

  // Mutation: Criar Disciplina Global (Novo)
  const createGlobalSubjectMutation = useMutation({
    mutationFn: async (newSub: { nome: string; codigo: string }) => await api.post('/subjects', newSub),
    onSuccess: () => {
      toast.success('Disciplina adicionada ao catálogo global!');
      queryClient.invalidateQueries({ queryKey: ['globalSubjects'] });
      setGlobalSubNome(''); setGlobalSubCodigo('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao cadastrar disciplina'),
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

      {activeTab === 'cursos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* LADO ESQUERDO: CRIAR E SELECIONAR CURSO */}
          <div className="space-y-4">
            <div className="border bg-slate-50/60 p-4 rounded-xl space-y-3 shadow-sm">
              <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <GraduationCap className="w-4 h-4 text-indigo-600" /> Criar Novo Curso
              </h3>
              <div className="space-y-2">
                <input type="text" placeholder="Nome (Ex: Engenharia de Software)" value={courseName} onChange={(e) => setCourseName(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500" />
                <input type="text" placeholder="Sigla/Código (Ex: ES)" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white uppercase focus:outline-indigo-500" />
                <button 
                  onClick={() => createCourseMutation.mutate({ name: courseName, codigo: courseCode })}
                  disabled={createCourseMutation.isPending || !courseName || !courseCode}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold p-2 text-xs rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
                >
                  {createCourseMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Adicionar Curso'}
                </button>
              </div>
            </div>

            <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
              <div className="p-3 bg-slate-50 border-b font-bold text-xs text-slate-500 uppercase tracking-wider">Cursos Cadastrados</div>
              {loadingCourses ? (
                <p className="p-4 text-center text-xs text-slate-400">Carregando...</p>
              ) : courses?.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-400">Nenhum curso na base.</p>
              ) : (
                <div className="divide-y max-h-72 overflow-y-auto">
                  {courses?.map((c: any) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCourseId(c.id)}
                      className={`w-full p-3 text-left transition-all flex items-center justify-between text-xs ${
                        selectedCourseId === c.id ? 'bg-indigo-50/70 border-l-4 border-indigo-600 font-bold text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>{c.name}</span>
                      <span className="font-mono text-[10px] text-indigo-600 bg-white border border-indigo-100 px-1.5 py-0.5 rounded font-bold">{c.codigo}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* LADO DIREITO: VINCULAR DISCIPLINAS E VER A MATRIZ */}
          <div className="lg:col-span-2">
            {!selectedCourseId ? (
              <div className="border border-dashed rounded-xl p-16 text-center text-slate-400 text-xs bg-white shadow-sm flex flex-col items-center justify-center min-h-[300px]">
                <BookOpen className="w-8 h-8 text-slate-300 mb-2" />
                Selecione um curso da lista à esquerda para carregar e gerenciar a sua Matriz Curricular base.
              </div>
            ) : (
              <div className="border bg-white rounded-xl shadow-sm overflow-hidden p-5 space-y-5">
                
                {/* Form de Vínculo na Matriz */}
                <div className="bg-slate-50/80 border p-4 rounded-xl space-y-3.5">
                  <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-600" /> Vincular Disciplina à Matriz
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Disciplina Pura</label>
                      <select value={matrixSubjectId} onChange={(e) => setMatrixSubjectId(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500">
                        <option value="">Selecione...</option>
                        {globalSubjects?.map((sub: any) => (
                          <option key={sub.id} value={sub.id}>{sub.codigo} - {sub.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Período Ideal</label>
                      <select value={matrixPeriodo} onChange={(e) => setMatrixPeriodo(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Carga (Tempos Semanais)</label>
                      <select value={matrixTempos} onChange={(e) => setMatrixTempos(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500">
                        {[1, 2, 3, 4, 5, 6].map(t => <option key={t} value={t}>{t} Tempos {t === 1 ? '(DUCE)' : ''}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Dia Fixo da Semana (Opcional)</label>
                      <select value={matrixDiaObrigatorio} onChange={(e) => setMatrixDiaObrigatorio(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500">
                        <option value="">Livre (Algoritmo decide)</option>
                        {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                      <input type="checkbox" checked={matrixPodeDividir} onChange={(e) => setMatrixPodeDividir(e.target.checked)} className="rounded border-slate-300 text-indigo-600 h-3.5 w-3.5" />
                      Permitir divisão dos tempos em dias diferentes
                    </label>
                    <button
                      onClick={() => addMatrixMutation.mutate({
                        subjectId: matrixSubjectId,
                        carga_tempos: parseInt(matrixTempos),
                        periodo_letivo: parseInt(matrixPeriodo),
                        dia_obrigatorio: matrixDiaObrigatorio || null,
                        pode_dividir: matrixPodeDividir
                      })}
                      disabled={addMatrixMutation.isPending || !matrixSubjectId}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-1.5 text-xs rounded-lg flex items-center gap-1 shadow-sm disabled:opacity-40 transition-colors"
                    >
                      {addMatrixMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                      Salvar na Matriz
                    </button>
                  </div>
                </div>

                {/* Tabela de Exibição da Matriz Curricular */}
                <div className="space-y-2">
                  <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">Disciplinas da Matriz Curricular</h4>
                  {loadingMatrix ? (
                    <p className="text-xs text-slate-400 py-6 text-center">Carregando disciplinas...</p>
                  ) : !matrix || matrix.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center border border-dashed rounded-xl">Este curso ainda não possui disciplinas associadas.</p>
                  ) : (
                    <div className="border rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 border-b font-bold text-slate-500 text-[10px] uppercase">
                          <tr>
                            <th className="p-2.5">Período</th>
                            <th className="p-2.5">Sigla</th>
                            <th className="p-2.5">Nome da Disciplina</th>
                            <th className="p-2.5 text-center">Tempos</th>
                            <th className="p-3 text-center">Dia Fixo</th>
                            <th className="p-2.5 text-center">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-slate-700 text-xs">
                          {matrix.map((sub: any) => (
                            <tr key={sub.id} className="hover:bg-slate-50/50">
                              <td className="p-2.5 font-bold text-indigo-600">{sub.CourseSubject.periodo_letivo}º Período</td>
                              <td className="p-2.5 font-mono text-[11px] text-slate-500">{sub.codigo}</td>
                              <td className="p-2.5 font-medium text-slate-900">
                                <div className="flex items-center gap-1.5">
                                  {sub.nome}
                                  {sub.CourseSubject.pode_dividir && (
                                    <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1 rounded border border-blue-100">Divisível</span>
                                  )}
                                </div>
                              </td>
                              <td className="p-2.5 text-center font-bold">{sub.CourseSubject.carga_tempos}t</td>
                              <td className="p-2.5 text-center">
                                {sub.CourseSubject.dia_obrigatorio ? (
                                  <span className="bg-amber-50 text-amber-700 border border-amber-200 font-extrabold px-1.5 py-0.5 rounded text-[10px] inline-flex items-center gap-0.5">
                                    <CalendarDays className="w-2.5 h-2.5" /> {sub.CourseSubject.dia_obrigatorio}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 italic font-light text-[11px]">Livre</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                <button 
                                  onClick={() => { if(confirm(`Remover ${sub.nome} da matriz?`)) removeMatrixMutation.mutate(sub.id); }}
                                  className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: CATÁLOGO GLOBAL DE DISCIPLINAS */}
      {activeTab === 'disciplinas' &&  < AbaDisciplinas />}

    </div>
  );
}