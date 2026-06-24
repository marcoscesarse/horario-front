import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Loader2, BookOpen, CheckCircle, XCircle, CheckSquare, XSquare } from 'lucide-react';
import { toast } from 'sonner';

interface AbaDisciplinasProps {
  semesterId: string;
}

export function AbaDisciplinas({ semesterId }: AbaDisciplinasProps) {
  const queryClient = useQueryClient();
  
  // Estado para armazenar o curso selecionado pelo coordenador
  const [selectedCourseId, setSelectedCourseId] = useState('');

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

  return (
    <div className="space-y-6">
      
      {/* Seleção do Curso */}
      <div className="bg-slate-50 border p-4 rounded-xl max-w-md shadow-sm">
        <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1.5 tracking-wider">
          Selecione o Curso para Gerenciar a Oferta
        </label>
        {loadingCourses ? (
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando cursos...
          </div>
        ) : (
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full border rounded-lg p-2.5 text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-slate-700"
          >
            <option value="">Escolha um curso...</option>
            {courses?.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.codigo})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Grid de Disciplinas da Matriz */}
      <div>
        {!selectedCourseId ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed rounded-xl bg-white">
            Selecione um curso acima para visualizar as disciplinas da matriz curricular.
          </div>
        ) : loadingSubjects ? (
          <div className="text-center py-12 text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> Carregando matriz do curso...
          </div>
        ) : subjectsOffer?.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed rounded-xl bg-white">
            Nenhuma disciplina cadastrada na matriz deste curso.
          </div>
        ) : (
          <div className="space-y-3">
            
            {/* Painel de Ações em Lote */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white p-3 border rounded-xl shadow-sm gap-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">
                Ações em Lote
              </span>
              <div className="flex gap-2">
                <button
                  disabled={toggleAllMutation.isPending}
                  onClick={() => { if(confirm("Deseja ativar a oferta para TODAS as disciplinas deste curso?")) toggleAllMutation.mutate(true); }}
                  className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {toggleAllMutation.isPending && toggleAllMutation.variables === true ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckSquare className="w-3.5 h-3.5" />}
                  Ofertar Todas
                </button>
                <button
                  disabled={toggleAllMutation.isPending}
                  onClick={() => { if(confirm("Deseja REMOVER a oferta de TODAS as disciplinas deste curso?")) toggleAllMutation.mutate(false); }}
                  className="text-[11px] font-bold bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {toggleAllMutation.isPending && toggleAllMutation.variables === false ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XSquare className="w-3.5 h-3.5" />}
                  Remover Todas
                </button>
              </div>
            </div>

            {/* Tabela de Ofertas */}
            <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 border-b font-bold text-slate-500 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5 text-center w-24">Período</th>
                    <th className="p-3.5 w-32">Código</th>
                    <th className="p-3.5">Nome da Disciplina</th>
                    <th className="p-3.5 text-center w-40">Status de Oferta</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {subjectsOffer?.map((sub: any) => {
                    const isPending = toggleOfferMutation.isPending && toggleOfferMutation.variables?.subjectId === sub.id;

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/40 transition-colors">
                        {/* Período Letivo da Matriz */}
                        <td className="p-3.5 text-center font-bold text-slate-800 bg-slate-50/30">
                          {sub.periodo_letivo}º
                        </td>
                        
                        {/* Código da Matéria */}
                        <td className="p-3.5 font-mono font-bold text-slate-500">
                          {sub.codigo}
                        </td>
                        
                        {/* Nome */}
                        <td className="p-3.5 font-medium text-slate-900">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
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
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                            }`}
                          >
                            {isPending ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : sub.ofertada ? (
                              <>
                                <CheckCircle className="w-3 h-3 text-emerald-600" /> Ofertada
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-slate-400" /> Não Ofertada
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
    </div>
  );
}