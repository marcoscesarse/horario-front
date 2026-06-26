import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { 
  Cpu, 
  Loader2, 
  Calendar, 
  CheckCircle2, 
  Grid, 
  UserSquare2, 
  GripVertical, 
  AlertCircle, 
  Edit2, 
  Inbox, 
  RotateCcw,
  Download,
  Mail,
  Send
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

const DIAS_ORDEM = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function AbaGrades({ semesterId }: { semesterId: string }) {
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSendingBulk, setIsSendingBulk] = useState(false);
  
  // Estados para controle de visualização
  const [viewMode, setViewMode] = useState<'class' | 'teacher'>('class');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('all');

  // Estado Local Otimista (Para o Drag and Drop funcionar em tempo real)
  const [localSlots, setLocalSlots] = useState<any[]>([]);
  
  // Estado para edição do professor
  const [editingSlot, setEditingSlot] = useState<any | null>(null);
  const [selectedNewTeacher, setSelectedNewTeacher] = useState<string>('');

  // Sistema de Confirmação customizado para evitar o confirm() nativo do navegador
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {}
  });

  // 1. Busca os slots da grade salvos no banco
  const { data: scheduleSlots, isLoading } = useQuery({
    queryKey: ['scheduleSlots', semesterId],
    queryFn: async () => {
      const response = await api.get(`/schedule/semester/${semesterId}`);
      return response.data;
    },
  });

  // 2. Busca os professores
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

  // Mutation para Salvar Alterações Manuais
  const saveManualChangeMutation = useMutation({
    mutationFn: async (updates: any[]) => {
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
      queryClient.invalidateQueries({ queryKey: ['scheduleSlots', semesterId] });
    }
  });

  // =========================================================================
  // EXPORTAÇÃO PDF & ENVIO DE E-MAILS
  // =========================================================================
  const exportToPDF = async (elementId: string, title: string) => {
    const element = document.getElementById(elementId);
    if (!element) {
      toast.error("Grade não encontrada para exportação.");
      return;
    }

    try {
      toast.info("Renderizando PDF, por favor aguarde...");
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 15;

      pdf.setFontSize(14);
      pdf.setFont("helvetica", "bold");
      pdf.text(title, 15, 10);

      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio - 10);
      pdf.save(`${title.replace(/\s+/g, '_')}.pdf`);
      
      toast.success("PDF gerado e baixado com sucesso!");
    } catch (error) {
      console.error(error);
      toast.error("Ocorreu um erro ao exportar o arquivo PDF.");
    }
  };

  const handleSendEmailToTeacher = async (teacherId: string, teacherName: string) => {
    try {
      toast.promise(
        api.post(`/schedule/send-email`, { semesterId, teacherId }),
        {
          loading: `Preparando e enviando e-mail para ${teacherName}...`,
          success: `Grade enviada com sucesso para ${teacherName}!`,
          error: `Erro ao enviar e-mail para ${teacherName}.`
        }
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendEmailToAll = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Disparar E-mails em Massa?',
      description: 'Deseja disparar as grades individuais de horário para TODOS os professores ativos neste semestre acadêmico?',
      onConfirm: async () => {
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        setIsSendingBulk(true);
        try {
          await toast.promise(
            api.post(`/schedule/send-email-all`, { semesterId }),
            {
              loading: `Disparando e-mails em lote. Este processo pode levar alguns segundos...`,
              success: `Todos os e-mails foram disparados com sucesso!`,
              error: `Ocorreu uma falha no disparo em massa de e-mails.`
            }
          );
        } catch (error) {
          console.error(error);
        } finally {
          setIsSendingBulk(false);
        }
      }
    });
  };

  // =========================================================================
  // LÓGICA DE DRAG AND DROP
  // =========================================================================
  const handleDragStart = (e: React.DragEvent, slotId: string) => {
    e.dataTransfer.setData('slotId', slotId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetClassId: string | null, targetDia: string | null, targetTempo: number | null) => {
    e.preventDefault();
    const draggedSlotId = e.dataTransfer.getData('slotId');
    if (!draggedSlotId) return;

    const draggedSlot = localSlots.find(s => s.id === draggedSlotId);
    if (!draggedSlot) return;

    if (targetClassId && draggedSlot.ClassId !== targetClassId) {
      toast.warning('Só pode mover aulas dentro da mesma turma.');
      return;
    }

    let updatedSlots = [...localSlots];
    let slotsToSave: any[] = [];

    if (targetDia === null && targetTempo === null) {
      updatedSlots = updatedSlots.map(s => {
        if (s.id === draggedSlot.id) {
          const mod = { ...s, dia: null, tempo: null, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        return s;
      });
    } else {
      const targetExistingSlot = localSlots.find(s => 
        s.ClassId === targetClassId && s.dia === targetDia && s.tempo === targetTempo
      );

      updatedSlots = updatedSlots.map(s => {
        if (s.id === draggedSlot.id) {
          const mod = { ...s, dia: targetDia, tempo: targetTempo, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        if (targetExistingSlot && s.id === targetExistingSlot.id) {
          const mod = { ...s, dia: draggedSlot.dia, tempo: draggedSlot.tempo, manual_override: true };
          slotsToSave.push({ id: mod.id, dia: mod.dia, tempo: mod.tempo, manual_override: true });
          return mod;
        }
        return s;
      });
    }

    setLocalSlots(updatedSlots);
    saveManualChangeMutation.mutate(slotsToSave);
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

  const handleRemoveOverride = (slotId: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Desfazer Alteração Manual?',
      description: 'O algoritmo genético poderá realocar livremente esta disciplina na próxima geração automatizada.',
      onConfirm: () => {
        const updatedSlots = localSlots.map(s => {
          if (s.id === slotId) {
            return { ...s, manual_override: false };
          }
          return s;
        });

        setLocalSlots(updatedSlots);
        saveManualChangeMutation.mutate([{ id: slotId, manual_override: false }]);
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const checkTeacherConflict = (slotToCheck: any) => {
    if (!slotToCheck.TeacherId || !slotToCheck.dia || !slotToCheck.tempo) return false;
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
  const matrixData: Record<string, Record<string, Record<number, any[]>>> = {};
  const turmasMapeadas: Record<string, { id: string; name: string; codigo: string; curso: string; periodo: number }> = {};
  const teacherMatrixData: Record<string, Record<string, Record<number, any[]>>> = {};
  const professoresMapeados: Record<string, { id: string; name: string }> = {};
  
  let maxTemposNoSemestre = 4;
  const unallocatedSlots: any[] = [];

  if (localSlots && localSlots.length > 0) {
    localSlots.forEach((slot: any) => {
      const turmaId = slot.ClassId;
      const dia = slot.dia;
      const tempo = slot.tempo;

      if (slot.Class && !turmasMapeadas[turmaId]) {
        turmasMapeadas[turmaId] = {
          id: turmaId,
          name: slot.Class.name,
          codigo: slot.Class.codigo || slot.Class.code || '',
          curso: slot.Class.Course?.name || slot.Class.Course?.nome || 'Curso Base',
          periodo: Number(slot.Class.periodo_letivo || slot.Class.periodoLetivo || 0)
        };
      }

      if (!dia || !tempo) {
        unallocatedSlots.push(slot);
        return;
      }

      if (!matrixData[turmaId]) matrixData[turmaId] = {};
      if (!matrixData[turmaId][dia]) matrixData[turmaId][dia] = {};
      if (!matrixData[turmaId][dia][tempo]) matrixData[turmaId][dia][tempo] = [];
      matrixData[turmaId][dia][tempo].push(slot);

      if (slot.Teacher && slot.TeacherId) {
        const profId = slot.TeacherId;
        if (!professoresMapeados[profId]) professoresMapeados[profId] = { id: profId, name: slot.Teacher.name };
        if (!teacherMatrixData[profId]) teacherMatrixData[profId] = {};
        if (!teacherMatrixData[profId][dia]) teacherMatrixData[profId][dia] = {};
        if (!teacherMatrixData[profId][dia][tempo]) teacherMatrixData[profId][dia][tempo] = [];
        teacherMatrixData[profId][dia][tempo].push(slot);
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

  const DraggableAulaCard = ({ aula, isUnallocated = false }: { aula: any, isUnallocated?: boolean }) => {
    const isConflict = checkTeacherConflict(aula);

    return (
      <div 
        draggable
        onDragStart={(e) => handleDragStart(e, aula.id)}
        className={`group relative p-2 rounded-xl border shadow-sm flex flex-col items-center justify-center h-full min-h-[5.5rem] cursor-grab active:cursor-grabbing transition-all hover:ring-2 hover:ring-indigo-300 w-full ${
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

        {/* Botão Remover Override Manual */}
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
          <div className="absolute -top-1.5 -right-1.5 bg-red-100 rounded-full p-0.5 shadow-md animate-pulse z-20" title="Conflito: Professor ocupado noutra turma neste horário">
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
        )}

        <div className="flex gap-1 items-center">
          <span className={`inline-block font-mono font-bold text-[10px] bg-white border px-1.5 py-0.5 rounded shadow-sm ${isConflict ? 'text-red-700 border-red-200' : 'text-indigo-700 border-indigo-200'}`}>
            {aula.Subject?.codigo || 'S/C'}
          </span>
          {isUnallocated && aula.Class && (
            <span className="inline-block font-bold text-[9px] bg-slate-700 text-white px-1.5 py-0.5 rounded shadow-sm max-w-[50px] truncate" title={aula.Class.name}>
              {aula.Class.codigo || aula.Class.name}
            </span>
          )}
        </div>

        <p className={`font-semibold leading-tight mt-1.5 mb-1 text-[11px] break-words whitespace-normal text-balance text-center line-clamp-2 max-h-[2.2rem] overflow-hidden ${isConflict ? 'text-red-900' : 'text-slate-800'}`} title={aula.Subject?.nome}>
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
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" /> Processador & Distribuição
          </h3>
          <p className="text-sm text-slate-500 max-w-xl">
            Gere novas grades inteligentes ou dispare os horários consolidados diretamente para os e-mails dos professores.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          {viewMode === 'teacher' && (
            <button
              onClick={handleSendEmailToAll}
              disabled={isSendingBulk || professoresOrdenados.length === 0}
              className="flex-1 lg:flex-none bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSendingBulk ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              E-mail para Todos Docentes
            </button>
          )}
          <button
            onClick={() => {
              setConfirmDialog({
                isOpen: true,
                title: 'Gerar nova grade de horários?',
                description: 'As alterações manuais que você fez serão mantidas, mas os horários automáticos gerados pelo sistema serão recalculados pelo algoritmo genético.',
                onConfirm: () => {
                  generateScheduleMutation.mutate();
                  setConfirmDialog(prev => ({ ...prev, isOpen: false }));
                }
              });
            }}
            disabled={isGenerating}
            className="flex-1 lg:flex-none bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isGenerating ? <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</> : <><Cpu className="w-4 h-4" /> Gerar Nova Grade</>}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando grades...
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

          {/* LAYOUT PRINCIPAL */}
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
            
            {/* COLUNA ESQUERDA: Grelhas */}
            <div className={`space-y-8 ${viewMode === 'class' ? 'xl:col-span-3' : 'xl:col-span-4'}`}>
              
              {/* VISÃO POR TURMA */}
              {viewMode === 'class' && turmasOrdenadas.map((turma) => {
                const turmaId = turma.id;
                const elementId = `grade-turma-${turmaId}`;
                return (
                  <div key={turmaId} id={elementId} className="border rounded-2xl bg-white shadow-sm overflow-hidden bg-white">
                    <div className="bg-slate-900 p-4 text-white flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Grid className="w-4 h-4 text-indigo-400" />
                        <span className="font-mono text-xs font-bold uppercase tracking-wider bg-slate-800 px-2 py-0.5 rounded text-indigo-300">{turma.codigo || 'S/C'}</span>
                        <h4 className="font-bold text-sm mr-2">{turma.name}</h4>
                        <span className="text-[11px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full border border-slate-600">{ turma.curso} {turma.periodo > 0 ? `• ${turma.periodo}º P` : ''}</span>
                      </div>
                      
                      {/* Botão de download do PDF */}
                      <button
                        onClick={() => exportToPDF(elementId, `Grade de Horários - ${turma.name} (${turma.codigo})`)}
                        className="bg-slate-800 hover:bg-indigo-600 text-white font-medium text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                        title="Baixar Grade em PDF"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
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
                                const aulas = matrixData[turmaId]?.[dia]?.[tempo] || [];
                                return (
                                  <td 
                                    key={dia} 
                                    className="p-1.5 text-center align-top relative min-h-[6.5rem]"
                                    onDragOver={handleDragOver}
                                    onDrop={(e) => handleDrop(e, turmaId, dia, tempo)}
                                  >
                                    {aulas.length > 1 ? (
                                      <div className="flex flex-col gap-1.5 p-1 bg-red-50/40 border border-red-300 rounded-xl relative shadow-inner">
                                        <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-red-600 uppercase tracking-wider bg-red-100/80 py-1 rounded">
                                          <AlertCircle className="w-3 h-3 animate-pulse text-red-600 shrink-0" />
                                          Conflito de Horário ({aulas.length})
                                        </div>
                                        <div className="flex flex-col gap-1 w-full">
                                          {aulas.map((aula) => (
                                            <DraggableAulaCard key={aula.id} aula={aula} />
                                          ))}
                                        </div>
                                      </div>
                                    ) : aulas.length === 1 ? (
                                      <DraggableAulaCard aula={aulas[0]} />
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

              {/* VISÃO POR PROFESSOR */}
              {viewMode === 'teacher' && professoresParaExibir.map((prof) => {
                const profId = prof.id;
                const elementId = `grade-professor-${profId}`;
                return (
                  <div key={profId} id={elementId} className="border rounded-2xl bg-white shadow-sm overflow-hidden mb-8 ring-1 ring-slate-100 bg-white">
                    <div className="bg-teal-900 p-4 text-white flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <UserSquare2 className="w-5 h-5 text-teal-300" />
                        <h4 className="font-bold text-sm tracking-wide">{prof.name}</h4>
                      </div>
                      
                      {/* Ações de envio por E-mail e Download de PDF */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSendEmailToTeacher(profId, prof.name)}
                          className="bg-teal-800 hover:bg-teal-700 text-white font-medium text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                          title="Enviar Grade por E-mail"
                        >
                          <Send className="w-3.5 h-3.5" /> Enviar E-mail
                        </button>
                        <button
                          onClick={() => exportToPDF(elementId, `Horário de Aulas - Prof. ${prof.name}`)}
                          className="bg-teal-800 hover:bg-teal-700 text-white font-medium text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                          title="Baixar PDF"
                        >
                          <Download className="w-3.5 h-3.5" /> Baixar PDF
                        </button>
                      </div>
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
                                const aulas = teacherMatrixData[profId]?.[dia]?.[tempo] || [];
                                return (
                                  <td key={dia} className="p-2 text-center align-top">
                                    {aulas.length > 1 ? (
                                      <div className="flex flex-col gap-1.5 p-1 bg-red-50/40 border border-red-300 rounded-xl relative shadow-inner">
                                        <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-red-600 uppercase tracking-wider bg-red-100/80 py-1 rounded">
                                          <AlertCircle className="w-3 h-3 animate-pulse text-red-600 shrink-0" />
                                          Conflito de Docente ({aulas.length})
                                        </div>
                                        <div className="flex flex-col gap-1 w-full">
                                          {aulas.map((aula) => (
                                            <div key={aula.id} className="p-2 rounded-xl bg-teal-50/60 border border-teal-100/80 shadow-sm flex flex-col items-center justify-center min-h-[5.5rem] w-full">
                                              <span className="inline-block font-mono font-bold text-[10px] text-teal-700 bg-white border border-teal-200 px-1.5 py-0.5 rounded shadow-sm">{aula.Subject?.codigo}</span>
                                              <p className="font-semibold text-slate-800 leading-tight mt-1.5 mb-1 text-[11px] break-words text-center line-clamp-2 max-h-[2.2rem] overflow-hidden">{aula.Subject?.nome}</p>
                                              <div className="w-full border-t border-teal-200/60 pt-1 mt-auto">
                                                <span className="text-[10px] font-bold text-teal-800 bg-teal-100/50 px-1.5 py-0.5 rounded truncate inline-block w-full">{aula.Class?.codigo} - {aula.Class?.name}</span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    ) : aulas.length === 1 ? (
                                      <div className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-100/80 shadow-sm flex flex-col items-center justify-center h-full min-h-[5.5rem] w-full">
                                        <span className="inline-block font-mono font-bold text-[10px] text-teal-700 bg-white border border-teal-200 px-1.5 py-0.5 rounded shadow-sm">{aulas[0].Subject?.codigo}</span>
                                        <p className="font-semibold text-slate-800 leading-tight mt-1.5 mb-1 text-[11px] break-words text-center line-clamp-2 max-h-[2.2rem] overflow-hidden">{aulas[0].Subject?.nome}</p>
                                        <div className="w-full border-t border-teal-200/60 pt-1 mt-auto">
                                          <span className="text-[10px] font-bold text-teal-800 bg-teal-100/50 px-1.5 py-0.5 rounded truncate inline-block w-full">{aulas[0].Class?.codigo} - {aulas[0].Class?.name}</span>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="h-full w-full flex items-center justify-center min-h-[5.5rem]">
                                        <span className="text-slate-300 font-light text-[11px] italic">Livre</span>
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
            </div>

            {/* COLUNA DIREITA: Área de Transferência */}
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
                      Arraste turmas da grade e solte aqui para as desassociar, ou retire as que o algoritmo não conseguiu encaixar.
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
      {/* 💡 CORRIGIDO: Adicionado estilo de fundo bg-white sólida e borda explícita para evitar transparências indesejadas do Shadcn */}
      <Dialog open={!!editingSlot} onOpenChange={(open) => !open && setEditingSlot(null)}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl z-50">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-50">Alterar Docente</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300">
              <span className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Disciplina Selecionada:</span>
              <span className="font-bold">{editingSlot?.Subject?.nome}</span> ({editingSlot?.Class?.name})
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Novo Professor</label>
              <select 
                value={selectedNewTeacher} 
                onChange={(e) => setSelectedNewTeacher(e.target.value)}
                className="w-full border rounded-lg p-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Selecione o professor...</option>
                {teachers?.map((t: any) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <button onClick={() => setEditingSlot(null)} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">Cancelar</button>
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

      {/* MODAL DE CONFIRMAÇÃO INTEGRADO (Substitui confirm do browser) */}
      {/* 💡 CORRIGIDO: Adicionado estilo de fundo bg-white sólida e borda explícita para evitar transparências indesejadas do Shadcn */}
      <Dialog open={confirmDialog.isOpen} onOpenChange={(open) => !open && setConfirmDialog(prev => ({ ...prev, isOpen: false }))}>
        <DialogContent className="sm:max-w-[400px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl z-50">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-50">{confirmDialog.title}</DialogTitle>
            <DialogDescription className="pt-2 text-sm text-slate-500 dark:text-slate-400">
              {confirmDialog.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:gap-0">
            <button 
              onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))} 
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={confirmDialog.onConfirm}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-medium"
            >
              Confirmar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}