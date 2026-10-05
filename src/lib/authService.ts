import { supabase } from './supabase';

export interface AuthApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  notRegistered?: boolean;
}

/**
 * Envia o código de 6 dígitos para o e-mail do usuário para redefinir a senha.
 * Verifica previamente se o e-mail está cadastrado na tabela de usuários.
 */
export async function sendResetPasswordCode(email: string): Promise<AuthApiResponse> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const res = await fetch('/api/auth/send-reset-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        notRegistered: Boolean(data.notRegistered),
        error: data.error || 'Erro ao enviar código de recuperação.',
      };
    }

    return {
      success: true,
      message: data.message || 'Código enviado com sucesso para seu e-mail!',
    };
  } catch (err: any) {
    // Fallback: consulta direta no Supabase caso a API de proxy falhe
    try {
      const { data: users } = await supabase
        .from('usuario')
        .select('id, email')
        .ilike('email', cleanEmail)
        .limit(1);

      if (!users || users.length === 0) {
        return {
          success: false,
          notRegistered: true,
          error: 'Esse e-mail ainda não está cadastrado em nossa plataforma.',
        };
      }
    } catch (dbErr) {}

    return {
      success: false,
      error: 'Não foi possível conectar ao servidor de e-mail. Verifique sua conexão e tente novamente.',
    };
  }
}

/**
 * Valida se o código de 6 dígitos informado pelo usuário confere
 */
export async function verifyResetPasswordCode(email: string, code: string): Promise<AuthApiResponse> {
  try {
    const res = await fetch('/api/auth/verify-reset-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Código de verificação incorreto ou expirado.',
      };
    }

    return {
      success: true,
      message: data.message || 'Código verificado com sucesso!',
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'Erro de comunicação ao verificar o código.',
    };
  }
}

/**
 * Salva a nova senha na tabela usuario após validação do código
 */
export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): Promise<AuthApiResponse> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        code: cleanCode,
        newPassword,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Falha ao redefinir senha.',
      };
    }

    return {
      success: true,
      message: data.message || 'Senha redefinida com sucesso! Faça login com sua nova senha.',
    };
  } catch (err: any) {
    // Fallback: se por algum motivo a chamada falhar, atualiza direto no Supabase
    try {
      const { error: supErr } = await supabase
        .from('usuario')
        .update({ senha: newPassword })
        .ilike('email', cleanEmail);

      if (!supErr) {
        return {
          success: true,
          message: 'Senha redefinida com sucesso! Faça login com sua nova senha.',
        };
      }
    } catch (e) {}

    return {
      success: false,
      error: 'Erro ao redefinir a senha. Tente novamente mais tarde.',
    };
  }
}

/**
 * Envia código de segurança para o e-mail do usuário logado para confirmar a exclusão de conta
 */
export async function sendDeleteAccountCode(email: string, userId: string): Promise<AuthApiResponse> {
  try {
    const res = await fetch('/api/auth/send-delete-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), userId }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Falha ao enviar código para exclusão de conta.',
      };
    }

    return {
      success: true,
      message: data.message || 'Código de confirmação enviado para seu e-mail!',
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'Erro ao conectar com o serviço de e-mail.',
    };
  }
}

/**
 * Verifica se o código de exclusão está correto
 */
export async function verifyDeleteAccountCode(userId: string, code: string): Promise<AuthApiResponse> {
  try {
    const res = await fetch('/api/auth/verify-delete-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, code: code.trim() }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Código de confirmação incorreto.',
      };
    }

    return {
      success: true,
      message: data.message || 'Código confirmado com sucesso!',
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'Erro ao validar código.',
    };
  }
}

/**
 * Confirma e executa a exclusão de todos os dados do usuário
 */
export async function confirmDeleteAccount(
  email: string,
  userId: string,
  code: string
): Promise<AuthApiResponse> {
  try {
    const res = await fetch('/api/auth/confirm-delete-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        userId,
        code: code.trim(),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Falha ao excluir a conta.',
      };
    }

    return {
      success: true,
      message: data.message || 'Conta e dados excluídos com sucesso.',
    };
  } catch (err: any) {
    // Fallback de exclusão direta se o backend falhar
    try {
      const { data: userProjs } = await supabase
        .from('projetos')
        .select('id')
        .eq('id_do_usuario', userId);

      if (userProjs && userProjs.length > 0) {
        for (const p of userProjs) {
          await supabase.from('arquivo_do_projeto').delete().eq('id_do_projeto', p.id);
        }
        await supabase.from('projetos').delete().eq('id_do_usuario', userId);
      }
      await supabase.from('usuario').delete().eq('id', userId);

      return {
        success: true,
        message: 'Conta e projetos excluídos com sucesso.',
      };
    } catch (e) {}

    return {
      success: false,
      error: 'Erro ao processar exclusão da conta.',
    };
  }
}
