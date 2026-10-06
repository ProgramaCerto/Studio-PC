import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  UserPlus,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  sendResetPasswordCode,
  verifyResetPasswordCode,
  resetPasswordWithCode,
} from '../lib/authService';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface UserProfile {
  id?: string;
  name: string;
  username?: string;
  email: string;
  avatarUrl?: string;
  isLoggedIn: boolean;
  role?: string;
  joinedDate?: string;
  isGuest?: boolean;
}

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onLogin: (user: UserProfile) => void;
  onLogout: () => void;
  initialMode?: 'login' | 'register';
  onModeChange?: (mode: 'login' | 'register') => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  initialMode = 'login',
  onModeChange,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot_password'>(initialMode);
  const [showGuestWarning, setShowGuestWarning] = useState(false);

  // Sync authMode when initialMode changes
  React.useEffect(() => {
    if (authMode !== 'forgot_password') {
      setAuthMode(initialMode);
    }
  }, [initialMode]);

  const handleSwitchMode = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setShowGuestWarning(false);
    clearMessages();
    setIsEmailNotRegistered(false);
    setResetEmail('');
    setResetCode('');
    setNewPassword('');
    setConfirmPassword('');
    setResetStep(1);
    setPassword('');
    if (onModeChange) {
      onModeChange(mode);
    }
  };

  // Form State (Login / Cadastro)
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [emailOrUser, setEmailOrUser] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password Reset State
  // Step 1: E-mail -> Step 2: Código -> Step 3: Nova Senha & Confirmar Nova Senha
  const [resetStep, setResetStep] = useState<1 | 2 | 3>(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isEmailNotRegistered, setIsEmailNotRegistered] = useState(false);

  const clearMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  // Quando desloga ou quando o usuário não está logado, limpa campos sensíveis para não vazar e-mails
  React.useEffect(() => {
    if (!currentUser.isLoggedIn) {
      if (!successMsg) {
        setEmailOrUser('');
        setPassword('');
        setName('');
        setUsername('');
        setEmail('');
        setResetEmail('');
        setResetCode('');
        setNewPassword('');
        setConfirmPassword('');
        setResetStep(1);
        setIsEmailNotRegistered(false);
      }
    }
  }, [currentUser.isLoggedIn]);

  if (!isOpen) return null;

  // Abrir fluxo de esqueceu a senha (SEMPRE limpo, nunca pré-preenche para não vazar e-mails de outros usuários)
  const handleOpenForgotPassword = () => {
    setAuthMode('forgot_password');
    setResetStep(1);
    setResetEmail('');
    setResetCode('');
    setNewPassword('');
    setConfirmPassword('');
    setIsEmailNotRegistered(false);
    clearMessages();
    if (onModeChange) onModeChange('login');
  };

  // Voltar do esqueceu a senha para o login (limpa tudo do fluxo de reset)
  const handleBackToLogin = () => {
    setAuthMode('login');
    setResetStep(1);
    setResetEmail('');
    setResetCode('');
    setNewPassword('');
    setConfirmPassword('');
    setIsEmailNotRegistered(false);
    clearMessages();
    if (onModeChange) onModeChange('login');
  };

  // 1. Enviar código para o e-mail (Verifica se está cadastrado)
  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setIsEmailNotRegistered(false);

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setErrorMsg('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await sendResetPasswordCode(resetEmail);

      if (!res.success) {
        if (res.notRegistered) {
          setIsEmailNotRegistered(true);
          setErrorMsg('Esse e-mail ainda não está cadastrado em nossa plataforma.');
        } else {
          setErrorMsg(res.error || 'Erro ao enviar o código para o seu e-mail.');
        }
        return;
      }

      setSuccessMsg('Código de 6 dígitos enviado para seu e-mail! Verifique sua caixa de entrada.');
      setResetStep(2);
    } catch (err: any) {
      setErrorMsg('Falha de conexão ao enviar o código. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Verificar o código digitado
  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetCode.trim()) {
      setErrorMsg('Por favor, digite o código de 6 dígitos recebido.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await verifyResetPasswordCode(resetEmail, resetCode);

      if (!res.success) {
        setErrorMsg(res.error || 'Código incorreto ou expirado. Verifique o e-mail recebido.');
        return;
      }

      // Só depois que ela coloca o código que aparece o campo para ela redefinir a senha
      setSuccessMsg('Código confirmado com sucesso! Agora defina sua nova senha.');
      setResetStep(3);
    } catch (err: any) {
      setErrorMsg('Erro ao verificar o código. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Salvar nova senha
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!newPassword) {
      setErrorMsg('Por favor, digite sua nova senha.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('As senhas não coincidem. Digite a mesma senha nos dois campos.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await resetPasswordWithCode(resetEmail, resetCode, newPassword);

      if (!res.success) {
        setErrorMsg(res.error || 'Erro ao atualizar a senha.');
        return;
      }

      // Redireciona para a tela de login preenchendo o e-mail da pessoa com SENHA VAZIA
      const userEmailAfterReset = resetEmail.trim();

      // Limpa os dados do fluxo de redefinição
      setResetEmail('');
      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
      setResetStep(1);
      setIsEmailNotRegistered(false);

      // Configura a tela de Login
      setAuthMode('login');
      setEmailOrUser(userEmailAfterReset);
      setPassword('');
      if (onModeChange) onModeChange('login');

      // Mensagem clara: não entra direto, pede para digitar a nova senha
      setSuccessMsg('Senha redefinida com sucesso! Digite sua nova senha abaixo para entrar.');
    } catch (err: any) {
      setErrorMsg('Ocorreu um erro ao salvar sua nova senha. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // Login e Cadastro Tradicional (Tabela usuario)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (authMode === 'login') {
      if (!emailOrUser.trim() || !password.trim()) {
        setErrorMsg('Por favor, informe seu e-mail ou nome de usuário e a senha.');
        return;
      }
    } else {
      if (!name.trim() || !username.trim() || !email.trim() || !password.trim()) {
        setErrorMsg('Por favor, preencha todos os campos do cadastro.');
        return;
      }
      if (!email.includes('@')) {
        setErrorMsg('Por favor, insira um e-mail válido.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
    }

    setIsLoading(true);

    try {
      if (authMode === 'register') {
        const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
        const cleanEmail = email.trim().toLowerCase();

        // 1. Verificar se usuário já existe
        const { data: existingUser, error: checkUserError } = await supabase
          .from('usuario')
          .select('id, nome_do_usuario, email')
          .or(`nome_do_usuario.ilike.${cleanUsername},email.ilike.${cleanEmail}`)
          .limit(1);

        if (checkUserError) {
          console.warn('Erro ao verificar usuário existente:', checkUserError.message);
        }

        if (existingUser && existingUser.length > 0) {
          const match = existingUser[0];
          if (match.email && match.email.toLowerCase() === cleanEmail) {
            setErrorMsg('Este e-mail já está cadastrado. Faça login ou use outro e-mail.');
          } else {
            setErrorMsg('Este nome de usuário já está em uso. Escolha outro.');
          }
          setIsLoading(false);
          return;
        }

        // 2. Inserir na tabela usuario com a coluna 'senha'
        const newUserId = generateUUID();
        const payload: Record<string, any> = {
          id: newUserId,
          nome: name.trim(),
          nome_do_usuario: cleanUsername,
          email: cleanEmail,
          senha: password,
        };

        const { data: insertedUser, error: insertError } = await supabase
          .from('usuario')
          .insert([payload])
          .select()
          .single();

        if (insertError) {
          console.error('Erro ao cadastrar usuário:', insertError);
          setErrorMsg('Erro ao criar conta: ' + (insertError.message || 'Tente novamente.'));
          setIsLoading(false);
          return;
        }

        const user: UserProfile = {
          id: insertedUser?.id || newUserId,
          name: insertedUser?.nome || name.trim(),
          username: insertedUser?.nome_do_usuario || cleanUsername,
          email: insertedUser?.email || cleanEmail,
          avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanUsername}`,
          isLoggedIn: true,
          role: 'Dev Pro',
          joinedDate: new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
        };

        onLogin(user);
        onClose();
      } else {
        // Modo Login
        const input = emailOrUser.trim().toLowerCase();
        const cleanInputUser = input.replace(/^@/, '');

        const { data: users, error: searchError } = await supabase
          .from('usuario')
          .select('*')
          .or(`email.ilike.${input},nome_do_usuario.ilike.${cleanInputUser}`)
          .limit(1);

        if (searchError) {
          console.error('Erro ao consultar usuário:', searchError);
          setErrorMsg('Erro de conexão ao verificar credenciais: ' + searchError.message);
          setIsLoading(false);
          return;
        }

        if (!users || users.length === 0) {
          setErrorMsg('Usuário ou e-mail não encontrado. Verifique os dados ou crie uma conta.');
          setIsLoading(false);
          return;
        }

        const foundUser = users[0];

        // Validação da senha
        if (foundUser.senha !== password) {
          setErrorMsg('Senha incorreta. Verifique sua senha ou clique em "Esqueceu a senha?".');
          setIsLoading(false);
          return;
        }

        const userHandle = foundUser.nome_do_usuario || foundUser.email?.split('@')[0] || 'usuario';
        const user: UserProfile = {
          id: foundUser.id,
          name: foundUser.nome || foundUser.nome_do_usuario || 'Usuário',
          username: userHandle,
          email: foundUser.email || '',
          avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${userHandle}`,
          isLoggedIn: true,
          role: foundUser.cargo || 'Dev Pro',
          joinedDate: foundUser.criado_em
            ? new Date(foundUser.criado_em).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
            : new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
        };

        onLogin(user);
        onClose();
      }
    } catch (err: any) {
      console.error('Exceção ao autenticar:', err);
      setErrorMsg('Ocorreu um erro inesperado: ' + (err.message || 'Tente novamente.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Guest Login Prompt (Shows warning that projects won't be saved)
  const handleTriggerGuestPrompt = () => {
    setShowGuestWarning(true);
    clearMessages();
  };

  // Confirm Guest Login after reading warning
  const confirmGuestLogin = () => {
    const guestUser: UserProfile = {
      id: 'guest-' + Date.now(),
      name: 'Visitante',
      username: 'convidado',
      email: 'visitante@programacerto.com',
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=guest`,
      isLoggedIn: true,
      role: 'Visitante',
      joinedDate: 'Hoje',
      isGuest: true,
    };
    onLogin(guestUser);
    setShowGuestWarning(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div
        className="bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm border border-slate-800 text-slate-100 overflow-hidden flex flex-col relative max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative Top Highlight */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500" />

        {/* Modal Header */}
        <div className="p-4 sm:p-5 text-center border-b border-slate-800/80 relative">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center text-slate-950 mx-auto mb-2 shadow-md shadow-sky-500/20">
            {authMode === 'forgot_password' ? (
              <KeyRound className="w-5 h-5 text-slate-950" />
            ) : (
              <Sparkles className="w-5 h-5 text-slate-950" />
            )}
          </div>

          <h2 className="text-base font-extrabold text-slate-100">
            {authMode === 'forgot_password'
              ? resetStep === 1
                ? 'Redefinir Senha'
                : resetStep === 2
                ? 'Código de Verificação'
                : 'Definir Nova Senha'
              : authMode === 'login'
              ? 'Acessar Plataforma'
              : 'Criar Nova Conta'}
          </h2>

          <p className="text-[11px] text-slate-400 mt-0.5">
            {authMode === 'forgot_password'
              ? resetStep === 1
                ? 'Informe seu e-mail para receber o código'
                : resetStep === 2
                ? 'Digite o código de 6 dígitos enviado'
                : 'Cadastre sua nova senha'
              : authMode === 'login'
              ? 'Entre com suas credenciais de acesso'
              : 'Comece a programar em segundos'}
          </p>

          {/* Toggle Login / Register (Only when not in forgot password) */}
          {authMode !== 'forgot_password' && (
            <div className="grid grid-cols-2 bg-slate-950 p-1 rounded-xl border border-slate-800 mt-3">
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  authMode === 'login'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('register')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  authMode === 'register'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Cadastrar
              </button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {/* Mensagem / Confirmação do Modo Convidado */}
          {showGuestWarning ? (
            <div className="space-y-4 py-1 animate-in fade-in">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto shadow-md shadow-amber-500/10">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  Aviso: Modo Convidado
                </h3>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  Ao entrar como convidado, os projetos que você criar ou editar <strong className="text-amber-300 underline underline-offset-2">NÃO ficarão salvos</strong> e serão apagados ao fechar ou atualizar o navegador.
                </p>
                <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800 text-[11px] text-slate-400">
                  Faça login ou crie sua conta para que seus projetos fiquem salvos em segurança na nuvem com um identificador permanente.
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={confirmGuestLogin}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs py-3 rounded-xl transition-all active:scale-95 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4" />
                  <span>Entrar como Convidado mesmo assim</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGuestWarning(false)}
                  className="w-full bg-slate-950 hover:bg-slate-800 text-slate-300 font-bold text-xs py-2.5 rounded-xl border border-slate-800 transition-all flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para Entrar / Cadastrar</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Notifications */}
              {errorMsg && (
                <div className="bg-rose-950/70 border border-rose-800 text-rose-300 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="bg-emerald-950/70 border border-emerald-800 text-emerald-300 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

          {/* ===================== FLUXO DE ESQUECEU A SENHA ===================== */}
          {authMode === 'forgot_password' ? (
            <div className="space-y-3">
              {/* PASSO 1: INSERIR E-MAIL */}
              {resetStep === 1 && (
                <form onSubmit={handleSendResetCode} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">
                      Seu E-mail Cadastrado
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="seu.email@exemplo.com"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoFocus
                        value={resetEmail}
                        onChange={(e) => {
                          setResetEmail(e.target.value);
                          clearMessages();
                          setIsEmailNotRegistered(false);
                        }}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm py-2.5 rounded-xl shadow-lg shadow-sky-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Enviar Código</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {/* Se o e-mail não estiver cadastrado: Botão Criar Conta */}
                  {isEmailNotRegistered && (
                    <button
                      type="button"
                      onClick={() => {
                        handleSwitchMode('register');
                        setEmail(resetEmail);
                      }}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-900/40 transition-all active:scale-95 animate-in fade-in"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Criar Conta com este E-mail</span>
                    </button>
                  )}
                </form>
              )}

              {/* PASSO 2: INSERIR CÓDIGO DE 6 DÍGITOS */}
              {resetStep === 2 && (
                <form onSubmit={handleVerifyResetCode} className="space-y-3">
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 text-center">
                    <span className="text-[11px] text-slate-400 block">
                      Enviamos um código de 6 dígitos para:
                    </span>
                    <span className="text-xs font-bold text-sky-400 block mt-0.5 truncate">
                      {resetEmail}
                    </span>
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
                      value={resetCode}
                      onChange={(e) => {
                        setResetCode(e.target.value.replace(/\D/g, ''));
                        clearMessages();
                      }}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl py-2.5 text-center text-xl font-mono tracking-[8px] text-white outline-none transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || resetCode.length < 6}
                    className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm py-2.5 rounded-xl shadow-lg shadow-sky-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Verificar Código</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <button
                      type="button"
                      onClick={() => setResetStep(1)}
                      className="hover:text-slate-200 transition-colors"
                    >
                      Alterar e-mail
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSendResetCode(e)}
                      disabled={isLoading}
                      className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reenviar código</span>
                    </button>
                  </div>
                </form>
              )}

              {/* PASSO 3: SÓ DEPOIS QUE COLOCA O CÓDIGO APARECE O CAMPO PARA REDEFINIR A SENHA */}
              {resetStep === 3 && (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Nova Senha</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="Mínimo 6 caracteres"
                        autoFocus
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          clearMessages();
                        }}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4 text-sky-400" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Confirmar Nova Senha</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Repita a nova senha"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          clearMessages();
                        }}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4 text-sky-400" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm py-2.5 rounded-xl shadow-lg shadow-sky-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 mt-1"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Salvar Nova Senha</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Voltar para o Login */}
              <div className="pt-2 border-t border-slate-800/80 text-center">
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="text-xs font-semibold text-slate-400 hover:text-sky-400 transition-colors inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para o Login</span>
                </button>
              </div>
            </div>
          ) : (
            /* ===================== FLUXO NORMAL (LOGIN / CADASTRO) ===================== */
            <form onSubmit={handleSubmit} className="space-y-2.5">
              {authMode === 'register' ? (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Nome Completo</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Ex: João da Silva"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearMessages();
                        }}
                        onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Nome de Usuário</label>
                    <div className="relative">
                      <span className="text-slate-500 font-mono text-xs absolute left-3.5 top-1/2 -translate-y-1/2">
                        @
                      </span>
                      <input
                        type="text"
                        placeholder="nomedeusuario"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                          clearMessages();
                        }}
                        onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">E-mail</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="seu.email@exemplo.com"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearMessages();
                        }}
                        onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">E-mail ou Nome de Usuário</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="seu.email@exemplo.com ou usuario"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={emailOrUser}
                      onChange={(e) => {
                        setEmailOrUser(e.target.value);
                        clearMessages();
                      }}
                      onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Senha</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearMessages();
                    }}
                    onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-9 pr-11 py-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-200 active:text-sky-400 transition-colors"
                    title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4 text-sky-400" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {authMode === 'login' && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleOpenForgotPassword}
                      className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                    >
                      Esqueceu a senha?
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm py-3 rounded-2xl shadow-lg shadow-sky-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{authMode === 'login' ? 'Entrar' : 'Criar Conta'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Divider "Ou" & Guest Option (Only on login / register) */}
          {authMode !== 'forgot_password' && (
            <>
              <div className="relative my-2 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-800" />
                </div>
                <div className="relative bg-slate-900 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Ou
                </div>
              </div>

              <div className="space-y-2 pb-1">
                <button
                  type="button"
                  onClick={handleTriggerGuestPrompt}
                  className="w-full bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-200 flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
                >
                  <User className="w-4 h-4 text-sky-400" />
                  <span>Entrar como Convidado</span>
                </button>
              </div>
            </>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
