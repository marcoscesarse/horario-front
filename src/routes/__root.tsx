import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { QueryClient } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { Header } from './components/Header';

// Define o que estará disponível no contexto das rotas (ex: o cliente do Query)
interface MyRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  return (
   <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* 💡 O Header ficará fixo no topo de todas as páginas (exceto no /auth) */}
      <Header/>
      
      {/* 💡 O Outlet representa a página interna ativa */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Gerenciador de balões de notificação */}
      <Toaster position="top-right" richColors />
    </div>
  );
}