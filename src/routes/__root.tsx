import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { QueryClient } from '@tanstack/react-query';
import { Toaster } from 'sonner';

// Define o que estará disponível no contexto das rotas (ex: o cliente do Query)
interface MyRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased">
      {/* O Outlet renderiza a página ativa com base na URL atual */}
      <Outlet />
      
      {/* Gerenciador de notificações/toasts global */}
      <Toaster position="top-right" richColors />
    </div>
  );
}