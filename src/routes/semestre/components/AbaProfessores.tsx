import React, { useState } from 'react';
import { Plus, Users, Pencil, Trash2, Loader2, Upload, Link2, Check, Mail, CheckCircle2, Clock } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableHead
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface AbaProfessoresProps {
  semesterId?: string;
}

export function AbaProfessores({ semesterId }: AbaProfessoresProps) {
  const queryClient = useQueryClient();
  
  // Estados para Cadastro
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');

  // Estados para Edição
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editTeacherName, setEditTeacherName] = useState('');
  const [editTeacherEmail, setEditTeacherEmail] = useState('');

  // Estado para feedback visual de link copiado (guarda o ID do prof copiado temporariamente)
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 1. Query para buscar os professores do semestre de forma filtrada e protegida
  const { data: teachers, isLoading: loadingTeachers } = useQuery({
    queryKey: ['teachers', semesterId],
    queryFn: async () => {
      const url = semesterId ? `/teachers/semester/${semesterId}` : '/teachers';
      const response = await api.get(url);
      return response.data;
    },
  });

  // 2. Mutation: Criar Professor
  const createTeacherMutation = useMutation({
    mutationFn: async (payload: { name: string; email: string }) => 
      await api.post('/teachers', { ...payload, SemesterId: semesterId }),
    onSuccess: () => {
      toast.success('Professor cadastrado com sucesso!');
      setTeacherName('');
      setTeacherEmail('');
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao cadastrar professor'),
  });

  // 3. Mutation: Editar Professor
  const updateTeacherMutation = useMutation({
    mutationFn: async (payload: { id: string; name: string; email: string }) => 
      await api.put(`/teachers/${payload.id}`, payload),
    onSuccess: () => {
      toast.success('Cadastro do professor atualizado!');
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
      setIsEditModalOpen(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao atualizar professor'),
  });

  // 4. Mutation: Importar CSV
  const importCSVMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const url = semesterId ? `/import/teachers?semesterId=${semesterId}` : '/import/teachers';
      return await api.post(url, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: (res) => {
      toast.success(`Importação concluída! ${res.data.total || 0} professores adicionados.`);
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
    onError: () => toast.error('Erro ao processar o arquivo CSV.')
  });

  // 5. Mutation: Excluir Professor
  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/teachers/${id}`),
    onSuccess: () => {
      toast.success('Professor removido com sucesso.');
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao remover professor.')
  });

    // Mutation: Enviar E-mail de Preferências Individual
  const sendEmailMutation = useMutation({
    mutationFn: async (teacherId: string) => {
      return await api.post(`/teachers/${teacherId}/send-preferences-link`, { semesterId });
    },
    onSuccess: (_, teacherId) => {
      const prof = teachers?.find((t: any) => t.id === teacherId);
      toast.success(`E-mail com formulário enviado para o(a) Prof. ${prof?.name || ''}!`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Falha ao enviar e-mail de preferências.');
    }
  });

  // Mutation: Enviar E-mail de Preferências para Todos os Professores
  const sendEmailToAllMutation = useMutation({
    mutationFn: async () => {
      return await api.post(`/teachers/semester/${semesterId}/send-preferences-all`);
    },
    onSuccess: (res: any) => {
      toast.success(res.data?.message || 'E-mails de preferência disparados em massa!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Falha no disparo em massa de e-mails.');
    }
  });


  const handleOpenEdit = (prof: any) => {
    setEditingTeacherId(prof.id);
    setEditTeacherName(prof.name);
    setEditTeacherEmail(prof.email || '');
    setIsEditModalOpen(true);
  };

  const handleCopyLink = (prof: any) => {
    const token = prof.access_token || prof.accessToken;

    if (!token) {
      toast.error('Este professor ainda não possui um token de acesso gerado.');
      return;
    }

    const link = `${window.location.origin}/public/prof/${token}`;
    navigator.clipboard.writeText(link);
    
    setCopiedId(prof.id);
    toast.success('Link com token de acesso copiado!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) importCSVMutation.mutate(file);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Formulário de Cadastro Lateral */}
      <div className="border border-slate-200 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 p-4 rounded-xl space-y-3 shadow-sm">
        <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
          <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Novo Docente
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">Nome Completo</label>
            <input 
              type="text" 
              placeholder="Ex: Alan Turing" 
              value={teacherName} 
              onChange={(e) => setTeacherName(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase block mb-1">E-mail institucional</label>
            <input 
              type="email" 
              placeholder="Ex: turing@faculdade.edu" 
              value={teacherEmail} 
              onChange={(e) => setTeacherEmail(e.target.value)} 
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500" 
            />
          </div>
          <button 
            onClick={() => createTeacherMutation.mutate({ name: teacherName, email: teacherEmail })}
            disabled={createTeacherMutation.isPending || !teacherName.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold p-2 text-xs rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-40 mt-2"
          >
            {createTeacherMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Cadastrar Professor'}
          </button>
        </div>
      </div>

      {/* Lista de Professores */}
      {}
      <div className="md:col-span-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
          <div className="font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500 dark:text-slate-400" /> Corpo Docente
          </div>
           <div className="flex items-center gap-2 flex-wrap">

            {/* 💡 Botão de Disparo em Lote do Formulário de Preferências */}
            {semesterId && (
              <button
                disabled={sendEmailToAllMutation.isPending || !teachers || teachers.length === 0}
                onClick={() => {
                  if (confirm("Deseja enviar o formulário de preferências por e-mail para TODOS os professores ativos neste semestre?")) {
                    sendEmailToAllMutation.mutate();
                  }
                }}
                className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] px-2.5 py-1 rounded-lg shadow-sm transition-all disabled:opacity-50"
                title="Disparar e-mail em massa para os docentes"
              >
                {sendEmailToAllMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                <span>Disparar Formulários</span>
              </button>
            )}

            <label className="cursor-pointer inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] px-2.5 py-1 rounded-lg shadow-sm transition-all">
            {importCSVMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400" /> : <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />}
            <span>Importar CSV</span>
              <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" disabled={importCSVMutation.isPending} />
            </label>
          </div>
        </div>
        
        {loadingTeachers ? (
          <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" /> Carregando docentes...
          </div>
        ) : !teachers || teachers.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 italic">Nenhum professor cadastrado ainda para este período.</p>
        ) : (
          <div className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <TableHead className="pl-4 text-slate-500 dark:text-slate-400">Nome do Professor</TableHead>
                  <TableHead className="text-slate-500 dark:text-slate-400">E-mail</TableHead>
                  <TableHead className="text-center w-32 text-slate-500 dark:text-slate-400">Disponibilidade</TableHead>
                  <TableHead className="text-center w-36 text-slate-500 dark:text-slate-400">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teachers.map((prof: any) => (
                  <TableRow key={prof.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850/40 text-xs border-b border-slate-100 dark:border-slate-800/80">
                    <TableCell className="p-2.5 pl-4 font-medium text-slate-900 dark:text-slate-100">{prof.name}</TableCell>
                    <TableCell className="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      {prof.email ? (
                        <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {prof.email}</span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 italic font-light">Não informado</span>
                      )}
                    </TableCell>
                    
                    {/* Status de Resposta dos Professores com Modo Escuro */}
                    <TableCell className="p-2.5 text-center">
                      {prof.is_configured ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Respondido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400">
                          <Clock className="w-3 h-3 text-amber-500 dark:text-amber-400" /> Pendente
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="p-2.5 text-center flex items-center justify-center gap-1">
                       {/* 💡 Botão Enviar Link de Preferências Individual por E-mail */}
                      <button
                        onClick={() => {
                          if (confirm(`Deseja enviar o link do formulário de preferências para o e-mail de ${prof.name}?`)) {
                            sendEmailMutation.mutate(prof.id);
                          }
                        }}
                        disabled={sendEmailMutation.isPending && sendEmailMutation.variables === prof.id}
                        className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded transition-colors disabled:opacity-50"
                        title="Enviar formulário por e-mail"
                      >
                        {sendEmailMutation.isPending && sendEmailMutation.variables === prof.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Mail className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {/* Botão Copiar Link */}
                      <button
                        onClick={() => handleCopyLink(prof)}
                        className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition-colors"
                        title="Copiar link com token de acesso"
                      >
                        {copiedId === prof.id ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                      </button>
                      
                      {/* Botão Editar */}
                      <button
                        onClick={() => handleOpenEdit(prof)}
                        className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded transition-colors"
                        title="Editar professor"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {/* Botão Excluir */}
                      <button
                        onClick={() => { if (confirm(`Deseja remover ${prof.name}?`)) deleteTeacherMutation.mutate(prof.id); }}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors"
                        title="Excluir professor"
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

      {/* Dialog Modal do shadcn/ui para Edição de Professor */}
      {}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-50">Editar Cadastro do Docente</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-slate-400">Modifique as credenciais básicas do professor.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 dark:text-slate-400">Nome Completo</label>
              <input 
                type="text" 
                value={editTeacherName} 
                onChange={(e) => setEditTeacherName(e.target.value)} 
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder-slate-400 dark:placeholder-slate-500" 
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 dark:text-slate-400">E-mail Institucional</label>
              <input 
                type="email" 
                value={editTeacherEmail} 
                onChange={(e) => setEditTeacherEmail(e.target.value)} 
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder-slate-400 dark:placeholder-slate-500" 
              />
            </div>
            <button 
              onClick={() => editingTeacherId && updateTeacherMutation.mutate({ id: editingTeacherId, name: editTeacherName, email: editTeacherEmail })}
              disabled={updateTeacherMutation.isPending || !editTeacherName.trim()}
              className="w-full bg-indigo-600 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {updateTeacherMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Alterações'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}