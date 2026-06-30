import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { GraduationCap, BookOpen, Loader2, Plus, CalendarDays, Trash2, Search, Filter, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';

export function AbaCursos() {
  const queryClient = useQueryClient();

  // Estados para Criação de Curso
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Estados de Busca e Filtragem
  const [courseSearch, setCourseSearch] = useState('');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixPeriodFilter, setMatrixPeriodFilter] = useState('all');

  // Estados para Item da Matriz Curricular (Criação)
  const [matrixSubjectId, setMatrixSubjectId] = useState('');
  const [matrixPeriodo, setMatrixPeriodo] = useState('1');
  const [matrixTempos, setMatrixTempos] = useState('4');
  const [matrixDiaObrigatorio, setMatrixDiaObrigatorio] = useState('');
  const [matrixPodeDividir, setMatrixPodeDividir] = useState(false);
  const [tempoInicio, setTempoInicio] = useState(''); 
  const [isExclusiva, setIsExclusiva] = useState(false); 

  // Estados de Edição da Matriz (Modal)
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editPeriodo, setEditPeriodo] = useState('1');
  const [editTempos, setEditTempos] = useState('4');
  const [editDiaObrigatorio, setEditDiaObrigatorio] = useState('');
  const [editPodeDividir, setEditPodeDividir] = useState(false);
  const [editTempoInicio, setEditTempoInicio] = useState(''); 
  const [editIsExclusiva, setEditIsExclusiva] = useState(false);

  // Queries
  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  const { data: globalSubjects } = useQuery({
    queryKey: ['globalSubjects'],
    queryFn: async () => (await api.get('/subjects')).data, 
  });

  const { data: matrix, isLoading: loadingMatrix } = useQuery({
    queryKey: ['courseMatrix', selectedCourseId],
    queryFn: async () => {
      if (!selectedCourseId) return [];
      const response = await api.get(`/courses/${selectedCourseId}/matrix`);
      return response.data;
    },
    enabled: !!selectedCourseId,
  });

  // Mutations
  const createCourseMutation = useMutation({
    mutationFn: async (newCourse: { name: string; codigo: string }) => await api.post('/courses', newCourse),
    onSuccess: () => {
      toast.success('Curso criado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCourseName(''); setCourseCode('');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao criar curso'),
  });

  const addMatrixMutation = useMutation({
    mutationFn: async (payload: any) => await api.post(`/courses/${selectedCourseId}/matrix`, payload),
    onSuccess: () => {
      toast.success('Disciplina vinculada à matriz!');
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
      setMatrixSubjectId(''); 
      setMatrixDiaObrigatorio(''); 
      setMatrixPodeDividir(false);
      setTempoInicio('');
      setIsExclusiva(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao salvar na matriz'),
  });

  const removeMatrixMutation = useMutation({
    mutationFn: async (subjectId: string) => await api.delete(`/courses/${selectedCourseId}/matrix/${subjectId}`),
    onSuccess: () => {
      toast.success('Disciplina removida da matriz.');
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
    },
  });

  // Nova Mutation: Editar Vínculo da Matriz
  const editMatrixMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      return (await api.put(`/courses/${id}/matrix`, payload)).data;
    },
    onSuccess: () => {
      toast.success('Disciplina da matriz atualizada com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
      setEditingItem(null); // Fecha o modal de edição
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erro ao atualizar disciplina da matriz.');
    }
  });

  // Lógica de Filtragem
  const filteredCourses = courses?.filter((c: any) => 
    c.name.toLowerCase().includes(courseSearch.toLowerCase()) || 
    c.codigo.toLowerCase().includes(courseSearch.toLowerCase())
  ) || [];

  const filteredMatrix = matrix?.filter((sub: any) => {
    const matchesSearch = sub.nome.toLowerCase().includes(matrixSearch.toLowerCase()) || sub.codigo.toLowerCase().includes(matrixSearch.toLowerCase());
    const matchesPeriod = matrixPeriodFilter === 'all' || sub.CourseSubject.periodo_letivo.toString() === matrixPeriodFilter;
    return matchesSearch && matchesPeriod;
  }) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-slate-900 dark:text-slate-100">
      
      {/* LADO ESQUERDO: CRIAR E SELECIONAR CURSO */}
      <div className="space-y-4">
        <div className="border border-slate-200 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 p-4 rounded-xl space-y-3 shadow-sm">
          <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
            <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Criar Novo Curso
          </h3>
          <div className="space-y-2">
            <input 
              type="text" 
              placeholder="Nome (Ex: Engenharia de Software)" 
              value={courseName} 
              onChange={(e) => setCourseName(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
            <input 
              type="text" 
              placeholder="Sigla/Código (Ex: ES)" 
              value={courseCode} 
              onChange={(e) => setCourseCode(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 uppercase focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
            <button 
              onClick={() => createCourseMutation.mutate({ name: courseName, codigo: courseCode })}
              disabled={createCourseMutation.isPending || !courseName || !courseCode}
              className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold p-2 text-xs rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
            >
              {createCourseMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Adicionar Curso'}
            </button>
          </div>
        </div>

        {}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden shadow-sm flex flex-col">
          <div className="p-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider flex justify-between items-center">
            Cursos Cadastrados
            <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full text-[10px] font-black">{filteredCourses.length}</span>
          </div>
          
          {/* Barra de Pesquisa de Cursos */}
          <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input 
                type="text" 
                placeholder="Buscar curso por nome ou sigla..." 
                value={courseSearch} 
                onChange={(e) => setCourseSearch(e.target.value)} 
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 focus:border-indigo-400 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none" 
              />
            </div>
          </div>

          {loadingCourses ? (
            <p className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Carregando...</p>
          ) : filteredCourses.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">Nenhum curso encontrado.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[350px] overflow-y-auto">
              {filteredCourses.map((c: any) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCourseId(c.id)}
                  className={`w-full p-3 text-left transition-all flex items-center justify-between text-xs group border-l-4 ${
                    selectedCourseId === c.id 
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 font-bold text-indigo-900 dark:text-indigo-200' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-transparent'
                  }`}
                >
                  <span className="truncate pr-2">{c.name}</span>
                  <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                     selectedCourseId === c.id 
                      ? 'text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900' 
                      : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 group-hover:bg-white dark:group-hover:bg-slate-700'
                  }`}>{c.codigo}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* LADO DIREITO: VINCULAR DISCIPLINAS E VER A MATRIZ */}
      {}
      <div className="lg:col-span-2">
        {!selectedCourseId ? (
          <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-16 text-center text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-900 shadow-sm flex flex-col items-center justify-center min-h-[400px]">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Nenhum curso selecionado</p>
            <p className="max-w-xs leading-relaxed">Selecione um curso da lista à esquerda para carregar e gerenciar a sua Matriz Curricular base.</p>
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl shadow-sm overflow-hidden p-5 space-y-6">
            
            {/* Form de Vínculo na Matriz */}
            {}
            <div className="bg-slate-50/80 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 p-4 rounded-xl space-y-3.5">
              <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> Vincular Disciplina à Matriz
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Disciplina Pura</label>
                  <select 
                    value={matrixSubjectId} 
                    onChange={(e) => setMatrixSubjectId(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="" className="dark:bg-slate-850">Selecione a disciplina...</option>
                    {globalSubjects?.map((sub: any) => (
                      <option key={sub.id} value={sub.id} className="dark:bg-slate-850">{sub.codigo} - {sub.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Período Ideal</label>
                  <select 
                    value={matrixPeriodo} 
                    onChange={(e) => setMatrixPeriodo(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Carga (Tempos Semanais)</label>
                  <select 
                    value={matrixTempos} 
                    onChange={(e) => setMatrixTempos(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(t => <option key={t} value={t}>{t} Tempos {t === 1 ? '(DUCE)' : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Dia Fixo da Semana (Opcional)</label>
                  <select 
                    value={matrixDiaObrigatorio} 
                    onChange={(e) => setMatrixDiaObrigatorio(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    <option value="">Livre (Algoritmo decide)</option>
                    {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              
              {/* Campo de Horário Fixo */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Horário de Início (Opcional)</label>
                <select 
                  value={tempoInicio} 
                  onChange={(e) => setTempoInicio(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                >
                  <option value="">Livre (Qualquer horário)</option>
                  <option value="1">1º Horário</option>
                  <option value="2">2º Horário</option>
                  <option value="3">3º Horário</option>
                  <option value="4">4º Horário</option>
                  <option value="5">5º Horário</option>
                </select>
              </div>

              {/* Campo de Dia Exclusivo (Checkbox) */}
              <div className="flex items-center gap-2 mt-4 bg-white dark:bg-slate-800 p-3 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                <input 
                  type="checkbox" 
                  id="isExclusiva"
                  checked={isExclusiva} 
                  onChange={(e) => setIsExclusiva(e.target.checked)} 
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 dark:border-slate-600 focus:ring-indigo-500"
                />
                <label htmlFor="isExclusiva" className="text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <strong className="block text-slate-900 dark:text-slate-100">Bloquear dia exclusivo</strong>
                  Nenhuma outra matéria entrará no mesmo dia que esta disciplina
                </label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-3 border-t border-slate-200/60 dark:border-slate-800 gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                  <input type="checkbox" checked={matrixPodeDividir} onChange={(e) => setMatrixPodeDividir(e.target.checked)} className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 h-3.5 w-3.5 focus:ring-indigo-500" />
                  Permitir divisão em dias diferentes
                </label>
                <button
                  onClick={() => addMatrixMutation.mutate({
                    subjectId: matrixSubjectId,
                    carga_tempos: parseInt(matrixTempos),
                    periodo_letivo: parseInt(matrixPeriodo),
                    dia_obrigatorio: matrixDiaObrigatorio || null,
                    pode_dividir: matrixPodeDividir,
                    tempo_inicio: tempoInicio ? Number(tempoInicio) : null,
                    is_exclusiva: isExclusiva
                  })}
                  disabled={addMatrixMutation.isPending || !matrixSubjectId}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 text-xs rounded-lg flex items-center justify-center gap-2 shadow-sm disabled:opacity-40 transition-colors w-full sm:w-auto"
                >
                  {addMatrixMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  Salvar na Matriz
                </button>
              </div>
            </div>

            {/* Header com Filtros da Matriz Curricular */}
            {}
            <div className="pt-2">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-3">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Disciplinas da Matriz
                  {filteredMatrix.length > 0 && <span className="ml-2 text-[10px] font-normal lowercase text-slate-500 dark:text-slate-400">({filteredMatrix.length} listadas)</span>}
                </h4>
                
                {/* Controles de Filtro e Busca */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Buscar disciplina..." 
                      value={matrixSearch} 
                      onChange={(e) => setMatrixSearch(e.target.value)} 
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950/40 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 transition-all outline-none" 
                    />
                  </div>
                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <select 
                      value={matrixPeriodFilter} 
                      onChange={(e) => setMatrixPeriodFilter(e.target.value)} 
                      className="pl-8 pr-6 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-100 text-slate-700 dark:text-slate-300 appearance-none cursor-pointer"
                    >
                      <option value="all">Todos Períodos</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {loadingMatrix ? (
                <div className="py-12 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/40 flex justify-center items-center gap-2 text-slate-400 dark:text-slate-500 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" /> Carregando matriz...
                </div>
              ) : !matrix || matrix.length === 0 ? (
                <div className="py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-xs gap-2">
                  <BookOpen className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                  Este curso ainda não possui disciplinas associadas.
                </div>
              ) : filteredMatrix.length === 0 ? (
                <div className="py-10 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/40 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 text-xs gap-1">
                  <Search className="w-5 h-5 text-slate-300 dark:text-slate-600 mb-1" />
                  Nenhuma disciplina encontrada para estes filtros.
                  <button onClick={() => {setMatrixSearch(''); setMatrixPeriodFilter('all');}} className="text-indigo-600 dark:text-indigo-400 hover:underline mt-1 font-medium">Limpar filtros</button>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-850 rounded-xl overflow-hidden shadow-sm">
                  <div className="max-h-[500px] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400 text-[10px] uppercase sticky top-0 z-10 shadow-sm">
                        <tr>
                          <th className="p-3 whitespace-nowrap">Período</th>
                          <th className="p-3 whitespace-nowrap">Sigla</th>
                          <th className="p-3">Nome da Disciplina</th>
                          <th className="p-3 text-center whitespace-nowrap">Tempos</th>
                          <th className="p-3 text-center whitespace-nowrap">Dia/Hora Fixos</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 text-xs bg-white dark:bg-slate-900">
                        {filteredMatrix.map((sub: any) => (
                          <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors group">
                            <td className="p-3 font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">{sub.CourseSubject.periodo_letivo}º Período</td>
                            <td className="p-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">{sub.codigo}</td>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {sub.nome}
                                  {sub.CourseSubject.pode_dividir && (
                                    <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-900/50 whitespace-nowrap">Divisível</span>
                                  )}
                                </div>
                                {(sub.CourseSubject.tempo_inicio || sub.CourseSubject.is_exclusiva) && (
                                  <div className="flex gap-1.5 items-center flex-wrap">
                                    {sub.CourseSubject.tempo_inicio && (
                                      <span className="text-[9px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded whitespace-nowrap">A partir do {sub.CourseSubject.tempo_inicio}º Tempo</span>
                                    )}
                                    {sub.CourseSubject.is_exclusiva && (
                                      <span className="text-[9px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/50 px-1.5 py-0.5 rounded whitespace-nowrap">Dia Exclusivo</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300">{sub.CourseSubject.carga_tempos}t</td>
                            <td className="p-3 text-center">
                              {sub.CourseSubject.dia_obrigatorio ? (
                                <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50 font-extrabold px-2 py-1 rounded text-[10px] inline-flex items-center gap-1 whitespace-nowrap shadow-sm">
                                  <CalendarDays className="w-3 h-3" /> {sub.CourseSubject.dia_obrigatorio}
                                </span>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500 italic font-light text-[11px]">Livre</span>
                              )}
                            </td>
                            <td className="p-3 text-center flex items-center justify-center gap-1.5">
                              {/* Botão de Edição */}
                              <button 
                                onClick={() => {
                                  setEditingItem(sub);
                                  setEditPeriodo(sub.CourseSubject.periodo_letivo.toString());
                                  setEditTempos(sub.CourseSubject.carga_tempos.toString());
                                  setEditDiaObrigatorio(sub.CourseSubject.dia_obrigatorio || '');
                                  setEditPodeDividir(sub.CourseSubject.pode_dividir);
                                  setEditTempoInicio(sub.CourseSubject.tempo_inicio?.toString() || '');
                                  setEditIsExclusiva(sub.CourseSubject.is_exclusiva || false);
                                }}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                title="Editar Disciplina na Matriz"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              
                              {/* Botão de Exclusão */}
                              <button 
                                onClick={() => { if(confirm(`Remover ${sub.nome} da matriz?`)) removeMatrixMutation.mutate(sub.id); }}
                                className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                title="Remover da Matriz"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* MODAL DE EDIÇÃO DE DISCIPLINA DA MATRIZ */}
      {}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-lg w-full border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-slate-900 dark:text-slate-100">
            <div className="bg-slate-900 dark:bg-slate-950 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm">Editar Disciplina na Matriz</h3>
              </div>
              <button 
                onClick={() => setEditingItem(null)} 
                className="p-1 hover:bg-slate-800 dark:hover:bg-slate-900 rounded transition-colors text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50">
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Disciplina Selecionada</p>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-xs mt-0.5">{editingItem.codigo} - {editingItem.nome}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Período Ideal</label>
                  <select 
                    value={editPeriodo} 
                    onChange={(e) => setEditPeriodo(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Carga (Tempos Semanais)</label>
                  <select 
                    value={editTempos} 
                    onChange={(e) => setEditTempos(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(t => <option key={t} value={t}>{t} Tempos {t === 1 ? '(DUCE)' : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Dia Fixo da Semana (Opcional)</label>
                  <select 
                    value={editDiaObrigatorio} 
                    onChange={(e) => setEditDiaObrigatorio(e.target.value)} 
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    <option value="">Livre (Algoritmo decide)</option>
                    {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Horário de Início (Opcional)</label>
                  <select 
                    value={editTempoInicio} 
                    onChange={(e) => setEditTempoInicio(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
                  >
                    <option value="">Livre (Qualquer horário)</option>
                    <option value="1">1º Horário</option>
                    <option value="2">2º Horário</option>
                    <option value="3">3º Horário</option>
                    <option value="4">4º Horário</option>
                    <option value="5">5º Horário</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <input 
                    type="checkbox" 
                    id="editIsExclusiva"
                    checked={editIsExclusiva} 
                    onChange={(e) => setEditIsExclusiva(e.target.checked)} 
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 dark:border-slate-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="editIsExclusiva" className="text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <strong className="block text-slate-900 dark:text-slate-100">Bloquear dia exclusivo</strong>
                    Nenhuma outra matéria entrará no mesmo dia que esta disciplina
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer select-none p-1">
                  <input type="checkbox" checked={editPodeDividir} onChange={(e) => setEditPodeDividir(e.target.checked)} className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 h-3.5 w-3.5 focus:ring-indigo-500" />
                  Permitir divisão em dias diferentes
                </label>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 px-5 py-3 border-t border-slate-100 dark:border-slate-800/60 flex justify-end gap-2">
              <button 
                onClick={() => setEditingItem(null)} 
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={() => editMatrixMutation.mutate({
                  id: editingItem.CourseSubject.id,
                  payload: {
                    carga_tempos: parseInt(editTempos),
                    periodo_letivo: parseInt(editPeriodo),
                    dia_obrigatorio: editDiaObrigatorio || null,
                    pode_dividir: editPodeDividir,
                    tempo_inicio: editTempoInicio ? Number(editTempoInicio) : null,
                    is_exclusiva: editIsExclusiva
                  }
                })}
                disabled={editMatrixMutation.isPending}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {editMatrixMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}