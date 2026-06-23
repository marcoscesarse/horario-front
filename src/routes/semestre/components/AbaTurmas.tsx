import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, Loader2, Trash2, GraduationCap } from 'lucide-react';

export function AbaTurmas({ semesterId }: { semesterId: string; subjects: any[] }) {
  const queryClient = useQueryClient();
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [classTurno, setClassTurno] = useState('matutino');
  
  // NOVOS ESTADOS PARA O CURSO E PERÍODO
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedPeriodo, setSelectedPeriodo] = useState('1');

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

  // Mutation para criar a turma com as novas amarrações estruturais
  const createClassMutation = useMutation({
    mutationFn: async (newClass: any) => await api.post('/classes', newClass),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes', semesterId] });
      setClassName(''); setClassCode(''); setSelectedCourseId('');
    },
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/classes/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['classes', semesterId] }),
  });

  return (
    <div className="flex flex-col md:flex-row gap-6">
      
      {/* Formulário lateral de cadastro ajustado */}
      <div className="w-full md:w-80 border p-4 rounded-xl bg-slate-50 h-fit space-y-3 shadow-sm">
        <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
          <GraduationCap className="w-4 h-4 text-indigo-600" /> Cadastrar Turma
        </h3>
        
        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Nome da Turma</label>
          <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white" placeholder="Ex: Engenharia 1º Período Noturno" />
        </div>

        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Código / Sigla</label>
          <input type="text" value={classCode} onChange={(e) => setClassCode(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white uppercase" placeholder="Ex: ENG-1N" />
        </div>

        {/* SELECT DE CURSO */}
        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Curso Vinculado</label>
          <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white">
            <option value="">Selecione o Curso...</option>
            {courses?.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name} ({c.codigo})</option>
            ))}
          </select>
        </div>

        {/* SELECT DE PERÍODO */}
        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Período da Matriz</label>
          <select value={selectedPeriodo} onChange={(e) => setSelectedPeriodo(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}º Período</option>)}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Turno</label>
          <select value={classTurno} onChange={(e) => setClassTurno(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white">
            <option value="matutino">Matutino</option>
            <option value="vespertino">Vespertino</option>
            <option value="noturno">Noturno</option>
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
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg p-2 text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
        >
          {createClassMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Plus className="w-3.5 h-3.5" /> Adicionar Turma</>}
        </button>
      </div>

      {/* Grid/Tabela de Listagem */}
      <div className="flex-1">
        {isLoading ? (
          <div className="text-center py-6 text-xs text-slate-400">Carregando turmas...</div>
        ) : classes?.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed rounded-xl">Nenhuma turma cadastrada neste semestre.</div>
        ) : (
          <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 border-b font-bold text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Sigla</th>
                  <th className="p-3">Nome da Turma</th>
                  <th className="p-3 text-center">Curso Base</th>
                  <th className="p-3 text-center">Período Letivo</th>
                  <th className="p-3 text-center">Turno</th>
                  <th className="p-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-700">
                {classes?.map((c: any) => (
                  <tr key={c.id} className="hover:bg-slate-50/50">
                    {/* 1. Coluna SIGLA: Mostra o código correto da turma */}
                    <td className="p-3 font-mono font-bold text-indigo-600">{c.code}</td>
                    
                    {/* 2. Coluna NOME: Mostra o nome completo da turma */}
                    <td className="p-3 font-medium text-slate-900">{c.name}</td>
                    
                    {/* 3. Coluna CURSO BASE: Agora lê dinamicamente a sigla do curso incluído pelo back-end */}
                    <td className="p-3 text-center">
                      <span className="bg-slate-100 font-bold px-2 py-0.5 rounded text-slate-600 text-[10px]">
                        {c.Course?.name || 'N/A'}
                      </span>
                    </td>
                    
                    {/* 4. Coluna PERÍODO LETIVO: Lê a propriedade periodo_letivo salva na turma */}
                    <td className="p-3 text-center font-bold text-slate-800">
                      {c.periodo_letivo ? `${c.periodo_letivo}º` : '—'}
                    </td>
                    
                    <td className="p-3 text-center capitalize text-slate-500">{c.turno}</td>
                    <td className="p-3 text-center">
                      <button 
                        onClick={() => { if (window.confirm(`Excluir a turma ${c.name}?`)) deleteClassMutation.mutate(c.id); }} 
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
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
    </div>
  );
}