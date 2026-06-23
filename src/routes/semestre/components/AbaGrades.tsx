import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Cpu, Loader2, Calendar, CheckCircle2 } from 'lucide-react';

export function AbaGrades({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  // Busca se já existe algum horário gerado para este semestre
  const { data: scheduleSlots, isLoading } = useQuery({
    queryKey: ['scheduleSlots', semesterId],
    queryFn: async () => {
      const response = await api.get(`/schedule/semester/${semesterId}`);
      return response.data;
    },
  });

  // Mutation que chama o endpoint do Algoritmo Genético
  const generateScheduleMutation = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      return await api.post(`/schedule/generate/${semesterId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduleSlots', semesterId] });
      alert('Algoritmo Genético concluído! Grade de horários gerada com sucesso.');
      setIsGenerating(false);
    },
    onError: (error) => {
      console.error(error);
      alert('Erro ao rodar o algoritmo de geração de horários.');
      setIsGenerating(false);
    }
  });

  const temHorario = scheduleSlots && scheduleSlots.length > 0;

  return (
    <div className="space-y-6">
      {/* Box de Ação Principal */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            Processador de Horários (Algoritmo Genético)
          </h3>
          <p className="text-sm text-slate-500 max-w-xl">
            O sistema vai cruzar a disponibilidade dos professores, o limite de dias úteis semanais, as DUCEs e as matrizes das turmas para gerar uma combinação perfeita sem conflitos.
          </p>
        </div>

        <button
          onClick={() => {
            if (confirm('Deseja iniciar o processamento do algoritmo genético? Isso pode levar alguns segundos.')) {
              generateScheduleMutation.mutate();
            }
          }}
          disabled={isGenerating}
          className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processando Gerações...
            </>
          ) : (
            <>
              <Cpu className="w-4 h-4" />
              Gerar Nova Grade
            </>
          )}
        </button>
      </div>

      {/* Área de Visualização do Resultado */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Verificando base de dados...</div>
      ) : !temHorario ? (
        <div className="border border-dashed border-slate-200 rounded-2xl p-16 text-center max-w-md mx-auto">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">Nenhuma grade ativa</p>
          <p className="text-xs text-slate-400 mt-1">
            Clique no botão acima para rodar o motor inteligente e gerar os horários do semestre.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Uma grade de horários otimizada está salva e ativa para este período!
          </div>
          
          {/* Próximo passo: Renderizar a tabela visual estilo cronograma aqui */}
          <div className="bg-white border rounded-xl p-4 text-center text-xs text-slate-400">
            [Estrutura visual da grade horária pronta para receber o espelho do banco]
          </div>
        </div>
      )}
    </div>
  );
}