import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArrowLeft, Users, BookOpen, MapPin, CalendarDays, Plus, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { Link } from '@tanstack/react-router';

export const Route = createFileRoute('/semestre/$id')({
  component: PainelSemestre,
});

function PainelSemestre() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('professores');
  
  // Estados para o formulário
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  
  // Controle de edição
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);

  // 1. Busca os detalhes do semestre
  const { data: semester, isLoading: loadingSemester } = useQuery({
    queryKey: ['semester', id],
    queryFn: async () => {
      const response = await api.get(`/semesters/${id}`);
      return response.data;
    },
  });

  // 2. Busca os professores
  const { data: teachers, isLoading: loadingTeachers } = useQuery({
    queryKey: ['teachers', id],
    queryFn: async () => {
      const response = await api.get('/teachers');
      return response.data;
    },
    enabled: activeTab === 'professores',
  });

  // 3. Mutation: Criar Professor
  const createTeacherMutation = useMutation({
    mutationFn: async (newTeacher: { name: string; email: string; SemesterId: string }) => {
      return await api.post('/teachers', newTeacher);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
      resetForm();
    },
  });

  // 4. Mutation: Editar Professor
  const updateTeacherMutation = useMutation({
    mutationFn: async ({ teacherId, name, email }: { teacherId: string; name: string; email: string }) => {
      return await api.put(`/teachers/${teacherId}`, { name, email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
      resetForm();
    },
  });

  // 5. Mutation: Excluir Professor
  const deleteTeacherMutation = useMutation({
    mutationFn: async (teacherId: string) => {
      return await api.delete(`/teachers/${teacherId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', id] });
    },
  });

  // Funções Auxiliares
  const resetForm = () => {
    setTeacherName('');
    setTeacherEmail('');
    setEditingTeacherId(null);
  };

  const handleStartEdit = (teacher: any) => {
    setEditingTeacherId(teacher.id);
    setTeacherName(teacher.name);
    setTeacherEmail(teacher.email);
  };

  const handleDelete = (teacherId: string, name: string) => {
    if (window.confirm(`Tem certeza que deseja excluir o(a) professor(a) ${name}?`)) {
      deleteTeacherMutation.mutate(teacherId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName || !teacherEmail) return;

    if (editingTeacherId) {
      updateTeacherMutation.mutate({
        teacherId: editingTeacherId,
        name: teacherName,
        email: teacherEmail,
      });
    } else {
      createTeacherMutation.mutate({
        name: teacherName,
        email: teacherEmail,
        SemesterId: id, // Passa o ID do semestre atual para vincular
      });
    }
  };

  const isSubmitting = createTeacherMutation.isPending || updateTeacherMutation.isPending;

  if (loadingSemester) {
    return <div className="p-8 text-center text-sm text-slate-500">Carregando painel do período...</div>;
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

      {/* Grid de Contadores */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Users className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Professores</p>
            <p className="text-xl font-bold text-slate-800">{teachers?.length || 0}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><BookOpen className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Disciplinas</p>
            <p className="text-xl font-bold text-slate-800">0</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><MapPin className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Salas / Labs</p>
            <p className="text-xl font-bold text-slate-800">0</p>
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
          className="pb-3 text-sm font-medium border-b-2 px-1 border-transparent text-slate-500 hover:text-slate-700"
        >
          Disciplinas
        </button>
        <button
          onClick={() => setActiveTab('salas')}
          className="pb-3 text-sm font-medium border-b-2 px-1 border-transparent text-slate-500 hover:text-slate-700"
        >
          Salas e Laboratórios
        </button>
      </div>

      {/* Conteúdo da Aba Ativa */}
      <div className="bg-white border rounded-xl p-6 shadow-sm min-h-[400px]">
        {activeTab === 'professores' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-6">
              
              {/* Formulário Dinâmico (Cadastro / Edição) */}
              <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-slate-800">
                    {editingTeacherId ? 'Editar Professor' : 'Cadastrar Professor'}
                  </h3>
                  {editingTeacherId && (
                    <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 p-1">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Nome Completo</label>
                    <input
                      type="text"
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm bg-white"
                      placeholder="Ex: Dr. Alan Turing"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">E-mail institucional</label>
                    <input
                      type="email"
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      className="w-full border rounded-lg p-2 text-sm bg-white"
                      placeholder="turing@universidade.edu"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full text-white rounded-lg p-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-60 ${
                      editingTeacherId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : editingTeacherId ? (
                      'Salvar Alterações'
                    ) : (
                      <>
                        <Plus className="w-4 h-4" /> Adicionar
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Tabela com Ações */}
              <div className="flex-1">
                {loadingTeachers ? (
                  <div className="text-center p-8 text-sm text-slate-400">Carregando professores...</div>
                ) : teachers?.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">
                    Nenhum professor cadastrado neste semestre ainda.
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b text-slate-700 font-medium">
                        <tr>
                          <th className="p-3">Nome</th>
                          <th className="p-3">E-mail</th>
                          <th className="p-3">Token de Acesso</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {teachers?.map((teacher: any) => (
                          <tr key={teacher.id} className="hover:bg-slate-50">
                            <td className="p-3 font-medium text-slate-900">{teacher.name}</td>
                            <td className="p-3 text-slate-600">{teacher.email}</td>
                            <td className="p-3 font-mono text-xs text-slate-400 select-all max-w-[150px] truncate">
                              {teacher.access_token}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => handleStartEdit(teacher)}
                                  className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                  title="Editar"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(teacher.id, teacher.name)}
                                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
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
      </div>
    </div>
  );
}