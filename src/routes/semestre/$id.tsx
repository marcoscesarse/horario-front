import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArrowLeft, Users, BookOpen, GraduationCap, CalendarDays } from 'lucide-react';

// Importação dos componentes modulares
import { AbaProfessores } from './components/AbaProfessores';
import { AbaDisciplinas } from './components/AbaDisciplinas';
import { AbaTurmas } from './components/AbaTurmas';
import { AbaGrades } from './components/AbaGrades';

export const Route = createFileRoute('/semestre/$id')({
  component: PainelSemestre,
});

function PainelSemestre() {
  const { id } = Route.useParams();
  const [activeTab, setActiveTab] = useState('professores');

  // =========================================================================
  // QUERIES GLOBAIS (Centralizadas para alimentar os contadores superiores)
  // =========================================================================
  const { data: semester, isLoading: loadingSemester } = useQuery({
    queryKey: ['semester', id],
    queryFn: async () => (await api.get(`/semesters/${id}`)).data,
  });

  const { data: teachers } = useQuery({
    queryKey: ['teachers', id],
    queryFn: async () => (await api.get(`/teachers/semester/${id}`)).data,
  });

  const { data: subjects } = useQuery({
    queryKey: ['subjects', id],
    queryFn: async () => (await api.get(`/subjects?semesterId=${id}`)).data,
  });

  const { data: classes } = useQuery({
    queryKey: ['classes', id],
    queryFn: async () => (await api.get(`/classes?semesterId=${id}`)).data,
  });

  if (loadingSemester) {
    return <div className="p-8 text-center text-sm text-slate-500">Carregando o painel do período...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6 mt-6">
      
      {/* Topo do Painel */}
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 Geometry-50 px-2 py-0.5 rounded">
            Painel de Controle
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            Semestre Letivo: {semester?.name || 'Carregando...'}
          </h1>
        </div>
      </div>

      {/* QUADRO DE INDICADORES SUPERIORES (Restaurado) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Users className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Professores</p>
            <p className="text-xl font-bold text-slate-800">{teachers?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><BookOpen className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Disciplinas</p>
            <p className="text-xl font-bold text-slate-800">{subjects?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><GraduationCap className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Turmas</p>
            <p className="text-xl font-bold text-slate-800">{classes?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white border p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><CalendarDays className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Grades</p>
            <p className="text-xl font-bold text-slate-800">0</p>
          </div>
        </div>
      </div>

      {/* Navegação das Abas */}
      <div className="flex border-b border-slate-200 gap-2">
        {['professores', 'disciplinas', 'turmas','grades'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm capitalize font-medium border-b-2 px-1 transition-all ${
              activeTab === tab 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Renderização do Conteúdo Passando os Dados Carregados */}
      <div className="bg-white border rounded-xl p-6 shadow-sm min-h-[400px]">
        {activeTab === 'professores' && <AbaProfessores semesterId={id} />}
        {activeTab === 'disciplinas' && <AbaDisciplinas semesterId={id} />}
        {activeTab === 'turmas' && <AbaTurmas semesterId={id} subjects={subjects || []} />}
        {activeTab === 'grades' && <AbaGrades semesterId={id} />}
      </div>

    </div>
  );
}