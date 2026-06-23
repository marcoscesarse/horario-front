import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { X, Loader2 } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  classItem: { id: string; name: string } | null;
  allSubjects: any[];
}

export function ModalMatrizCurricular({ isOpen, onClose, classItem, allSubjects }: ModalProps) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data: currentSubjects, isLoading } = useQuery({
    queryKey: ['classSubjects', classItem?.id],
    queryFn: async () => {
      const response = await api.get(`/classes/${classItem?.id}/subjects`);
      return response.data;
    },
    enabled: !!classItem?.id && isOpen,
  });

  useEffect(() => {
    if (currentSubjects) {
      setSelectedIds(currentSubjects.map((s: any) => s.id));
    }
  }, [currentSubjects]);

  const updateMatrixMutation = useMutation({
    mutationFn: async (subjectIds: string[]) => {
      return await api.post(`/classes/${classItem?.id}/subjects`, { subjectIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classSubjects', classItem?.id] });
      alert('Matriz curricular atualizada com sucesso!');
      onClose();
    },
  });

  if (!isOpen || !classItem) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900">Matriz Curricular</h3>
            <p className="text-xs text-slate-500 font-medium">Turma: {classItem.name}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          {isLoading ? (
            <div className="text-center py-6 text-sm text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> Carregando...
            </div>
          ) : (
            <div className="divide-y border rounded-xl overflow-hidden bg-white">
              {allSubjects?.map((sub: any) => {
                const isChecked = selectedIds.includes(sub.id);
                return (
                  <label key={sub.id} className={`flex items-start gap-3 p-3 text-sm cursor-pointer hover:bg-slate-50 ${isChecked ? 'bg-indigo-50/20' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setSelectedIds(prev => prev.includes(sub.id) ? prev.filter(id => id !== sub.id) : [...prev, sub.id]);
                      }}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 h-4 w-4"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-indigo-600 bg-indigo-50/60 px-1.5 py-0.5 rounded">{sub.code}</span>
                        <span className="font-medium text-slate-800">{sub.name}</span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-700 bg-white border rounded-xl">Cancelar</button>
          <button
            onClick={() => updateMatrixMutation.mutate(selectedIds)}
            disabled={updateMatrixMutation.isPending}
            className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-xl flex items-center gap-2"
          >
            {updateMatrixMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Matriz'}
          </button>
        </div>
      </div>
    </div>
  );
}