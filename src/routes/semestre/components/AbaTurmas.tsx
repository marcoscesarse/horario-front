import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, Trash2, BookOpen } from 'lucide-react';
import { ModalMatrizCurricular } from './ModalMatrizCurricular';

export function AbaTurmas({ semesterId, subjects }: { semesterId: string; subjects: any[] }) {
  const queryClient = useQueryClient();
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [classTurno, setClassTurno] = useState('Manhã');
  
  const [matrixTarget, setMatrixTarget] = useState<{ id: string; name: string } | null>(null);

  const { data: classes, isLoading } = useQuery({
    queryKey: ['classes', semesterId],
    queryFn: async () => {
      const response = await api.get(`/classes?semesterId=${semesterId}`);
      return response.data;
    },
  });

  const createClassMutation = useMutation({
    mutationFn: async (newClass: any) => await api.post('/classes', newClass),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes', semesterId] });
      setClassName(''); setClassCode('');
    },
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/classes/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['classes', semesterId] }),
  });

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Formulário lateral */}
      <div className="w-full md:w-80 border p-4 rounded-lg bg-slate-50 h-fit space-y-3">
        <h3 className="font-semibold text-sm text-slate-800">Cadastrar Turma</h3>
        <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="Nome" />
        <input type="text" value={classCode} onChange={(e) => setClassCode(e.target.value)} className="w-full border rounded-lg p-2 text-sm" placeholder="Código" />
        <select value={classTurno} onChange={(e) => setClassTurno(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
          <option value="Manhã">Manhã</option>
          <option value="Tarde">Tarde</option>
          <option value="Noite">Noite</option>
        </select>
        <button onClick={() => createClassMutation.mutate({ name: className, code: classCode, turno: classTurno, SemesterId: semesterId })} className="w-full bg-indigo-600 text-white rounded-lg p-2 text-sm flex items-center justify-center gap-2">
          {createClassMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Adicionar</>}
        </button>
      </div>

      {/* Grid/Tabela */}
      <div className="flex-1">
        {isLoading ? <p>Carregando...</p> : (
          <table className="w-full text-sm text-left border rounded-lg overflow-hidden">
            <tbody className="divide-y">
              {classes?.map((c: any) => (
                <tr key={c.id}>
                  <td className="p-3 font-mono text-xs text-indigo-600">{c.code}</td>
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3 text-center flex justify-center gap-2">
                    <button onClick={() => setMatrixTarget({ id: c.id, name: c.name })} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> Disciplinas
                    </button>
                    <button onClick={() => deleteClassMutation.mutate(c.id)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ModalMatrizCurricular 
        isOpen={!!matrixTarget} 
        onClose={() => setMatrixTarget(null)} 
        classItem={matrixTarget} 
        allSubjects={subjects} 
      />
    </div>
  );
}