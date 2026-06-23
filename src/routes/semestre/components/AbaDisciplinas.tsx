import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, Trash2 } from 'lucide-react';

export function AbaDisciplinas({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectWorkload, setSubjectWorkload] = useState('1'); // Começa em DUCE (1 tempo)

  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects', semesterId],
    queryFn: async () => {
      const response = await api.get(`/subjects?semesterId=${semesterId}`);
      return response.data;
    },
  });

  const createSubjectMutation = useMutation({
    mutationFn: async (newSubject: { name: string; code: string; workload: number; SemesterId: string }) => {
      return await api.post('/subjects', newSubject);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects', semesterId] });
      setSubjectName('');
      setSubjectCode('');
      setSubjectWorkload('1');
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/subjects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects', semesterId] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName || !subjectCode) return;

    createSubjectMutation.mutate({
      name: subjectName,
      code: subjectCode,
      workload: parseInt(subjectWorkload),
      SemesterId: semesterId,
    });
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Formulário Lateral */}
      <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-4">
        <h3 className="font-semibold text-sm text-slate-800">Cadastrar Disciplina</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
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

      {/* Tabela de Listagem */}
      <div className="flex-1">
        {isLoading ? (
          <div className="text-center p-8 text-sm text-slate-400">Carregando disciplinas...</div>
        ) : subjects?.length === 0 ? (
          <div className="border border-dashed rounded-lg p-12 text-center text-sm text-slate-400">Nenhuma disciplina cadastrada.</div>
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
                {subjects?.map((sub: any) => (
                  <tr key={sub.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono text-xs font-semibold text-indigo-600">{sub.code}</td>
                    <td className="p-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        {sub.name}
                        {sub.workloadTempos === 1 && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                            DUCE
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{sub.workloadTempos} tempos ({sub.workloadHoras})</td>
                    <td className="p-3 text-center">
                      <button onClick={() => { if (window.confirm(`Excluir ${sub.name}?`)) deleteSubjectMutation.mutate(sub.id); }} className="p-1.5 text-slate-500 hover:text-red-600 rounded">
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
  );
}