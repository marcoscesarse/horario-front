import { Link } from '@tanstack/react-router';
import { 
  Sparkles, 
  ArrowRight, 
  Cpu, 
  Grid, 
  Mail, 
  FileText, 
  Lock, 
  ArrowUpRight 
} from 'lucide-react';

export function BoasVindas() {
  return (
    <div className="bg-slate-50 dark:bg-slate-950 transition-colors">
      
      {}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            
            {/* Badge promocional */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 rounded-full text-xs font-bold border border-indigo-100 dark:border-indigo-900/40 shadow-sm animate-pulse">
              <Sparkles className="w-3.5 h-3.5" /> GradeFácil Inteligência Acadêmica v2.0
            </div>

            <h1 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-slate-50 tracking-tight leading-none">
              O jeito inteligente de criar e gerenciar{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">
                horários acadêmicos
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Deixe o nosso motor evolutivo de inteligência artificial distribuir turmas, matérias e professores em segundos, resolvendo conflitos de choque de horários sem estresse.
            </p>

            {/* Botões de chamada para ação */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/auth"
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                Acessar o Painel <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#recursos"
                className="w-full sm:w-auto bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold px-6 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 transition-all flex items-center justify-center gap-1"
              >
                Conhecer Recursos
              </a>
            </div>

          </div>
        </div>

        {/* Efeitos geométricos decorativos em CSS */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-200/20 dark:bg-indigo-900/10 rounded-full blur-3xl pointer-events-none z-0" />
      </section>

      {}
      <section id="recursos" className="py-12 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-xl mx-auto space-y-2 mb-12">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Recursos Prontos para Uso</h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Tudo o que você precisa para automatizar e blindar a distribuição de turmas da sua faculdade.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Feature 1 */}
            <div className="p-5 border border-slate-100 dark:border-slate-800/80 rounded-2xl bg-slate-50/40 dark:bg-slate-950/20 hover:border-indigo-100 dark:hover:border-indigo-900/50 hover:shadow-md transition-all group">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl inline-block mb-4">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Motor Evolutivo Genético</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Avalia bilhões de combinações de aulas para encontrar a convergência perfeita de disciplinas com base em restrições e afinidades de tempo.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-5 border border-slate-100 dark:border-slate-800/80 rounded-2xl bg-slate-50/40 dark:bg-slate-950/20 hover:border-indigo-100 dark:hover:border-indigo-900/50 hover:shadow-md transition-all group">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl inline-block mb-4">
                <Grid className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Arraste & Solte Dinâmico</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Faça ajustes manuais na grade arrastando blocos de aula com validação imediata e indicação inteligente de colisão de horários de docentes.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-5 border border-slate-100 dark:border-slate-800/80 rounded-2xl bg-slate-50/40 dark:bg-slate-950/20 hover:border-indigo-100 dark:hover:border-indigo-900/50 hover:shadow-md transition-all group">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl inline-block mb-4">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Notificações em Lote</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Dispare cronogramas individuais estruturados em formato de tabela HTML direto no e-mail corporativo dos professores após fechar o semestre.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-5 border border-slate-100 dark:border-slate-800/80 rounded-2xl bg-slate-50/40 dark:bg-slate-950/20 hover:border-indigo-100 dark:hover:border-indigo-900/50 hover:shadow-md transition-all group">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl inline-block mb-4">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Exportação Facilitada</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Gere arquivos de visualização em PDF organizados por professor ou por turma, prontos para impressão ou postagem no portal oficial.
              </p>
            </div>

          </div>
        </div>
      </section>

      {}
      <section className="py-12 bg-slate-50 dark:bg-slate-950 transition-all text-center">
        <div className="max-w-xl mx-auto p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800/80 shadow-sm flex flex-col items-center gap-3">
          <div className="p-3 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-full">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100">Acesso Restrito ao Coordenador</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
            Para visualizar os períodos cadastrados e o gerenciador de matrizes curriculares, por favor, realize a sua autenticação no portal.
          </p>
          <Link
            to="/auth"
            className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
          >
            Fazer Login no Sistema <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

    </div>
  );
}