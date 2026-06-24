import { useState, useEffect, useMemo } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation , useQueryClient} from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Check, Loader2, Save, Calendar, BookOpen, Library, GraduationCap } from 'lucide-react';

export const Route = createFileRoute('/public/prof/$token')({
  component: FormularioPreferenciaProfessor,
});

const DIAS_SEMANA = [
  { id: 'segunda', label: 'Segunda-feira' },
  { id: 'terca', label: 'Terça-feira' },
  { id: 'quarta', label: 'Quarta-feira' },
  { id: 'quinta', label: 'Quinta-feira' },
  { id: 'sexta', label: 'Sexta-feira' },
  { id: 'sabado', label: 'Sábado' },
];

// Tipagem para auxiliar o agrupamento
interface AvailableSubject {
  id: string;
  name: string;
  code: string;
  workloadTempos: number;
  periodoLetivo: number;
  courseName: string;
}


function FormularioPreferenciaProfessor() {
  const { token } = Route.useParams();
  const queryClient = useQueryClient();
  // 1. Busca perfil unificado do professor
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['publicTeacherProfile', token],
    queryFn: async () => {
      const response = await api.get(`/teachers/public/prof/${token}`);
      return response.data;
    },
  });

  const [diasSelecionados, setDiasSelecionados] = useState<string[]>([]);
  const [aulasMax, setAulasMax] = useState<number>(4);
  const [disciplinasSelecionadas, setDisciplinasSelecionadas] = useState<string[]>([]);

  const maxDiasPossiveis = diasSelecionados.length > 0 ? diasSelecionados.length : 6;

 // 💡 Agrupamento Inteligente atualizado e blindado contra nomes de propriedades
  const groupedSubjects = useMemo(() => {
    if (!profile?.availableSubjects) return {};

    const groups: Record<string, Record<number, any[]>> = {};

    profile.availableSubjects.forEach((sub: any) => {
      // 1. Normaliza as propriedades caso elas venham de relacionamentos do Sequelize (ex: sub.CourseBase.name)
      const curso = sub.courseName || sub.Course?.name || sub.CourseSubject?.Course?.name || 'Outros Cursos';
      
      // 2. Normaliza o período letivo
      const periodo = sub.periodoLetivo || sub.periodo_letivo || sub.CourseSubject?.periodo_letivo || 1;

      // 3. Normaliza os dados da matéria interna se o back-end envelopou o Subject
      const normalizedSub = {
        id: sub.id, // ID do CourseSubject usado para o checkbox
        name: sub.name || sub.Subject?.nome || sub.nome,
        code: sub.code || sub.codigo || sub.Subject?.codigo || sub.code,
        workloadTempos: sub.workloadTempos || sub.carga_tempos || sub.CourseSubject?.carga_tempos || 0
      };

      if (!groups[curso]) groups[curso] = {};
      if (!groups[curso][periodo]) groups[curso][periodo] = [];

      groups[curso][periodo].push(normalizedSub);
    });

    return groups;
  }, [profile?.availableSubjects]);

  // Sincroniza os estados com o banco de dados
  useEffect(() => {
    if (profile) {
      if (profile.preferences) {
        setDiasSelecionados(profile.preferences.dias || []);
        setAulasMax(profile.preferences.aulas_max || 4);
      }
      if (profile.chosenSubjectIds) {
        setDisciplinasSelecionadas(profile.chosenSubjectIds);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (aulasMax > maxDiasPossiveis) {
      setAulasMax(maxDiasPossiveis);
    }
  }, [diasSelecionados, maxDiasPossiveis, aulasMax]);

  // 2. Mutation para salvar
  const savePreferencesMutation = useMutation({
      mutationFn: async () => {
        return await api.post(`/teachers/public/prof/${token}/preferences`, {
          dias: diasSelecionados,
          agendas_max: aulasMax,
          subjectIds: disciplinasSelecionadas,
        });
      },
      onSuccess: () => {
        // 💡 ISSO FORÇA A GRID DO ADMINISTRADOR A SE ATUALIZAR EM TEMPO REAL:
        queryClient.invalidateQueries({ queryKey: ['teachers'] });
        queryClient.invalidateQueries({ queryKey: ['publicTeacherProfile', token] });
        
        alert('Suas preferências e disciplinas foram salvas com sucesso!');
      },
    });

  const toggleDia = (diaId: string) => {
    setDiasSelecionados((prev) =>
      prev.includes(diaId) ? prev.filter((d) => d !== diaId) : [...prev, diaId]
    );
  };

  const toggleDisciplina = (subjectId: string) => {
    setDisciplinasSelecionadas((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-2">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
          <p className="text-sm text-slate-500">Carregando formulário de acesso...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6 text-center shadow-sm">
          <p className="text-red-600 font-semibold">Link de acesso inválido ou expirado.</p>
          <p className="text-xs text-slate-500 mt-1">Solicite um novo link ao coordenador do seu curso.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto bg-white border rounded-2xl shadow-sm overflow-hidden">
        
        {/* Cabeçalho */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 p-6 text-white">
          <span className="text-xs font-bold uppercase tracking-wider bg-indigo-500/50 px-2 py-1 rounded">
            Preenchimento de Disponibilidade e Competências
          </span>
          <h1 className="text-2xl font-bold mt-2">{profile?.name}</h1>
          <p className="text-indigo-100 text-sm mt-1">{profile?.email}</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); savePreferencesMutation.mutate(); }} className="p-6 space-y-8">
          
          {/* Seção 1: Dias Disponíveis */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b pb-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <h2>Quais dias da semana você pode dar aula?</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DIAS_SEMANA.map((dia) => {
                const isSelected = diasSelecionados.includes(dia.id);
                return (
                  <button
                    key={dia.id}
                    type="button"
                    onClick={() => toggleDia(dia.id)}
                    className={`p-3 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between ${
                      isSelected ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {dia.label}
                    {isSelected && <Check className="w-4 h-4 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seção 2: Disciplinas de Preferência AGRUPADAS */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b pb-2">
              <Library className="w-5 h-5 text-indigo-600" />
              <h2>Quais disciplinas você prefere/pode lecionar?</h2>
            </div>
            <p className="text-xs text-slate-500">
              Selecione as disciplinas que você domina ou tem interesse em assumir neste período letivo, organizadas por curso.
            </p>
            
            {/* Container Rolável Principal */}
            <div className="border rounded-xl bg-white max-h-[450px] overflow-y-auto p-4 space-y-6">
              {Object.keys(groupedSubjects).length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-4">Nenhuma disciplina ofertada para seleção.</p>
              ) : (
                Object.entries(groupedSubjects).map(([curso, periodos]) => (
                  <div key={curso} className="space-y-3">
                    {/* Título do Curso */}
                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-700 uppercase tracking-wide bg-slate-100 p-2 rounded-lg">
                      <GraduationCap className="w-4 h-4 text-slate-500" />
                      {curso}
                    </div>

                    {/* Mapeia os Períodos do Curso */}
                    {Object.entries(periodos).sort(([a], [b]) => Number(a) - Number(b)).map(([periodo, subs]) => (
                      <div key={periodo} className="pl-2 space-y-2">
                        <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider pl-1 border-l-2 border-indigo-400">
                          {periodo}º Período
                        </div>

                        {/* Bloco de Disciplinas daquele Período */}
                        <div className="grid grid-cols-1 gap-1.5">
                          {subs.map((sub) => {
                            const isChecked = disciplinasSelecionadas.includes(sub.id);
                            return (
                              <label key={sub.id} className={`flex items-start gap-3 p-2.5 text-xs rounded-lg border cursor-pointer select-none transition-colors hover:bg-slate-50 ${isChecked ? 'bg-indigo-50/40 border-indigo-200' : 'border-slate-100 bg-white'}`}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleDisciplina(sub.id)}
                                  className="mt-0.5 rounded border-slate-300 text-indigo-600 h-3.5 w-3.5 focus:ring-indigo-500"
                                />
                                <div className="flex-1">
                                  <div className="flex items-baseline gap-2">
                                    <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded">{sub.code}</span>
                                    <span className="font-semibold text-slate-800">{sub.name}</span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 mt-0.5">Carga semanal: {sub.workloadTempos} tempos</p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Seção 3: Limite Máximo de Dias de Trabalho */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b pb-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              <h2>Limite de dias de trabalho na semana</h2>
            </div>
            <p className="text-xs text-slate-500">
              Mesmo que você tenha marcado disponibilidade em vários dias acima, em quantos dias da semana, **no máximo**, você deseja efetivamente lecionar?
            </p>
            <div className="w-full sm:w-64">
              <select 
                value={aulasMax} 
                onChange={(e) => setAulasMax(Number(e.target.value))} 
                className="w-full border rounded-xl p-2.5 text-sm bg-white border-slate-200 focus:outline-indigo-500"
              >
                {Array.from({ length: maxDiasPossiveis }, (_, i) => i + 1).map(num => (
                  <option key={num} value={num}>
                    No máximo {num} {num === 1 ? 'dia' : 'dias'} por semana
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Botão de Envio */}
          <div className="pt-4 border-t flex justify-end">
            <button
              type="submit"
              disabled={savePreferencesMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl px-6 py-2.5 text-sm transition-colors flex items-center gap-2 disabled:opacity-60 shadow-sm"
            >
              {savePreferencesMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Salvar minhas preferências
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}