// src/routes/auth.tsx
import { createFileRoute } from '@tanstack/react-router';
import AuthScreen from './components/Auth';

export const Route = createFileRoute('/auth')({
  component: AuthScreen,
});