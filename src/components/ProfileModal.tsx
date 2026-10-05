import React, { useState } from 'react';
import {
  User,
  Mail,
  Calendar,
  FolderCode,
  ShieldAlert,
  AlertTriangle,
  X,
  ArrowRight,
  Trash2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { UserProfile } from './LoginModal';
import {
  sendDeleteAccountCode,
  verifyDeleteAccountCode,
  confirmDeleteAccount,
} from '../lib/authService';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  savedProjectsCount: number;
  onAccountDeleted: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  savedProjectsCount,
  onAccountDeleted,
}) => {
  // Exclusão de conta states
  // 'idle' | 'confirm_prompt' | 'enter_code' | 'final_confirm'
  const [deleteStep, setDeleteStep] = useState<'idle' | 'confirm_prompt' | 'enter_code' | 'final_confirm'>('idle');
  const [deleteCode, setDeleteCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const resetDeleteFlow = () => {
    setDeleteStep('idle');
    setDeleteCode('');
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(false);
  };

  const handleClose = () => {
    resetDeleteFlow();
    onClose();
  };

  // 1. Clicou em "Excluir Conta" na tela principal do perfil
  const handleStartDeletePrompt = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setDeleteStep('confirm_prompt');
  };

  // 2. Clicou em "Avançar" na confirmação inicial -> envia código para o e-mail
  const handleConfirmAdvance = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      const res = await sendDeleteAccountCode(currentUser.email, currentUser.id || 'current-user');
      if (!res.success) {
        setErrorMsg(res.error || 'Não foi possível enviar o código para seu e-mail.');
        return;
      }

      setSuccessMsg(`Código enviado com sucesso para ${currentUser.email}!`);
      setDeleteStep('enter_code');
    } catch (err: any) {
      setErrorMsg('Erro ao solicitar código de exclusão. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Reenviar código
  const handleResendCode = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);
    try {
      const res = await sendDeleteAccountCode(currentUser.email, currentUser.id || 'current-user');
      if (!res.success) {
        setErrorMsg(res.error || 'Falha ao reenviar código.');
      } else {
        setSuccessMsg('Novo código enviado para seu e-mail!');
      }
    } catch (e) {
      setErrorMsg('Erro ao reenviar código.');
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Usuário digitou o código e clica em verificar
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteCode.trim()) {
      setErrorMsg('Por favor, informe o código de verificação recebido.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      const res = await verifyDeleteAccountCode(currentUser.id || 'current-user', deleteCode);
      if (!res.success) {
        setErrorMsg(res.error || 'Código incorreto ou expirado.');
        return;
      }

      setSuccessMsg('Código validado com sucesso! Confirme a exclusão abaixo.');
      setDeleteStep('final_confirm');
    } catch (err: any) {
      setErrorMsg('Erro ao verificar código. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Exclusão definitiva de todos os dados e projetos
  const handleExecuteAccountDeletion = async () => {
    setErrorMsg('');
    setIsLoading(true);

    try {
      const res = await confirmDeleteAccount(
        currentUser.email,
        currentUser.id || 'current-user',
        deleteCode
      );

      if (!res.success) {
        setErrorMsg(res.error || 'Erro ao excluir conta.');
        setIsLoading(false);
        return;
      }

      // Concluído com sucesso
      onAccountDeleted();
      handleClose();
    } catch (err: any) {
      setErrorMsg('Ocorreu um erro ao excluir a conta. Tente novamente.');
      setIsLoading(false);
    }
  };

  const userInitial = currentUser.name.trim().replace(/^@/, '').charAt(0).toUpperCase() || 'U';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-800 text-slate-100 overflow-hidden flex flex-col relative max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-500/30">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-100 leading-none">
                Gerenciar Perfil
              </h2>
              <span className="text-[11px] text-slate-400">
                Informações da conta e segurança
              </span>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          
          {/* Messages */}
          {errorMsg && (
            <div className="bg-rose-950/70 border border-rose-800 text-rose-300 px-4 py-3 rounded-2xl text-xs font-medium flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-950/70 border border-emerald-800 text-emerald-300 px-4 py-3 rounded-2xl text-xs font-medium flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {deleteStep === 'idle' && (
            <>
              {/* Profile Card Summary */}
              <div className="flex items-center gap-4 bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center font-extrabold text-2xl text-white shadow-lg ring-2 ring-sky-400/40 shrink-0">
                  {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base text-slate-100 truncate">
                      {currentUser.name}
                    </h3>
                    <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      {currentUser.role || 'Dev Pro'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {currentUser.email || 'Sem e-mail cadastrado'}
                  </p>
                </div>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/50 p-3.5 rounded-2xl border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                    <FolderCode className="w-3.5 h-3.5 text-sky-400" />
                    <span>Projetos Salvos</span>
                  </div>
                  <p className="text-base font-extrabold text-slate-100">
                    {savedProjectsCount} {savedProjectsCount === 1 ? 'projeto' : 'projetos'}
                  </p>
                </div>

                <div className="bg-slate-950/50 p-3.5 rounded-2xl border border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                    <Calendar className="w-3.5 h-3.5 text-sky-400" />
                    <span>Membro desde</span>
                  </div>
                  <p className="text-base font-extrabold text-slate-100">
                    {currentUser.joinedDate || 'Recente'}
                  </p>
                </div>
              </div>

              {/* Zona de Perigo: Excluir Conta */}
              <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Zona de Perigo</span>
                </div>

                <div className="bg-rose-950/20 border border-rose-900/40 rounded-2xl p-4 space-y-3">
                  <div className="space-y-1">
                    <h4 className="font-extrabold text-sm text-slate-100">
                      Excluir Conta Permanentemente
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Ao excluir sua conta, todos os seus dados cadastrais, arquivos de código e projetos salvos serão permanentemente apagados do nosso banco de dados.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartDeletePrompt}
                    className="w-full bg-rose-600/90 hover:bg-rose-600 active:scale-95 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-rose-900/30"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Excluir Conta</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Etapa 1: Confirmação Inicial (Avançar ou Cancelar) */}
          {deleteStep === 'confirm_prompt' && (
            <div className="space-y-4 py-2 text-center animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-7 h-7" />
              </div>

              <div className="space-y-1.5 max-w-sm mx-auto">
                <h3 className="font-extrabold text-base text-slate-100">
                  Você tem certeza que deseja excluir sua conta?
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Para sua total segurança e evitar exclusões indesejadas, enviaremos um código de verificação para o seu e-mail <strong>{currentUser.email}</strong> antes de confirmar.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetDeleteFlow}
                  disabled={isLoading}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs py-3 rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAdvance}
                  disabled={isLoading}
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-rose-900/40 active:scale-95 disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Avançar</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Etapa 2: Inserir Código de Confirmação Recebido no E-mail */}
          {deleteStep === 'enter_code' && (
            <form onSubmit={handleVerifyCode} className="space-y-4 py-2 animate-in fade-in">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center border border-rose-500/30">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-base text-slate-100">
                  Confirmar Código de Exclusão
                </h3>
                <p className="text-xs text-slate-400">
                  Insira o código de 6 dígitos enviado para <strong>{currentUser.email}</strong>
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 block text-center">
                  Código de 6 Dígitos
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  autoFocus
                  value={deleteCode}
                  onChange={(e) => {
                    setDeleteCode(e.target.value.replace(/\D/g, ''));
                    setErrorMsg('');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-2xl py-3 text-center text-2xl font-mono tracking-[8px] text-white outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || deleteCode.length < 6}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-lg shadow-rose-900/40 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Confirmar Código</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <button
                  type="button"
                  onClick={resetDeleteFlow}
                  className="hover:text-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isLoading}
                  className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reenviar código</span>
                </button>
              </div>
            </form>
          )}

          {/* Etapa 3: Confirmação Definitiva */}
          {deleteStep === 'final_confirm' && (
            <div className="space-y-4 py-2 text-center animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-rose-600/20 text-rose-500 border border-rose-500/40 mx-auto flex items-center justify-center">
                <Trash2 className="w-7 h-7" />
              </div>

              <div className="space-y-2 max-w-sm mx-auto">
                <h3 className="font-extrabold text-base text-rose-400">
                  Código Confirmado com Sucesso!
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Após você clicar no botão abaixo, <strong>todos os seus dados, arquivos e projetos</strong> vinculados ao seu ID serão excluídos permanentemente na hora.
                </p>
                <div className="bg-rose-950/40 border border-rose-900/60 p-2.5 rounded-xl text-[11px] text-rose-300 font-semibold">
                  Esta ação não pode ser desfeita.
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetDeleteFlow}
                  disabled={isLoading}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs py-3 rounded-xl transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleExecuteAccountDeletion}
                  disabled={isLoading}
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-rose-900/50 active:scale-95 disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir Conta Definitivamente</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
