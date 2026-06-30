import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/components/AbaDisciplinas')({
  component: AbaDisciplinas,
})

import React, { useState } from 'react';
import { Plus, BookOpen, Pencil, Trash2, Loader2, Upload } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function AbaDisciplinas() {
  const queryClient = useQueryClient();

  // Estados locais do formulário de criação
  const [globalSubNome, setGlobalSubNome] = useState('');
  const [globalSubCodigo, setGlobalSubCodigo] = useState('');

  // Estados locais para o Modal de Edição
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubNome, setEditSubNome] = useState('');
  const [editSubCodigo, setEditSubCodigo] = useState('');

  // 1. Query para buscar as disciplinas
  const { data: globalSubjects, isLoading: loadingGlobalSubjects } = useQuery({
    queryKey: ['globalSubjects'],
    queryFn: async () => {
      const response = await api.get('/subjects');
      return response.data;
    },
  });

  // 2. Mutation: Criar Disciplina
  const createGlobalSubjectMutation = useMutation({
    mutationFn: async (payload: { nome: string; codigo: string }) =>
      await api.post('/subjects', payload),
    onSuccess: () => {
      toast.success('Disciplina criada com sucesso!');
      setGlobalSubNome('');
      setGlobalSubCodigo('');
      queryClient.invalidateQueries({ queryKey: ['globalSubjects'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao criar disciplina'),
  });

  // 3. Mutation: Editar Disciplina
  const updateGlobalSubjectMutation = useMutation({
    mutationFn: async (payload: { id: string; nome: string; codigo: string }) =>
      await api.put(`/subjects/${payload.id}`, { nome: payload.nome, codigo: payload.codigo }),
    onSuccess: () => {
      toast.success('Disciplina atualizada com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['globalSubjects'] });
      setIsEditModalOpen(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao atualizar disciplina'),
  });

  // 4. Mutation: Excluir Disciplina
  const deleteGlobalSubjectMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/subjects/${id}`),
    onSuccess: () => {
      toast.success('Disciplina removida do catálogo global.');
      queryClient.invalidateQueries({ queryKey: ['globalSubjects'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao excluir disciplina.'),
  });

  // Importação de arquivo CSV
  const importCSVMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return await api.post('/import/subjects', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: (res) => {
      toast.success(`Importação concluída! ${res.data.importadosComSucesso} disciplinas adicionadas.`);
      queryClient.invalidateQueries({ queryKey: ['globalSubjects'] });
    },
    onError: () => toast.error('Erro ao processar o arquivo CSV. Verifique a estrutura.')
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importCSVMutation.mutate(file);
    }
  };

  const handleOpenEdit = (sub: any) => {
    setEditingSubjectId(sub.id);
    setEditSubNome(sub.nome);
    setEditSubCodigo(sub.codigo);
    setIsEditModalOpen(true);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Formulário de Cadastro Lateral */}
      <div className="border border-slate-200 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 p-4 rounded-xl space-y-3 shadow-sm">
        <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
          <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Nova Matéria Base
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Nome da Disciplina</label>
            <input 
              type="text" 
              placeholder="Ex: Estruturas de Dados" 
              value={globalSubNome} 
              onChange={(e) => setGlobalSubNome(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Sigla / Código</label>
            <input 
              type="text" 
              placeholder="Ex: ED" 
              value={globalSubCodigo} 
              onChange={(e) => setGlobalSubCodigo(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 uppercase focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
          </div>
          <button 
            onClick={() => createGlobalSubjectMutation.mutate({ nome: globalSubNome, codigo: globalSubCodigo })}
            disabled={createGlobalSubjectMutation.isPending || !globalSubNome || !globalSubCodigo}
            className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold p-2 text-xs rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-40 mt-2"
          >
            {createGlobalSubjectMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Salvar no Catálogo'}
          </button>
        </div>
      </div>

      {/* Lista do Catálogo */}
      <div className="md:col-span-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="p-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" /> 
            Catálogo Institucional de Disciplinas 
          </div>
          <label className="cursor-pointer inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] px-2.5 py-1 rounded-lg shadow-sm transition-all">
            {importCSVMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            )}
            <span>Importar CSV</span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" disabled={importCSVMutation.isPending} />
          </label>
        </div>
        
        {loadingGlobalSubjects ? (
          <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" /> Carregando catálogo...
          </div>
        ) : globalSubjects?.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 italic">Nenhuma disciplina cadastrada de forma global ainda.</p>
        ) : (
          <div className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="p-2.5 pl-4 text-left">Código/Sigla</th>
                  <th className="p-2.5 text-left">Nome da Disciplina</th>
                  <th className="p-2.5 text-center w-24">Ações</th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {globalSubjects?.map((sub: any) => (
                  <TableRow key={sub.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/40 text-xs border-b border-slate-100 dark:border-slate-800/80">
                    <TableCell className="p-2.5 pl-4 font-mono font-bold text-slate-600 dark:text-slate-400">{sub.codigo}</TableCell>
                    <TableCell className="p-2.5 font-medium text-slate-900 dark:text-slate-100">{sub.nome}</TableCell>
                    <TableCell className="p-2.5 text-center flex items-center justify-center gap-1">
                      <button 
                        onClick={() => handleOpenEdit(sub)} 
                        className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Tem certeza que deseja excluir ${sub.nome}?`)) {
                            deleteGlobalSubjectMutation.mutate(sub.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Dialog Modal do shadcn/ui para Edição */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-50">Editar Disciplina Base</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-slate-400">Modifique as informações de identificação global da disciplina.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 dark:text-slate-400">Nome da Disciplina</label>
              <input 
                type="text" 
                value={editSubNome} 
                onChange={(e) => setEditSubNome(e.target.value)} 
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder-slate-400 dark:placeholder-slate-500" 
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 dark:text-slate-400">Sigla / Código</label>
              <input 
                type="text" 
                value={editSubCodigo} 
                onChange={(e) => setEditSubCodigo(e.target.value)} 
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder-slate-400 dark:placeholder-slate-500" 
              />
            </div>
            <button 
              onClick={() => editingSubjectId && updateGlobalSubjectMutation.mutate({ id: editingSubjectId, nome: editSubNome, codigo: editSubCodigo })}
              disabled={updateGlobalSubjectMutation.isPending || !editSubNome || !editSubCodigo}
              className="w-full bg-indigo-600 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {updateGlobalSubjectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Alterações'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}