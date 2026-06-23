import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, Pencil, Trash2, X } from 'lucide-react';

export function AbaProfessores({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);

  // Busca os professores associados a este semestre
  const { data: teachers, isLoading } = useQuery({
    queryKey: ['teachers', semesterId],
    queryFn: async () => {
      const response = await api.get(`/teachers/semester/${semesterId}`);
      return response.data;
    },
  });

  const createTeacherMutation = useMutation({
    mutationFn: async (newTeacher: { name: string; email: string; SemesterId: string }) => {
      return await api.post('/teachers', newTeacher);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
      resetForm();
    },
  });

  const updateTeacherMutation = useMutation({
    mutationFn: async ({ id, name, email }: { id: string; name: string; email: string }) => {
      return await api.put(`/teachers/${id}`, { name, email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
      resetForm();
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/teachers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
  });

  const resetForm = () => {
    setTeacherName('');
    setTeacherEmail('');
    setEditingTeacherId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName || !teacherEmail) return;

    if (editingTeacherId) {
      updateTeacherMutation.mutate({ id: editingTeacherId, name: teacherName, email: teacherEmail });
    } else {
      createTeacherMutation.mutate({ name: teacherName, email: teacherEmail, SemesterId: semesterId });
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Formulário Lateral */}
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
            <input type="text" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="Ex: Dr. Alan Turing" required />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">E-mail institucional</label>
            <input type="email" value={teacherEmail} onChange={(e) => setTeacherEmail(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white" placeholder="turing@universidade.edu" required />
          </div>
          <button type="submit" disabled={createTeacherMutation.isPending || updateTeacherMutation.isPending} className="w-full text-white rounded-lg p-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center gap-2">
            {createTeacherMutation.isPending || updateTeacherMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Gravar</>}
          </button>
        </form>
      </div>

      {/* Tabela de Listagem */}
      <div className="flex-1">
        {isLoading ? (
          <div className="text-center p-8 text-sm text-slate-400">Carregando professores...</div>
        ) : teachers?.length === 0 ? (
          <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">Nenhum professor cadastrado.</div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-slate-700 font-medium">
                <tr>
                  <th className="p-3">Nome</th>
                  <th className="p-3">E-mail</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Link</th>
                  <th className="p-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {teachers?.map((teacher: any) => {
                  const linkPublico = `${window.location.origin}/public/prof/${teacher.access_token}`;
                  const jaPreencheu = !!teacher.TeacherPreference;

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50">
                      <td className="p-3 font-medium text-slate-900">{teacher.name}</td>
                      <td className="p-3 text-slate-600">{teacher.email}</td>
                      <td className="p-3 text-center">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${jaPreencheu ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                          {jaPreencheu ? 'Preenchido' : 'Pendente'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(linkPublico);
                            alert(`Link copiado para ${teacher.name}!`);
                          }}
                          className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 border px-2 py-1 rounded-lg font-medium text-slate-600"
                        >
                          Copiar Link
                        </button>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => { setEditingTeacherId(teacher.id); setTeacherName(teacher.name); setTeacherEmail(teacher.email); }} className="p-1.5 text-slate-500 hover:text-amber-600 rounded"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => { if (window.confirm(`Excluir ${teacher.name}?`)) deleteTeacherMutation.mutate(teacher.id); }} className="p-1.5 text-slate-500 hover:text-red-600 rounded"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}