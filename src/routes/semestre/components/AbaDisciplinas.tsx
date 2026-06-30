import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Loader2, BookOpen, CheckCircle, XCircle, CheckSquare, XSquare, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';

interface AbaDisciplinasProps {
  semesterId: string;
}

export function AbaDisciplinas({ semesterId }: AbaDisciplinasProps) {
  const queryClient = useQueryClient();
  
  // Estado para armazenar o curso selecionado pelo coordenador
  const [selectedCourseId, setSelectedCourseId] = useState('');

  // Estado para gerenciar o diálogo customizado de confirmação (substitui o confirm do navegador)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    targetAction: 'all' | 'none' | null;
  }>({
    isOpen: false,
    title: '',
    description: '',
    targetAction: null
  });

  // 1. Busca todos os Cursos para alimentar o Select superior
  const { data: courses, isLoading: loadingCourses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => (await api.get('/courses')).data,
  });

  // 2. Busca as disciplinas do curso com o status de oferta no semestre atual
  const { data: subjectsOffer, isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects-offer', semesterId, selectedCourseId],
    queryFn: async () => {
      if (!selectedCourseId) return [];
      const res = await api.get(`/semesters/subjects-offer?semesterId=${semesterId}&courseId=${selectedCourseId}`);
      return res.data;
    },
    enabled: !!selectedCourseId, // Só roda a query se houver um curso selecionado
  });

  // 3. Mutation para marcar/desmarcar a oferta individual da disciplina
  const toggleOfferMutation = useMutation({
    mutationFn: async (variables: { subjectId: string; ofertada: boolean }) => {
      return await api.post('/semesters/toggle-offer', {
        semesterId,
        subjectId: variables.subjectId,
        ofertada: variables.ofertada,
      });
    },
    onSuccess: () => {
      // Atualiza a listagem de disciplinas imediatamente na tela
      queryClient.invalidateQueries({ queryKey: ['subjects-offer', semesterId, selectedCourseId] });
    },
  });

  // 4. Mutation para marcar/desmarcar TODAS as ofertas em lote
  const toggleAllMutation = useMutation({
    mutationFn: async (ofertada: boolean) => {
      if (!subjectsOffer) return;
      
      // Filtra apenas as disciplinas que precisam ter o status alterado para economizar requisições no Back-end
      const subjectsToUpdate = subjectsOffer.filter((sub: any) => sub.ofertada !== ofertada);
      
      const promises = subjectsToUpdate.map((sub: any) => 
        api.post('/semesters/toggle-offer', {
          semesterId,
          subjectId: sub.id,
          ofertada: ofertada,
        })
      );
      
      await Promise.all(promises);
    },
    onSuccess: (_, ofertada) => {
      toast.success(ofertada ? 'Todas as disciplinas foram ofertadas!' : 'Todas as ofertas foram removidas!');
      queryClient.invalidateQueries({ queryKey: ['subjects-offer', semesterId, selectedCourseId] });
    },
    onError: () => {
      toast.error('Ocorreu um erro ao tentar atualizar as ofertas em lote.');
    }
  });

  const handleConfirmAction = () => {
    if (confirmDialog.targetAction === 'all') {
      toggleAllMutation.mutate(true);
    } else if (confirmDialog.targetAction === 'none') {
      toggleAllMutation.mutate(false);
    }
    setConfirmDialog(prev => ({ ...prev, isOpen: false, targetAction: null }));
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      
      {/* Seleção do Curso */}
      <div className="bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl max-w-md shadow-sm">
        <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1.5 tracking-wider">
          Selecione o Curso para Gerenciar a Oferta
        </label>
        {loadingCourses ? (
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400" /> Carregando cursos...
          </div>
        ) : (
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-xs bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
          >
            <option value="" className="dark:bg-slate-800">Escolha um curso...</option>
            {courses?.map((c: any) => (
              <option key={c.id} value={c.id} className="dark:bg-slate-800">
                {c.name} ({c.codigo})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Grid de Disciplinas da Matriz */}
      <div>
        {!selectedCourseId ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900/20">
            Selecione um curso acima para visualizar as disciplinas da matriz curricular.
          </div>
        ) : loadingSubjects ? (
          <div className="text-center py-12 text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" /> Carregando matriz do curso...
          </div>
        ) : subjectsOffer?.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900/20">
            Nenhuma disciplina cadastrada na matriz deste curso.
          </div>
        ) : (
          <div className="space-y-3">
            
            {/* Painel de Ações em Lote */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm gap-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider pl-1">
                Ações em Lote
              </span>
              <div className="flex gap-2">
                <button
                  disabled={toggleAllMutation.isPending}
                  onClick={() => setConfirmDialog({
                    isOpen: true,
                    title: 'Ofertar todas as disciplinas?',
                    description: 'Deseja ativar a oferta para todas as disciplinas da grade curricular deste curso?',
                    targetAction: 'all'
                  })}
                  className="text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {toggleAllMutation.isPending && toggleAllMutation.variables === true ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckSquare className="w-3.5 h-3.5" />}
                  Ofertar Todas
                </button>
                <button
                  disabled={toggleAllMutation.isPending}
                  onClick={() => setConfirmDialog({
                    isOpen: true,
                    title: 'Remover todas as ofertas?',
                    description: 'Deseja remover a oferta de absolutamente todas as disciplinas da matriz deste curso?',
                    targetAction: 'none'
                  })}
                  className="text-[11px] font-bold bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {toggleAllMutation.isPending && toggleAllMutation.variables === false ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XSquare className="w-3.5 h-3.5" />}
                  Remover Todas
                </button>
              </div>
            </div>

            {/* Tabela de Ofertas */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5 text-center w-24">Período</th>
                    <th className="p-3.5 w-32">Código</th>
                    <th className="p-3.5">Nome da Disciplina</th>
                    <th className="p-3.5 text-center w-40">Status de Oferta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {subjectsOffer?.map((sub: any) => {
                    const isPending = toggleOfferMutation.isPending && toggleOfferMutation.variables?.subjectId === sub.id;

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/40 transition-colors">
                        {/* Período Letivo da Matriz */}
                        <td className="p-3.5 text-center font-bold text-slate-800 dark:text-slate-200 bg-slate-50/30 dark:bg-slate-800/30">
                          {sub.periodo_letivo}º
                        </td>
                        
                        {/* Código da Matéria */}
                        <td className="p-3.5 font-mono font-bold text-slate-500 dark:text-slate-400">
                          {sub.codigo}
                        </td>
                        
                        {/* Nome */}
                        <td className="p-3.5 font-medium text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                            {sub.nome}
                          </div>
                        </td>
                        
                        {/* Botão de Toggle de Oferta Individual */}
                        <td className="p-3.5 text-center">
                          <button
                            disabled={isPending || toggleAllMutation.isPending}
                            onClick={() => toggleOfferMutation.mutate({ 
                              subjectId: sub.id, 
                              ofertada: !sub.ofertada 
                            })}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-wide border transition-all duration-200 disabled:opacity-50 ${
                              sub.ofertada
                                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/80'
                            }`}
                          >
                            {isPending ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : sub.ofertada ? (
                              <>
                                <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Ofertada
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-slate-400 dark:text-slate-500" /> Não Ofertada
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Diálogo de Confirmação Customizado (Substitui o confirm do navegador) */}
      <Dialog open={confirmDialog.isOpen} onOpenChange={(open) => !open && setConfirmDialog(prev => ({ ...prev, isOpen: false, targetAction: null }))}>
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
              onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false, targetAction: null }))} 
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
            >
              Cancelar
            </button>
            <button 
              onClick={handleConfirmAction}
              className="px-4 py-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-bold"
            >
              Confirmar Ação
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}