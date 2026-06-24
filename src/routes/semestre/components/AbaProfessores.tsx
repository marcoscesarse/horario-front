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

  // 1. Query para buscar os professores
  const { data: teachers, isLoading: loadingTeachers } = useQuery({
    queryKey: ['teachers', semesterId],
    queryFn: async () => {
      const url = semesterId ? `/teachers?semesterId=${semesterId}` : '/teachers';
      const response = await api.get(url);
      return response.data;
    },
  });

  // 2. Mutation: Criar Professor Manualmente (incluindo email)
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

  // 4. Mutation: Importar CSV (Back-end precisa mapear a coluna 'email' se houver)
  const importCSVMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const url = semesterId ? `/import/teachers?semesterId=${semesterId}` : '/import/teachers';
      return await api.post(url, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: (res) => {
      toast.success(`Importação concluída! ${res.data.total} professores adicionados.`);
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
    onError: () => toast.error('Erro ao processar o arquivo CSV.')
  });

  // 5. Mutation: Excluir Professor
  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => await api.delete(`/teachers/${id}`),
    onSuccess: () => {
      toast.success('Professor removido.');
      queryClient.invalidateQueries({ queryKey: ['teachers', semesterId] });
    },
  });

  const handleOpenEdit = (prof: any) => {
    setEditingTeacherId(prof.id);
    setEditTeacherName(prof.name);
    setEditTeacherEmail(prof.email || '');
    setIsEditModalOpen(true);
  };

  const handleCopyLink = (prof: any) => {
    // Extrai o token de acesso do objeto do professor
    const token = prof.access_token;

    if (!token) {
      toast.error('Este professor ainda não possui um token de acesso gerado.');
      return;
    }

    // Monta a URL apontando para a rota pública usando o token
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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start animate-fade-in">
      
      {/* Formulário de Cadastro Lateral */}
      <div className="border bg-slate-50/60 p-4 rounded-xl space-y-3 shadow-sm">
        <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
          <Plus className="w-4 h-4 text-indigo-600" /> Novo Docente
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Nome Completo</label>
            <input type="text" placeholder="Ex: Alan Turing" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500" />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">E-mail institucional</label>
            <input type="email" placeholder="Ex: turing@faculdade.edu" value={teacherEmail} onChange={(e) => setTeacherEmail(e.target.value)} className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-indigo-500" />
          </div>
          <button 
            onClick={() => createTeacherMutation.mutate({ name: teacherName, email: teacherEmail })}
            disabled={createTeacherMutation.isPending || !teacherName.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold p-2 text-xs rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-40 mt-2"
          >
            {createTeacherMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Cadastrar Professor'}
          </button>
        </div>
      </div>

      {/* Lista de Professores */}
      <div className="md:col-span-2 border rounded-xl bg-white overflow-hidden shadow-sm">
        <div className="flex justify-between items-center p-3 bg-slate-50 border-b">
          <div className="font-bold text-xs text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500" /> Corpo Docente
          </div>
          
          <label className="cursor-pointer inline-flex items-center gap-1.5 bg-white border hover:bg-slate-50 text-slate-700 font-semibold text-[11px] px-2.5 py-1 rounded-lg shadow-sm transition-all">
            {importCSVMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" /> : <Upload className="w-3.5 h-3.5 text-slate-500" />}
            <span>Importar CSV</span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" disabled={importCSVMutation.isPending} />
          </label>
        </div>
        
        {loadingTeachers ? (
          <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> Carregando docentes...
          </div>
        ) : teachers?.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400 italic">Nenhum professor cadastrado ainda.</p>
        ) : (
          <div className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider">
                  <TableHead className="pl-4">Nome do Professor</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead className="text-center w-32">Disponibilidade</TableHead>
                  <th className="p-2.5 text-center w-36">Ações</th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teachers?.map((prof: any) => (
                  <TableRow key={prof.id} className="hover:bg-slate-50/40 text-xs">
                    <TableCell className="p-2.5 pl-4 font-medium text-slate-900">{prof.name}</TableCell>
                    <TableCell className="p-2.5 text-slate-500 font-mono text-[11px]">
                      {prof.email ? (
                        <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {prof.email}</span>
                      ) : (
                        <span className="text-slate-400 italic font-light">Não informado</span>
                      )}
                    </TableCell>
                    
                    {/* NOVA COLUNA: STATUS DE RESPOSTA */}
                    <TableCell className="p-2.5 text-center">
                      {prof.is_configured ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide bg-emerald-50 border border-emerald-200 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Respondido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide bg-amber-50 border border-amber-200 text-amber-700">
                          <Clock className="w-3 h-3 text-amber-500" /> Pendente
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="p-2.5 text-center flex items-center justify-center gap-1">
                      {/* Botão Copiar Link */}
                      <button
                        onClick={() => handleCopyLink(prof)}
                        className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                        title="Copiar link com token de acesso"
                      >
                        {copiedId === prof.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                      </button>
                      
                      {/* Botão Editar */}
                      <button
                        onClick={() => handleOpenEdit(prof)}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                        title="Editar professor"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {/* Botão Excluir */}
                      <button
                        onClick={() => { if (confirm(`Deseja remover ${prof.name}?`)) deleteTeacherMutation.mutate(prof.id); }}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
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
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Cadastro do Docente</DialogTitle>
            <DialogDescription>Modifique as credenciais básicas do professor.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">Nome Completo</label>
              <input type="text" value={editTeacherName} onChange={(e) => setEditTeacherName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-600">E-mail Institucional</label>
              <input type="email" value={editTeacherEmail} onChange={(e) => setEditTeacherEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white" />
            </div>
            <button 
              onClick={() => editingTeacherId && updateTeacherMutation.mutate({ id: editingTeacherId, name: editTeacherName, email: editTeacherEmail })}
              disabled={updateTeacherMutation.isPending || !editTeacherName.trim()}
              className="w-full bg-indigo-600 text-white text-sm font-medium py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {updateTeacherMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Alterações'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}