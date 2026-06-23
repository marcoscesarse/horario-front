import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Cpu, Loader2, Calendar, CheckCircle2, Grid } from 'lucide-react';

const DIAS_ORDEM = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function AbaGrades({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  // 1. Busca os slots da grade salvos no banco pelo Algoritmo Genético
  const { data: scheduleSlots, isLoading } = useQuery({
    queryKey: ['scheduleSlots', semesterId],
    queryFn: async () => {
      const response = await api.get(`/schedule/semester/${semesterId}`);
      return response.data;
    },
  });

  // 2. Dispara a execução do Algoritmo Genético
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
    onError: (error: any) => {
      console.error(error);
      alert(error.response?.data?.error || 'Erro ao rodar o algoritmo de geração de horários.');
      setIsGenerating(false);
    }
  });

  // =========================================================================
  // AGRUPAMENTO E MAPEAMENTO DOS DADOS PARA EXIBIÇÃO EM MATRIZ
  // =========================================================================
  // Criamos um mapa para organizar os dados por [Turma][Dia][Tempo]
  const matrixData: Record<string, Record<string, Record<number, any>>> = {};
  const turmasMapeadas: Record<string, { name: string; codigo: string; id: string }> = {};
  let maxTemposNoSemestre = 4; // Teto inicial seguro de tempos por turno

  if (scheduleSlots && scheduleSlots.length > 0) {
    scheduleSlots.forEach((slot: any) => {
      const turmaId = slot.ClassId;
      const dia = slot.dia; // 'Seg', 'Ter', etc.
      const tempo = slot.tempo; // 1, 2, 3, etc.

      // Guarda os dados da turma para o cabeçalho
      if (slot.Class && !turmasMapeadas[turmaId]) {
        turmasMapeadas[turmaId] = {
          id: turmaId,
          name: slot.Class.name,
          codigo: slot.Class.codigo
        };
      }

      // Inicializa os nós da árvore na matriz
      if (!matrixData[turmaId]) matrixData[turmaId] = {};
      if (!matrixData[turmaId][dia]) matrixData[turmaId][dia] = {};

      // Guarda a informação da aula alocada naquele quadrado específico
      matrixData[turmaId][dia][tempo] = {
        subjectName: slot.Subject?.nome,
        subjectCode: slot.Subject?.codigo,
        teacherName: slot.Teacher?.name,
      };

      // Atualiza dinamicamente qual o maior número de tempos que encontramos
      if (tempo > maxTemposNoSemestre) {
        maxTemposNoSemestre = tempo;
      }
    });
  }

  const listaTurmasIds = Object.keys(turmasMapeadas);
  const arrayTempos = Array.from({ length: maxTemposNoSemestre }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      
      {/* Box de Ação Principal do Processador */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            Processador de Horários (Algoritmo Genético)
          </h3>
          <p className="text-sm text-slate-500 max-w-xl">
            Clique no botão ao lado para acionar o motor de inteligência artificial. Ele executará cruzamentos e mutações para encontrar uma grade sem conflitos.
          </p>
        </div>

        <button
          onClick={() => {
            if (confirm('Deseja iniciar o processamento? Novas grades substituirão os horários automáticos antigos.')) {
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

      {/* RENDERIZAÇÃO DO CONTEÚDO */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Verificando banco de dados...
        </div>
      ) : listaTurmasIds.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-2xl p-16 text-center max-w-md mx-auto">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">Nenhuma grade ativa</p>
          <p className="text-xs text-slate-400 mt-1">
            Clique no botão acima para rodar o motor inteligente e gerar as matrizes horárias.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          
          <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Horários estruturados com sucesso de acordo com as restrições contratuais!
          </div>

          {/* LAÇO PRINCIPAL: Uma tabela/matriz para cada Turma do Curso */}
          {listaTurmasIds.map((turmaId) => {
            const turma = turmasMapeadas[turmaId];
            return (
              <div key={turmaId} className="border rounded-2xl bg-white shadow-sm overflow-hidden">
                
                {/* Banner de Identificação da Turma */}
                <div className="bg-slate-900 p-4 text-white flex items-center gap-2">
                  <Grid className="w-4 h-4 text-indigo-400" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider bg-slate-800 px-2 py-0.5 rounded text-indigo-300">
                    {turma.codigo || 'S/C'}
                  </span>
                  <h4 className="font-bold text-sm">{turma.name}</h4>
                </div>

                {/* Tabela de Cronograma Semanal */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-100 text-slate-700 font-semibold">
                      <tr>
                        <th className="p-3 w-20 border-r text-center">Tempo</th>
                        {DIAS_ORDEM.map((dia) => (
                          <th key={dia} className="p-3 text-center min-w-[140px]">{dia}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {arrayTempos.map((tempo) => (
                        <tr key={tempo} className="hover:bg-slate-50/50">
                          {/* Coluna Indicadora de Tempo (Ex: 1º Tempo) */}
                          <td className="p-3 font-semibold text-slate-500 text-center border-r bg-slate-50/30">
                            {tempo}º Horário
                          </td>

                          {/* Renderiza os quadrados de cada dia da semana */}
                          {DIAS_ORDEM.map((dia) => {
                            const aula = matrixData[turmaId]?.[dia]?.[tempo];
                            return (
                              <td key={dia} className="p-2.5 text-center vertical-middle">
                                {aula ? (
                                  <div className="p-2 rounded-xl bg-indigo-50/60 border border-indigo-100/70 space-y-0.5 shadow-sm animate-fade-in">
                                    <span className="inline-block font-mono font-bold text-[10px] text-indigo-700 bg-white border border-indigo-200 px-1 rounded">
                                      {aula.subjectCode}
                                    </span>
                                    <p className="font-semibold text-slate-800 truncate" title={aula.subjectName}>
                                      {aula.subjectName}
                                    </p>
                                    <p className="text-[10px] text-slate-500 truncate">
                                      {aula.teacherName}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 font-light text-[11px] italic">
                                    Janela Livre
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            );
          })}

        </div>
      )}

    </div>
  );
}