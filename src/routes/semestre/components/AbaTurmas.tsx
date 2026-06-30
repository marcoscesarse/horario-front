import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, Trash2, GraduationCap, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';

interface AbaTurmasProps {
  semesterId: string;
  subjects: any[];
}

export function AbaTurmas({ semesterId }: AbaTurmasProps) {
  const queryClient = useQueryClient();
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [classTurno, setClassTurno] = useState('matutino');
  
  // Estados para Curso e Período
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedPeriodo, setSelectedPeriodo] = useState('1');

  // Estado para substituir o confirm() nativo do navegador
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    classIdToDelete: string | null;
    classNameToDelete: string;
  }>({
    isOpen: false,
    title: '',
    description: '',
    classIdToDelete: null,
    classNameToDelete: ''
  });

  // 1. Busca as turmas deste semestre
  const { data: classes, isLoading } = useQuery({
    queryKey: ['classes', semesterId],
    queryFn: async () => (await api.get(`/classes?semesterId=${semesterId}`)).data,
  });

  // 2. Busca os cursos globais para alimentar o select do formulário
  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  // Mutation para criar a turma com as amarrações estruturais
  const createClassMutation = useMutation({
    mutationFn: async (newClass: any) => await api.post('/classes', newClass),
    onSuccess: () => {
      toast.success('Turma cadastrada com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['classes', semesterId] });
      setClassName(''); 
      setClassCode(''); 
      setSelectedCourseId('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erro ao criar a turma.');
    }
  });

  // Mutation para excluir a turma
  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/classes/${id}`),
    onSuccess: () => {
      toast.success('Turma removida com sucesso.');
      queryClient.invalidateQueries({ queryKey: ['classes', semesterId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erro ao remover a turma.');
    }
  });

  const triggerDeleteConfirm = (id: string, name: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Excluir Turma?',
      description: `Tem certeza de que deseja remover permanentemente a turma "${name}"? Esta ação não poderá ser desfeita.`,
      classIdToDelete: id,
      classNameToDelete: name
    });
  };

  const handleConfirmDelete = () => {
    if (confirmDialog.classIdToDelete) {
      deleteClassMutation.mutate(confirmDialog.classIdToDelete);
    }
    setConfirmDialog(prev => ({ ...prev, isOpen: false, classIdToDelete: null }));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 text-slate-900 dark:text-slate-100">
      
      {/* Formulário lateral de cadastro ajustado para o Modo Escuro */}
      {}
      <div className="w-full lg:w-80 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl bg-slate-50/60 dark:bg-slate-900/40 h-fit space-y-3 shadow-sm">
        <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
          <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Cadastrar Turma
        </h3>
        
        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Nome da Turma</label>
          <input 
            type="text" 
            value={className} 
            onChange={(e) => setClassName(e.target.value)} 
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            placeholder="Ex: Engenharia 1º Período Noturno" 
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Código / Sigla</label>
          <input 
            type="text" 
            value={classCode} 
            onChange={(e) => setClassCode(e.target.value)} 
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 uppercase focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            placeholder="Ex: ENG-1N" 
          />
        </div>

        {/* SELECT DE CURSO */}
        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Curso Vinculado</label>
          <select 
            value={selectedCourseId} 
            onChange={(e) => setSelectedCourseId(e.target.value)} 
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
          >
            <option value="" className="dark:bg-slate-850">Selecione o Curso...</option>
            {courses?.map((c: any) => (
              <option key={c.id} value={c.id} className="dark:bg-slate-850">{c.name} ({c.codigo})</option>
            ))}
          </select>
        </div>

        {/* SELECT DE PERÍODO */}
        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Período da Matriz</label>
          <select 
            value={selectedPeriodo} 
            onChange={(e) => setSelectedPeriodo(e.target.value)} 
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p} className="dark:bg-slate-850">{p}º Período</option>)}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Turno</label>
          <select 
            value={classTurno} 
            onChange={(e) => setClassTurno(e.target.value)} 
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
          >
            <option value="matutino" className="dark:bg-slate-850">Matutino</option>
            <option value="vespertino" className="dark:bg-slate-850">Vespertino</option>
            <option value="noturno" className="dark:bg-slate-850">Noturno</option>
          </select>
        </div>

        <button 
          onClick={() => createClassMutation.mutate({ 
            name: className, 
            code: classCode, 
            turno: classTurno, 
            SemesterId: semesterId,
            CourseId: selectedCourseId,
            periodo_letivo: parseInt(selectedPeriodo)
          })} 
          disabled={createClassMutation.isPending || !selectedCourseId || !className}
          className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-bold rounded-lg p-2.5 text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
        >
          {createClassMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Plus className="w-3.5 h-3.5" /> Adicionar Turma</>}
        </button>
      </div>

      {/* Grid/Tabela de Listagem */}
      {}
      <div className="flex-1">
        {isLoading ? (
          <div className="text-center py-12 text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" /> Carregando turmas...
          </div>
        ) : classes?.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900/20">
            Nenhuma turma cadastrada neste semestre.
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3.5">Sigla</th>
                  <th className="p-3.5">Nome da Turma</th>
                  <th className="p-3.5 text-center">Curso Base</th>
                  <th className="p-3.5 text-center">Período Letivo</th>
                  <th className="p-3.5 text-center">Turno</th>
                  <th className="p-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {classes?.map((c: any) => (
                  <tr key={c.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/40 transition-colors">
                    {/* 1. Coluna SIGLA */}
                    <td className="p-3.5 font-mono font-bold text-indigo-600 dark:text-indigo-400">{c.code}</td>
                    
                    {/* 2. Coluna NOME */}
                    <td className="p-3.5 font-medium text-slate-900 dark:text-slate-100">{c.name}</td>
                    
                    {/* 3. Coluna CURSO BASE */}
                    <td className="p-3.5 text-center">
                      <span className="bg-slate-100 dark:bg-slate-800 font-bold px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 text-[10px] border border-slate-200 dark:border-slate-700">
                        {c.Course?.name || 'N/A'}
                      </span>
                    </td>
                    
                    {/* 4. Coluna PERÍODO LETIVO */}
                    <td className="p-3.5 text-center font-bold text-slate-800 dark:text-slate-200">
                      {c.periodo_letivo ? `${c.periodo_letivo}º` : '—'}
                    </td>
                    
                    <td className="p-3.5 text-center capitalize text-slate-500 dark:text-slate-450">{c.turno}</td>
                    <td className="p-3.5 text-center">
                      <button 
                        onClick={() => triggerDeleteConfirm(c.id, c.name)} 
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors"
                        title="Excluir turma"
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

      {/* Diálogo de Confirmação Customizado (Substitui o window.confirm do navegador) */}
      {}
      <Dialog open={confirmDialog.isOpen} onOpenChange={(open) => !open && setConfirmDialog(prev => ({ ...prev, isOpen: false, classIdToDelete: null }))}>
        <DialogContent className="sm:max-w-[420px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl z-50">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-indigo-500" />
              {confirmDialog.title}
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {confirmDialog.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:gap-0">
            <button 
              onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false, classIdToDelete: null }))} 
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
            >
              Cancelar
            </button>
            <button 
              onClick={handleConfirmDelete}
              className="px-4 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-bold"
            >
              Confirmar Exclusão
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}