import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArrowLeft, Users, BookOpen, GraduationCap, CalendarDays, Plus, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { Link } from '@tanstack/react-router';

export const Route = createFileRoute('/semestre/$id')({
  component: PainelSemestre,
});

function PainelSemestre() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('professores');
  
  // =========================================================================
  // ESTADOS DO FORMULÁRIO DE PROFESSORES
  // =========================================================================
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);

  // =========================================================================
  // ESTADOS DO FORMULÁRIO DE DISCIPLINAS
  // =========================================================================
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectWorkload, setSubjectWorkload] = useState('1'); // Padrão DUCE
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);

  // =========================================================================
  // ESTADOS DO FORMULÁRIO DE TURMAS
  // =========================================================================
const [className, setClassName] = useState('');
const [classCode, setClassCode] = useState('');
const [classTurno, setClassTurno] = useState('Noite'); // Estado inicial padrão

  // =========================================================================
  // REQUISIÇÕES (GET)
  // =========================================================================
  const { data: semester, isLoading: loadingSemester } = useQuery({
    queryKey: ['semester', id],
    queryFn: async () => {
      const response = await api.get(`/semesters/${id}`);
      return response.data;
    },
  });

  const { data: teachers, isLoading: loadingTeachers } = useQuery({
    queryKey: ['teachers', id],
    queryFn: async () => {
      const response = await api.get('/teachers');
      return response.data;
    },
    enabled: activeTab === 'professores',
  });

  const { data: subjects, isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects', id],
    queryFn: async () => {
      const response = await api.get(`/subjects?semesterId=${id}`);
      return response.data;
    },
    enabled: activeTab === 'disciplinas',
  });

  const { data: classes, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes', id],
    queryFn: async () => {
      const response = await api.get(`/classes?semesterId=${id}`);
      return response.data;
    },
    enabled: activeTab === 'turmas',
  });

  // =========================================================================
  // MUTATIONS: PROFESSORES
  // =========================================================================
  const createTeacherMutation = useMutation({
    mutationFn: async (newTeacher: { name: string; email: string; SemesterId: string }) => {
      return await api.post('/teachers', newTeacher);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
      resetTeacherForm();
    },
  });

  const updateTeacherMutation = useMutation({
    mutationFn: async ({ teacherId, name, email }: { teacherId: string; name: string; email: string }) => {
      return await api.put(`/teachers/${teacherId}`, { name, email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
      resetTeacherForm();
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (teacherId: string) => {
      return await api.delete(`/teachers/${teacherId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
    },
  });

  // =========================================================================
  // MUTATIONS: DISCIPLINAS
  // =========================================================================
  const createSubjectMutation = useMutation({
    mutationFn: async (newSubject: { name: string; code: string; workload: number; SemesterId: string }) => {
      return await api.post('/subjects', newSubject);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects', id] });
      resetSubjectForm();
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (subjectId: string) => {
      return await api.delete(`/subjects/${subjectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects', id] });
    },
  });

  // =========================================================================
  // MUTATIONS: TURMAS
  // =========================================================================
  const createClassMutation = useMutation({
    mutationFn: async (newClass: { name: string; code: string; turno : string, SemesterId: string }) => {
      return await api.post('/classes', newClass);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes', id] });
      resetClassForm();
    },
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (classId: string) => {
      return await api.delete(`/classes/${classId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes', id] });
    },
  });

  // =========================================================================
  // FUNÇÕES AUXILIARES DE RESET E SUBMIT
  // =========================================================================
  const resetTeacherForm = () => {
    setTeacherName('');
    setTeacherEmail('');
    setEditingTeacherId(null);
  };

  const resetSubjectForm = () => {
    setSubjectName('');
    setSubjectCode('');
    setSubjectWorkload('1');
    setEditingSubjectId(null);
  };

  const resetClassForm = () => {
    setClassName('');
    setClassCode('');
    setClassTurno('Noite');
  };
  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName || !teacherEmail) return;

    if (editingTeacherId) {
      updateTeacherMutation.mutate({ teacherId: editingTeacherId, name: teacherName, email: teacherEmail });
    } else {
      createTeacherMutation.mutate({ name: teacherName, email: teacherEmail, SemesterId: id });
    }
  };

  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName || !subjectCode || !subjectWorkload) return;

    createSubjectMutation.mutate({
      name: subjectName,
      code: subjectCode,
      workload: parseInt(subjectWorkload),
      SemesterId: id
    });
  };

  const handleClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className || !classCode || !classTurno) return;

    createClassMutation.mutate({
      name: className,
      code: classCode,
      turno: classTurno, // Envia para o back-end
      SemesterId: id
    });
  };

  if (loadingSemester) {
    return <div className="p-8 text-center text-sm text-slate-500">A carregar o painel do período...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6 mt-6">
      {/* Topo do Painel */}
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
            Painel de Controle
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            Semestre Letivo: {semester?.name || 'Carregando...'}
          </h1>
        </div>
      </div>

      {/* Grid de Contadores Atualizados */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Users className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Professores</p>
            <p className="text-xl font-bold text-slate-800">{teachers?.length ?? '...'}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><BookOpen className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Disciplinas</p>
            <p className="text-xl font-bold text-slate-800">{subjects?.length ?? '...'}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><GraduationCap className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Turmas</p>
            <p className="text-xl font-bold text-slate-800">{classes?.length ?? '...'}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><CalendarDays className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Grades</p>
            <p className="text-xl font-bold text-slate-800">0</p>
          </div>
        </div>
      </div>

      {/* Navegação das Abas */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('professores')}
          className={`pb-3 text-sm font-medium border-b-2 px-1 transition-all ${
            activeTab === 'professores' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Professores
        </button>
        <button
          onClick={() => setActiveTab('disciplinas')}
          className={`pb-3 text-sm font-medium border-b-2 px-1 transition-all ${
            activeTab === 'disciplinas' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Disciplinas
        </button>
        <button
          onClick={() => setActiveTab('turmas')}
          className={`pb-3 text-sm font-medium border-b-2 px-1 transition-all ${
            activeTab === 'turmas' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Turmas
        </button>
      </div>

      {/* Conteúdo da Aba Ativa */}
      <div className="bg-white border rounded-xl p-6 shadow-sm min-h-[400px]">
        
        {/* ABA: PROFESSORES */}
        {activeTab === 'professores' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-slate-800">
                    {editingTeacherId ? 'Editar Professor' : 'Cadastrar Professor'}
                  </h3>
                  {editingTeacherId && (
                    <button onClick={resetTeacherForm} className="text-slate-400 hover:text-slate-600 p-1"><X className="w-4 h-4" /></button>
                  )}
                </div>
                <form onSubmit={handleTeacherSubmit} className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Nome Completo</label>
                    <input type="text" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="Ex: Dr. Alan Turing" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">E-mail institucional</label>
                    <input type="email" value={teacherEmail} onChange={(e) => setTeacherEmail(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="turing@universidade.edu" />
                  </div>
                  <button type="submit" disabled={createTeacherMutation.isPending || updateTeacherMutation.isPending} className="w-full text-white rounded-lg p-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center gap-2">
                    {createTeacherMutation.isPending || updateTeacherMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Adicionar</>}
                  </button>
                </form>
              </div>

              <div className="flex-1">
                {loadingTeachers ? (
                  <div className="text-center p-8 text-sm text-slate-400">A carregar professores...</div>
                ) : teachers?.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">Nenhum professor cadastrado neste semestre ainda.</div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b text-slate-700 font-medium">
                        <tr>
                          <th className="p-3">Nome</th>
                          <th className="p-3">E-mail</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {teachers?.map((teacher: any) => (
                          <tr key={teacher.id} className="hover:bg-slate-50">
                            <td className="p-3 font-medium text-slate-900">{teacher.name}</td>
                            <td className="p-3 text-slate-600">{teacher.email}</td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => { setEditingTeacherId(teacher.id); setTeacherName(teacher.name); setTeacherEmail(teacher.email); }} className="p-1.5 text-slate-500 hover:text-amber-600 rounded"><Pencil className="w-4 h-4" /></button>
                                <button onClick={() => { if (window.confirm(`Excluir ${teacher.name}?`)) deleteTeacherMutation.mutate(teacher.id); }} className="p-1.5 text-slate-500 hover:text-red-600 rounded"><Trash2 className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ABA: DISCIPLINAS */}
        {activeTab === 'disciplinas' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-4">
                <h3 className="font-semibold text-sm text-slate-800">Cadastrar Disciplina</h3>
                <form onSubmit={handleSubjectSubmit} className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Nome da Disciplina</label>
                    <input type="text" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="Ex: Estruturas de Dados" required />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Código / Sigla</label>
                    <input type="text" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="Ex: ED102" required />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Carga Horária</label>
                    <select value={subjectWorkload} onChange={(e) => setSubjectWorkload(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
                      <option value="1">1 Tempo semanal (15h) - DUCE</option>
                      <option value="2">2 Tempos semanais (30h)</option>
                      <option value="3">3 Tempos semanais (45h)</option>
                      <option value="4">4 Tempos semanais (60h / 80h)</option>
                      <option value="5">5 Tempos semanais (75h / 100h)</option>
                    </select>
                  </div>
                  <button type="submit" disabled={createSubjectMutation.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 text-sm font-medium flex items-center justify-center gap-2">
                    {createSubjectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Adicionar</>}
                  </button>
                </form>
              </div>

              <div className="flex-1">
                {loadingSubjects ? (
                  <div className="text-center p-8 text-sm text-slate-400">A carregar disciplinas...</div>
                ) : subjects?.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">Nenhuma disciplina cadastrada neste semestre ainda.</div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b text-slate-700 font-medium">
                        <tr>
                          <th className="p-3">Código</th>
                          <th className="p-3">Nome da Disciplina</th>
                          <th className="p-3">Carga Horária</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {subjects?.map((subject: any) => (
                          <tr key={subject.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono text-xs font-semibold text-indigo-600">{subject.code}</td>
                            <td className="p-3 font-medium text-slate-900">
                              <div className="flex items-center gap-2">
                                {subject.name}
                                {subject.workloadTempos === 1 && (
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">DUCE</span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-slate-600">{subject.workloadTempos} tempos ({subject.workloadHoras})</td>
                            <td className="p-3 text-center">
                              <button onClick={() => { if (window.confirm(`Excluir ${subject.name}?`)) deleteSubjectMutation.mutate(subject.id); }} className="p-1.5 text-slate-500 hover:text-red-600 rounded"><Trash2 className="w-4 h-4" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ABA: TURMAS */}
        {activeTab === 'turmas' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-6">
              
              {/* Formulário de Turma */}
              <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-4">
                <h3 className="font-semibold text-sm text-slate-800">Cadastrar Turma</h3>
                <form onSubmit={handleClassSubmit} className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Nome da Turma</label>
                    <input 
                      type="text" 
                      value={className} 
                      onChange={(e) => setClassName(e.target.value)} 
                      className="w-full border rounded-lg p-2 text-sm bg-white" 
                      placeholder="Ex: 3º Período Engenharia" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Código da Turma</label>
                    <input 
                      type="text" 
                      value={classCode} 
                      onChange={(e) => setClassCode(e.target.value)} 
                      className="w-full border rounded-lg p-2 text-sm bg-white" 
                      placeholder="Ex: ENG-3M" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Turno</label>
                    <select 
                      value={classTurno} 
                      onChange={(e) => setClassTurno(e.target.value)} 
                      className="w-full border rounded-lg p-2 text-sm bg-white"
                    >
                      <option value="Manhã">Manhã</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noite">Noite</option>
                    </select>
                  </div>
                  <button 
                    type="submit" 
                    disabled={createClassMutation.isPending} 
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 text-sm font-medium flex items-center justify-center gap-2"
                  >
                    {createClassMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Adicionar</>}
                  </button>
                </form>
              </div>

              {/* Tabela de Listagem de Turmas */}
              <div className="flex-1">
                {loadingClasses ? (
                  <div className="text-center p-8 text-sm text-slate-400">A carregar turmas...</div>
                ) : classes?.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">
                    Nenhuma turma cadastrada neste semestre ainda.
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b text-slate-700 font-medium">
                        <tr>
                          <th className="p-3">Código</th>
                          <th className="p-3">Nome da Turma</th>
                          <th className="p-3">Turno</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {classes?.map((classItem: any) => (
                          <tr key={classItem.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono text-xs font-semibold text-indigo-600">{classItem.code}</td>
                            <td className="p-3 font-medium text-slate-900">{classItem.name}</td>
                            <td className="p-3">
                              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                classItem.turno === 'Manhã' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                                classItem.turno === 'Tarde' ? 'bg-orange-50 text-orange-800 border border-orange-200' :
                                'bg-slate-800 text-slate-100'
                              }`}>
                                {classItem.turno}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <button 
                                onClick={() => { if (window.confirm(`Deseja mesmo excluir a turma ${classItem.name}?`)) deleteClassMutation.mutate(classItem.id); }} 
                                className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                                title="Excluir Turma"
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
          </div>
        )}

      </div>
    </div>
  );
}