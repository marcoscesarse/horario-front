import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, BookOpen, Trash2, GraduationCap, Calendar, Divide } from 'lucide-react';

export const Route = createFileRoute('/cursos')({
  component: GerenciamentoCursos,
});

const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function GerenciamentoCursos() {
  const queryClient = useQueryClient();
  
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
  // QUERIES E MUTATIONS
  // =========================================================================
  
  // 1. Busca todos os cursos
  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  // 2. Busca todas as disciplinas globais (para o select da matriz)
  const { data: globalSubjects } = useQuery({
    queryKey: ['globalSubjects'],
    // Ajuste o endpoint se suas disciplinas puras ficarem em outra rota global
    queryFn: async () => (await api.get('/subjects/global')).data, 
  });

  // 3. Busca a matriz do curso selecionado
  const { data: matrix, isLoading: loadingMatrix } = useQuery({
    queryKey: ['courseMatrix', selectedCourseId],
    queryFn: async () => {
      if (!selectedCourseId) return [];
      const response = await api.get(`/courses/${selectedCourseId}/matrix`);
      return response.data;
    },
    enabled: !!selectedCourseId,
  });

  // Criar Curso
  const createCourseMutation = useMutation({
    mutationFn: async (newCourse: { name: string; codigo: string }) => await api.post('/courses', newCourse),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCourseName(''); setCourseCode('');
    },
    onError: (err: any) => alert(err.response?.data?.error || 'Erro ao criar curso'),
  });

  // Adicionar/Atualizar Item na Matriz
  const addMatrixMutation = useMutation({
    mutationFn: async (payload: any) => await api.post(`/courses/${selectedCourseId}/matrix`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] });
      setMatrixSubjectId(''); setMatrixDiaObrigatorio(''); setMatrixPodeDividir(false);
    },
  });

  // Remover Item da Matriz
  const removeMatrixMutation = useMutation({
    mutationFn: async (subjectId: string) => await api.delete(`/courses/${selectedCourseId}/matrix/${subjectId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['courseMatrix', selectedCourseId] }),
  });

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6 mt-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <GraduationCap className="w-7 h-7 text-indigo-600" />
          Estrutura de Cursos e Matrizes Curriculares
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Cadastre os cursos da instituição e defina quais disciplinas pertencem a cada período letivo, suas cargas horárias e dias específicos.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* COLUNA 1: CADASTRO E LISTA DE CURSOS */}
        <div className="space-y-4">
          <div className="border bg-slate-50 p-4 rounded-xl space-y-3">
            <h3 className="font-semibold text-sm text-slate-800">Criar Novo Curso</h3>
            <div className="space-y-2">
              <input type="text" placeholder="Nome (Ex: Engenharia de Software)" value={courseName} onChange={(e) => setCourseName(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" />
              <input type="text" placeholder="Sigla/Código (Ex: ES)" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white uppercase" />
              <button 
                onClick={() => createCourseMutation.mutate({ name: courseName, codigo: courseCode })}
                disabled={createCourseMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium p-2 text-sm rounded-lg flex items-center justify-center gap-2"
              >
                {createCourseMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Adicionar Curso</>}
              </button>
            </div>
          </div>

          <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
            <div className="p-3 bg-slate-50 border-b font-medium text-xs text-slate-500 uppercase tracking-wider">Cursos Ativos</div>
            {loadingCourses ? (
              <p className="p-4 text-center text-sm text-slate-400">Carregando...</p>
            ) : courses?.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-400">Nenhum curso cadastrado.</p>
            ) : (
              <div className="divide-y">
                {courses?.map((c: any) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCourseId(c.id)}
                    className={`w-full p-3 text-left transition-all flex items-center justify-between text-sm ${
                      selectedCourseId === c.id ? 'bg-indigo-50/70 border-l-4 border-indigo-600 font-semibold text-indigo-900' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className="font-mono text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded font-bold">{c.codigo}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COLUNA 2 e 3: VISUALIZAÇÃO E GERENCIAMENTO DA MATRIZ */}
        <div className="lg:col-span-2">
          {!selectedCourseId ? (
            <div className="border border-dashed rounded-xl p-16 text-center text-slate-400 text-sm">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              Selecione um curso da lista à esquerda para gerenciar a sua Matriz Curricular.
            </div>
          ) : (
            <div className="border bg-white rounded-xl shadow-sm overflow-hidden space-y-6 p-6">
              
              {/* Painel de Inserção na Matriz */}
              <div className="bg-slate-50 border p-4 rounded-xl space-y-4">
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-600" /> Vicular Disciplina à Grade do Curso
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 font-medium block mb-1">Disciplina</label>
                    <select value={matrixSubjectId} onChange={(e) => setMatrixSubjectId(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                      <option value="">Selecione...</option>
                      {globalSubjects?.map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.codigo} - {sub.nome}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 font-medium block mb-1">Período Ideal (Semestre)</label>
                    <select value={matrixPeriodo} onChange={(e) => setMatrixPeriodo(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 font-medium block mb-1">Carga Horária (Tempos semanais)</label>
                    <select value={matrixTempos} onChange={(e) => setMatrixTempos(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                      {[1, 2, 3, 4, 5, 6].map(t => <option key={t} value={t}>{t} Tempos {t === 1 ? '(DUCE)' : ''}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 font-medium block mb-1">Dia Fixo Obrigatório (Opcional)</label>
                    <select value={matrixDiaObrigatorio} onChange={(e) => setMatrixDiaObrigatorio(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                      <option value="">Livre (Definido pelo algoritmo)</option>
                      {DIAS_SEMANA.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                    <input type="checkbox" checked={matrixPodeDividir} onChange={(e) => setMatrixPodeDividir(e.target.checked)} className="rounded border-slate-300 text-indigo-600 h-4 w-4" />
                    Permitir que o algoritmo divida essa carga em dias diferentes?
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
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 text-xs rounded-lg flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                  >
                    {addMatrixMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    Salvar na Matriz
                  </button>
                </div>
              </div>

              {/* Listagem da Grade Atual */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800">Grade Curricular Atual</h3>
                {loadingMatrix ? (
                  <p className="text-sm text-slate-400 py-6 text-center">Carregando matriz...</p>
                ) : !matrix || matrix.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6 text-center border border-dashed rounded-xl">Este curso ainda não possui disciplinas associadas na sua matriz.</p>
                ) : (
                  <div className="border rounded-xl overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b font-medium text-slate-600 text-xs uppercase">
                        <tr>
                          <th className="p-3">Período</th>
                          <th className="p-3">Código</th>
                          <th className="p-3">Disciplina</th>
                          <th className="p-3 text-center">Tempos</th>
                          <th className="p-3 text-center">Dia Fixo</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-slate-700">
                        {matrix.map((sub: any) => (
                          <tr key={sub.id} className="hover:bg-slate-50/50">
                            <td className="p-3 font-semibold text-indigo-600">{sub.CourseSubject.periodo_letivo}º Período</td>
                            <td className="p-3 font-mono text-xs">{sub.codigo}</td>
                            <td className="p-3 font-medium text-slate-900">
                              <div className="flex items-center gap-2">
                                {sub.nome}
                                {sub.CourseSubject.pode_dividir && (
                                  <span className="text-[9px] font-bold tracking-wide uppercase text-blue-700 bg-blue-50 border border-blue-200 px-1.5 rounded" title="Permite divisão">
                                    <Divide className="w-2.5 h-2.5 inline mr-0.5" /> Divisível
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center font-medium">{sub.CourseSubject.carga_tempos}t</td>
                            <td className="p-3 text-center">
                              {sub.CourseSubject.dia_obrigatorio ? (
                                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 font-bold px-2 py-0.5 rounded text-[11px]">
                                  <Calendar className="w-3 h-3" /> {sub.CourseSubject.dia_obrigatorio}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-light italic text-xs">Livre</span>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <button 
                                onClick={() => { if(confirm(`Remover ${sub.nome} da matriz?`)) removeMatrixMutation.mutate(sub.id); }}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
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
    </div>
  );
}