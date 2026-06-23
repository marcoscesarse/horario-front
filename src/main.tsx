import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter } from '@tanstack/react-router';

// Importa a árvore de rotas gerada automaticamente pelo plug-in do Vite
import { routeTree } from './routeTree.gen';
import './styles.css';

// 1. Cria o cliente do TanStack Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Evita requisições repetidas ao mudar de aba
      retry: 1,
    },
  },
});

// 2. Cria o roteador passando a árvore e injetando o queryClient no contexto
const router = createRouter({
  routeTree,
  context: {
    queryClient,
  },
});

// 3. Registra o roteador no TypeScript para ter autocomplete total nas rotas
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);