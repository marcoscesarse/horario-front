import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Cpu, Loader2, Calendar, CheckCircle2, Grid, UserSquare2, GripVertical, AlertCircle, Edit2, Inbox, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const DIAS_ORDEM = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function AbaGrades({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Estados para controle de visualização
  const [viewMode, setViewMode] = useState<'class' | 'teacher'>('class');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('all');

  // Estado Local Otimista (Para o Drag and Drop funcionar em tempo real)
  const [localSlots, setLocalSlots] = useState<any[]>([]);
  
  // Estado para edição do professor
  const [editingSlot, setEditingSlot] = useState<any | null>(null);
  const [selectedNewTeacher, setSelectedNewTeacher] = useState<string>('');

  // 1. Busca os slots da grade salvos no banco
  const { data: scheduleSlots, isLoading } = useQuery({
    queryKey: ['scheduleSlots', semesterId],
    queryFn: async () => {
      const response = await api.get(`/schedule/semester/${semesterId}`);
      return response.data;
    },
  });

  // 2. Busca os professores (para o modal de troca de docente)
  const { data: teachers } = useQuery({
    queryKey: ['teachers'],
    queryFn: async () => (await api.get('/teachers')).data,
  });

  // Sincroniza o estado local com o banco sempre que o banco atualizar
  useEffect(() => {
    if (scheduleSlots) {
      setLocalSlots(scheduleSlots);
    }
  }, [scheduleSlots]);

  // Mutation para Gerar Grade (Genético)
  const generateScheduleMutation = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      return await api.post(`/schedule/generate/${semesterId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduleSlots', semesterId] });
      toast.success('Grade de horários gerada com sucesso.');
      setIsGenerating(false);
    },
    onError: (error: any) => {
      console.error(error);
      toast.error(error.response?.data?.error || 'Erro ao rodar o algoritmo de geração.');
      setIsGenerating(false);
    }
  });

  // Mutation para Salvar Alterações Manuais (Drag & Drop e Troca de Prof)
  const saveManualChangeMutation = useMutation({
    mutationFn: async (updates: any[]) => {
      // Como não sabemos se há uma rota bulk, disparamos individualmente (Promise.all)
      // Ajuste a rota '/schedule/slots/:id' conforme o seu backend, se necessário.
      const promises = updates.map(update => 
        api.put(`/schedule/slots/${update.id}`, update)
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Alteração salva na base de dados!');
      queryClient.invalidateQueries({ queryKey: ['scheduleSlots', semesterId] });
    },
    onError: () => {
      toast.error('Erro ao salvar alteração. A grade será recarregada.');
      queryClient.invalidateQueries({ queryKey: ['scheduleSlots', semesterId] }); // Reverte erro
    }
  });

  // =========================================================================
  // LÓGICA DE DRAG AND DROP E EDIÇÃO
  // =========================================================================
  const handleDragStart = (e: React.DragEvent, slotId: string) => {
    e.dataTransfer.setData('slotId', slotId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessário para permitir o drop
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetClassId: string | null, targetDia: string | null, targetTempo: number | null) => {
    e.preventDefault();
    const draggedSlotId = e.dataTransfer.getData('slotId');
    if (!draggedSlotId) return;

    const draggedSlot = localSlots.find(s => s.id === draggedSlotId);
    if (!draggedSlot) return;

    // Se estiver a soltar na matriz de uma turma, garantir que a aula pertence a essa turma
    // (A menos que esteja a atirar para os "Não Alocados", onde targetClassId é null)
    if (targetClassId && draggedSlot.ClassId !== targetClassId) {
      toast.warning('Só pode mover aulas dentro da mesma turma.');
      return;
    }

    let updatedSlots = [...localSlots];
    let slotsToSave = [];

    if (targetDia === null && targetTempo === null) {
      // 1. AÇÃO: Mover para "Não Alocados" (Remover da grelha)
      updatedSlots = updatedSlots.map(s => {
        if (s.id === draggedSlot.id) {
          const mod = { ...s, dia: null, tempo: null, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        return s;
      });
    } else {
      // 2. AÇÃO: Mover para um espaço na grelha
      // Verifica se o alvo já tem uma aula (para fazer Swap/Troca)
      const targetExistingSlot = localSlots.find(s => 
        s.ClassId === targetClassId && s.dia === targetDia && s.tempo === targetTempo
      );

      updatedSlots = updatedSlots.map(s => {
        if (s.id === draggedSlot.id) {
          const mod = { ...s, dia: targetDia, tempo: targetTempo, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        // Se houver uma aula no destino, empurra-a para a origem da arrastada (Swap)
        if (targetExistingSlot && s.id === targetExistingSlot.id) {
          const mod = { ...s, dia: draggedSlot.dia, tempo: draggedSlot.tempo, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        return s;
      });
    }

    setLocalSlots(updatedSlots); // Atualiza otimisticamente
    saveManualChangeMutation.mutate(slotsToSave); // Salva no banco
  };

  const handleTeacherChange = () => {
    if (!editingSlot || !selectedNewTeacher) return;
    
    const updatedSlots = localSlots.map(s => {
      if (s.id === editingSlot.id) {
        return { ...s, TeacherId: selectedNewTeacher, manual_override: true, Teacher: teachers?.find((t:any) => t.id === selectedNewTeacher) };
      }
      return s;
    });

    setLocalSlots(updatedSlots);
    saveManualChangeMutation.mutate([{ id: editingSlot.id, TeacherId: selectedNewTeacher, manual_override: true }]);
    
    setEditingSlot(null);
    setSelectedNewTeacher('');
  };

  // 💡 Nova Função: Remover Override Manual
  const handleRemoveOverride = (slotId: string) => {
    if (!confirm('Deseja remover a marcação manual desta aula? O algoritmo poderá realocá-la livremente na próxima geração.')) return;

    const updatedSlots = localSlots.map(s => {
      if (s.id === slotId) {
        return { ...s, manual_override: false };
      }
      return s;
    });

    setLocalSlots(updatedSlots);
    saveManualChangeMutation.mutate([{ id: slotId, manual_override: false }]);
  };

  // =========================================================================
  // DETETOR DE CONFLITOS DE PROFESSOR
  // =========================================================================
  const checkTeacherConflict = (slotToCheck: any) => {
    if (!slotToCheck.TeacherId || !slotToCheck.dia || !slotToCheck.tempo) return false;
    
    // Procura se existe alguma outra aula (id diferente) no mesmo dia/tempo com o mesmo professor
    return localSlots.some(s => 
      s.id !== slotToCheck.id &&
      s.TeacherId === slotToCheck.TeacherId &&
      s.dia === slotToCheck.dia &&
      s.tempo === slotToCheck.tempo
    );
  };

  // =========================================================================
  // AGRUPAMENTO DOS DADOS PARA EXIBIÇÃO
  // =========================================================================
  const matrixData: Record<string, Record<string, Record<number, any>>> = {};
  const turmasMapeadas: Record<string, { id: string; name: string; codigo: string; curso: string; periodo: number }> = {};
  const teacherMatrixData: Record<string, Record<string, Record<number, any>>> = {};
  const professoresMapeados: Record<string, { id: string; name: string }> = {};
  
  let maxTemposNoSemestre = 4;
  const unallocatedSlots: any[] = [];

  if (localSlots && localSlots.length > 0) {
    localSlots.forEach((slot: any) => {
      const turmaId = slot.ClassId;
      const dia = slot.dia;
      const tempo = slot.tempo;

      // Mapeamento de Turmas Base
      if (slot.Class && !turmasMapeadas[turmaId]) {
        turmasMapeadas[turmaId] = {
          id: turmaId,
          name: slot.Class.name,
          codigo: slot.Class.codigo || slot.Class.code || '',
          curso: slot.Class.Course?.name || slot.Class.Course?.nome || 'Curso Base',
          periodo: Number(slot.Class.periodo_letivo || slot.Class.periodoLetivo || 0)
        };
      }

      // Separa os não-alocados (sem dia ou tempo)
      if (!dia || !tempo) {
        unallocatedSlots.push(slot);
        return; // Salta a inserção na grelha
      }

      // === MAPEAMENTO POR TURMA ===
      if (!matrixData[turmaId]) matrixData[turmaId] = {};
      if (!matrixData[turmaId][dia]) matrixData[turmaId][dia] = {};

      matrixData[turmaId][dia][tempo] = slot;

      // === MAPEAMENTO POR PROFESSOR ===
      if (slot.Teacher && slot.TeacherId) {
        const profId = slot.TeacherId;
        if (!professoresMapeados[profId]) professoresMapeados[profId] = { id: profId, name: slot.Teacher.name };
        if (!teacherMatrixData[profId]) teacherMatrixData[profId] = {};
        if (!teacherMatrixData[profId][dia]) teacherMatrixData[profId][dia] = {};
        teacherMatrixData[profId][dia][tempo] = slot;
      }

      if (tempo > maxTemposNoSemestre) maxTemposNoSemestre = tempo;
    });
  }

  const turmasOrdenadas = Object.values(turmasMapeadas).sort((a, b) => {
    const cursoComp = a.curso.localeCompare(b.curso);
    if (cursoComp !== 0) return cursoComp;
    const periodoComp = a.periodo - b.periodo;
    if (periodoComp !== 0) return periodoComp;
    return a.name.localeCompare(b.name);
  });

  const professoresOrdenados = Object.values(professoresMapeados).sort((a, b) => a.name.localeCompare(b.name));
  const professoresParaExibir = selectedTeacherId === 'all' ? professoresOrdenados : professoresOrdenados.filter(p => p.id === selectedTeacherId);
  const arrayTempos = Array.from({ length: maxTemposNoSemestre }, (_, i) => i + 1);

  // Componente Reutilizável de Card da Aula
  const DraggableAulaCard = ({ aula, isUnallocated = false }: { aula: any, isUnallocated?: boolean }) => {
    const isConflict = checkTeacherConflict(aula);

    return (
      <div 
        draggable
        onDragStart={(e) => handleDragStart(e, aula.id)}
        className={`group relative p-2 rounded-xl border shadow-sm flex flex-col items-center justify-center h-full min-h-[5.5rem] overflow-hidden cursor-grab active:cursor-grabbing transition-all hover:ring-2 hover:ring-indigo-300 ${
          isConflict 
            ? 'bg-red-50 border-red-200 ring-1 ring-red-400' 
            : aula.manual_override 
              ? 'bg-amber-50 border-amber-200' 
              : 'bg-indigo-50/60 border-indigo-100/70'
        }`}
      >
        {/* Ícone Drag Handle */}
        <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <GripVertical className="w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* Botão Remover Override Manual (Aparece apenas se manual_override for true) */}
        {aula.manual_override && (
          <button 
            onClick={(e) => { e.stopPropagation(); handleRemoveOverride(aula.id); }}
            className="absolute top-1 right-7 opacity-0 group-hover:opacity-100 transition-opacity bg-white p-1 rounded border shadow-sm hover:bg-amber-50"
            title="Desfazer Alteração Manual"
          >
            <RotateCcw className="w-3 h-3 text-amber-600" />
          </button>
        )}

        {/* Botão Editar Professor */}
        <button 
          onClick={(e) => { e.stopPropagation(); setEditingSlot(aula); setSelectedNewTeacher(aula.TeacherId || ''); }}
          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white p-1 rounded border shadow-sm hover:bg-slate-50"
          title="Alterar Professor"
        >
          <Edit2 className="w-3 h-3 text-slate-600" />
        </button>

        {isConflict && (
          <div className="absolute -top-2 -right-2 bg-red-100 rounded-full p-0.5 shadow-sm animate-pulse" title="Conflito: Professor ocupado noutra turma neste horário">
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
        )}

        <div className="flex gap-1 items-center">
          <span className={`inline-block font-mono font-bold text-[10px] bg-white border px-1.5 py-0.5 rounded shadow-sm ${isConflict ? 'text-red-700 border-red-200' : 'text-indigo-700 border-indigo-200'}`}>
            {aula.Subject?.codigo || 'S/C'}
          </span>
          {isUnallocated && aula.Class && (
            <span className="inline-block font-bold text-[9px] bg-slate-700 text-white px-1.5 py-0.5 rounded shadow-sm" title={aula.Class.name}>
              {aula.Class.codigo || aula.Class.name}
            </span>
          )}
        </div>

        <p className={`font-semibold leading-tight mt-1.5 mb-1 text-[11px] break-words whitespace-normal text-balance text-center ${isConflict ? 'text-red-900' : 'text-slate-800'}`} title={aula.Subject?.nome}>
          {aula.Subject?.nome}
        </p>
        <p className={`text-[10px] truncate w-full border-t pt-1 mt-auto ${isConflict ? 'text-red-600 border-red-200' : 'text-slate-500 border-indigo-100/50'}`}>
          {aula.Teacher?.name || 'Sem Professor'}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Box Ação Motor */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" /> Processador de Horários
          </h3>
          <p className="text-sm text-slate-500 max-w-xl">
            As alterações manuais (Drag & Drop) serão preservadas quando gerar uma nova grade.
          </p>
        </div>
        <button
          onClick={() => {
            if (confirm('Deseja iniciar? As aulas com "Sobrescrição Manual" serão respeitadas pelo algoritmo.')) generateScheduleMutation.mutate();
          }}
          disabled={isGenerating}
          className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {isGenerating ? <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</> : <><Cpu className="w-4 h-4" /> Gerar Nova Grade</>}
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando grelhas...
        </div>
      ) : turmasOrdenadas.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-2xl p-16 text-center max-w-md mx-auto">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">Nenhuma grade ativa</p>
        </div>
      ) : (
        <div>
          {/* CONTROLOS DE VISÃO */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 py-2 border-b border-slate-200 mb-6">
            <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 inline-flex">
              <button onClick={() => setViewMode('class')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'class' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}>
                Visão por Turma (Editável)
              </button>
              <button onClick={() => setViewMode('teacher')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'teacher' ? 'bg-white text-teal-700 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}>
                Visão por Professor
              </button>
            </div>

            {viewMode === 'teacher' && (
              <select value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)} className="w-full sm:w-64 border border-slate-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-teal-500 outline-none text-slate-700 shadow-sm font-medium">
                <option value="all">Ver Todos os Professores</option>
                {professoresOrdenados.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
          </div>

          {/* LAYOUT PRINCIPAL (Grelhas Esquerda, Não Alocados Direita) */}
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
            
            {/* COLUNA ESQUERDA: Grelhas */}
            <div className={`space-y-8 ${viewMode === 'class' ? 'xl:col-span-3' : 'xl:col-span-4'}`}>
              
              {/* VISÃO POR TURMA (Com Drag & Drop ativo) */}
              {viewMode === 'class' && turmasOrdenadas.map((turma) => {
                const turmaId = turma.id;
                return (
                  <div key={turmaId} className="border rounded-2xl bg-white shadow-sm overflow-hidden">
                    <div className="bg-slate-900 p-4 text-white flex items-center gap-2 flex-wrap">
                      <Grid className="w-4 h-4 text-indigo-400" />
                      <span className="font-mono text-xs font-bold uppercase tracking-wider bg-slate-800 px-2 py-0.5 rounded text-indigo-300">{turma.codigo || 'S/C'}</span>
                      <h4 className="font-bold text-sm mr-2">{turma.name}</h4>
                      <span className="text-[11px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full border border-slate-600">{turma.curso} {turma.periodo > 0 ? `• ${turma.periodo}º P` : ''}</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-100 text-slate-700 font-semibold">
                          <tr>
                            <th className="p-3 w-20 border-r text-center">Tempo</th>
                            {DIAS_ORDEM.map((dia) => <th key={dia} className="p-3 text-center min-w-[130px]">{dia}</th>)}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {arrayTempos.map((tempo) => (
                            <tr key={tempo} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-500 text-center border-r bg-slate-50/30">{tempo}º Horário</td>
                              {DIAS_ORDEM.map((dia) => {
                                const aula = matrixData[turmaId]?.[dia]?.[tempo];
                                return (
                                  <td 
                                    key={dia} 
                                    className="p-1.5 text-center align-top relative"
                                    onDragOver={handleDragOver}
                                    onDrop={(e) => handleDrop(e, turmaId, dia, tempo)}
                                  >
                                    {aula ? (
                                      <DraggableAulaCard aula={aula} />
                                    ) : (
                                      <div className="h-full w-full flex items-center justify-center min-h-[5.5rem] border-2 border-transparent border-dashed hover:border-slate-300 rounded-xl transition-colors">
                                        <span className="text-slate-300 font-light text-[11px] italic pointer-events-none">Livre</span>
                                      </div>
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

              {/* VISÃO POR PROFESSOR (Sem Drag & Drop por segurança de UX) */}
              {viewMode === 'teacher' && professoresParaExibir.map((prof) => {
                const profId = prof.id;
                return (
                  <div key={profId} className="border rounded-2xl bg-white shadow-sm overflow-hidden mb-8 ring-1 ring-slate-100">
                    <div className="bg-teal-900 p-4 text-white flex items-center gap-2 flex-wrap">
                      <UserSquare2 className="w-5 h-5 text-teal-300" />
                      <h4 className="font-bold text-sm tracking-wide">{prof.name}</h4>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-100 text-slate-700 font-semibold">
                          <tr>
                            <th className="p-3 w-20 border-r text-center">Tempo</th>
                            {DIAS_ORDEM.map((dia) => <th key={dia} className="p-3 text-center min-w-[120px]">{dia}</th>)}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {arrayTempos.map((tempo) => (
                            <tr key={tempo} className="hover:bg-slate-50/50">
                              <td className="p-3 font-semibold text-slate-500 text-center border-r bg-slate-50/30">{tempo}º</td>
                              {DIAS_ORDEM.map((dia) => {
                                const aula = teacherMatrixData[profId]?.[dia]?.[tempo];
                                return (
                                  <td key={dia} className="p-2 text-center align-top">
                                    {aula ? (
                                      <div className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-100/80 shadow-sm flex flex-col items-center justify-center h-full min-h-[5.5rem]">
                                        <span className="inline-block font-mono font-bold text-[10px] text-teal-700 bg-white border border-teal-200 px-1.5 py-0.5 rounded shadow-sm">{aula.Subject?.codigo}</span>
                                        <p className="font-semibold text-slate-800 leading-tight mt-1.5 mb-1 text-[11px] break-words text-center">{aula.Subject?.nome}</p>
                                        <div className="w-full border-t border-teal-200/60 pt-1 mt-auto">
                                          <span className="text-[10px] font-bold text-teal-800 bg-teal-100/50 px-1.5 py-0.5 rounded truncate inline-block w-full">{aula.Class?.codigo} - {aula.Class?.name}</span>
                                        </div>
                                      </div>
                                    ) : <div className="h-full w-full flex items-center justify-center min-h-[5.5rem]"><span className="text-slate-300 font-light text-[11px] italic">Livre</span></div>}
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

            {/* COLUNA DIREITA: Área de Transferência (Não Alocados) */}
            {viewMode === 'class' && (
              <div 
                className="xl:col-span-1 border rounded-2xl bg-white shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)] sticky top-6"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, null, null, null)}
              >
                <div className="bg-slate-100 border-b border-slate-200 p-4 shrink-0 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-slate-600" />
                    <h4 className="font-bold text-sm text-slate-800">Não Alocadas</h4>
                  </div>
                  <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">{unallocatedSlots.length}</span>
                </div>
                
                <div className="p-4 bg-slate-50/50 flex-1 overflow-y-auto">
                  {unallocatedSlots.length === 0 ? (
                    <div className="text-center text-slate-400 text-xs italic mt-10 border-2 border-dashed border-slate-200 rounded-xl p-6">
                      Arraste turmas da grelha e solte aqui para as desassociar, ou retire as que o algoritmo não conseguiu encaixar.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 auto-rows-max content-start">
                      {unallocatedSlots.map((aula) => (
                        <div key={aula.id} className="h-[5.5rem]">
                          <DraggableAulaCard aula={aula} isUnallocated={true} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE PROFESSOR */}
      <Dialog open={!!editingSlot} onOpenChange={(open) => !open && setEditingSlot(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Alterar Docente</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="bg-slate-50 p-3 rounded-lg border text-sm text-slate-700">
              <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Disciplina Selecionada:</span>
              <span className="font-bold">{editingSlot?.Subject?.nome}</span> ({editingSlot?.Class?.name})
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Novo Professor</label>
              <select 
                value={selectedNewTeacher} 
                onChange={(e) => setSelectedNewTeacher(e.target.value)}
                className="w-full border rounded-lg p-2 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Selecione o professor...</option>
                {teachers?.map((t: any) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <button onClick={() => setEditingSlot(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
            <button 
              onClick={handleTeacherChange} 
              disabled={!selectedNewTeacher}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              Salvar Alteração
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}