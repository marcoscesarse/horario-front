import { useState } from 'react';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArrowLeft, Users, BookOpen, GraduationCap, CalendarDays } from 'lucide-react';

// Importação dos componentes modulares
import { AbaProfessores } from './components/AbaProfessores';
import { AbaDisciplinas } from './components/AbaDisciplinas';
import { AbaTurmas } from './components/AbaTurmas';
import { AbaGrades } from './components/AbaGrades';

export const Route = createFileRoute('/semestre/$id')({
  beforeLoad: () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      throw redirect({
        to: '/auth',
      });
    }
  },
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
        <Link to="/" className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-600 dark:text-slate-400">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
            Painel de Controle
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
            Semestre Letivo: {semester?.name || 'Carregando...'}
          </h1>
        </div>
      </div>

      {/* QUADRO DE INDICADORES SUPERIORES */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-lg"><Users className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Professores</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{teachers?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg"><GraduationCap className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Turmas</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{classes?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-lg"><BookOpen className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Disciplinas (Ofertadas)</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{subjects?.length ?? 0}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-lg"><CalendarDays className="w-5 h-5" /></div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Grades</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">0</p>
          </div>
        </div>
      </div>

      {/* Navegação das Abas (Ordem Alterada: Turmas antes de Disciplinas) */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto no-scrollbar">
        {['professores', 'turmas', 'disciplinas', 'grades'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm capitalize font-medium border-b-2 px-1 transition-all whitespace-nowrap ${
              activeTab === tab 
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Renderização do Conteúdo Passando os Dados Carregados */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm min-h-[400px]">
        {activeTab === 'professores' && <AbaProfessores semesterId={id} />}
        {/* Agora passamos a lista de classes para a aba de disciplinas */}
        {activeTab === 'turmas' && <AbaTurmas semesterId={id} subjects={subjects || []} />}
        {activeTab === 'disciplinas' && <AbaDisciplinas semesterId={id} classes={classes || []} />}
        {activeTab === 'grades' && <AbaGrades semesterId={id} />}
      </div>

    </div>
  );
}