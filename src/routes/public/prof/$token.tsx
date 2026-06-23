import { useState, useEffect } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Check, Loader2, Save, Calendar, BookOpen, Library } from 'lucide-react';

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

function FormularioPreferenciaProfessor() {
  const { token } = Route.useParams();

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

  // 💡 Cálculo dinâmico do teto baseado nos dias que ele clicou lá em cima
  const maxDiasPossiveis = diasSelecionados.length > 0 ? diasSelecionados.length : 6;

  // Sincroniza os estados com o banco de dados assim que os dados carregam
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

  // Ajusta o valor selecionado se o usuário desmarcar dias e o limite atual estourar as opções válidas
  useEffect(() => {
    if (aulasMax > maxDiasPossiveis) {
      setAulasMax(maxDiasPossiveis);
    }
  }, [diasSelecionados, maxDiasPossiveis, aulasMax]);

  // 2. Mutation para salvar tudo de uma vez
  const savePreferencesMutation = useMutation({
    mutationFn: async () => {
      return await api.post(`/teachers/public/prof/${token}/preferences`, {
        dias: diasSelecionados,
        agendas_max: aulasMax,
        subjectIds: disciplinasSelecionadas, // Envia as disciplinas escolhidas
      });
    },
    onSuccess: () => {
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

          {/* Seção 2: Disciplinas de Preferência */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold border-b pb-2">
              <Library className="w-5 h-5 text-indigo-600" />
              <h2>Quais disciplinas você prefere/pode lecionar?</h2>
            </div>
            <p className="text-xs text-slate-500">
              Selecione as disciplinas que você domina ou tem interesse em assumir neste período letivo.
            </p>
            
            <div className="border rounded-xl bg-white divide-y max-h-60 overflow-y-auto">
              {profile?.availableSubjects?.map((sub: any) => {
                const isChecked = disciplinasSelecionadas.includes(sub.id);
                return (
                  <label key={sub.id} className={`flex items-start gap-3 p-3 text-sm cursor-pointer hover:bg-slate-50 select-none ${isChecked ? 'bg-indigo-50/10' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleDisciplina(sub.id)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 h-4 w-4"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{sub.code}</span>
                        <span className="font-medium text-slate-800">{sub.name}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">Carga semanal: {sub.workloadTempos} tempos</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Seção 3: Limite Máximo de Dias de Trabalho (Ajustado!) */}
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
                className="w-full border rounded-xl p-2.5 text-sm bg-white border-slate-200"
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