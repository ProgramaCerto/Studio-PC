import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Enable CORS for all API endpoints
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Initialize Gemini AI Client lazily/safely
  const getGenAI = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // API Health Endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Supabase Server Client for Auth & Data Operations
  const rawSupabaseUrl = process.env.VITE_SUPABASE_URL || 'https://huvfsngqfnxzshsolrso.supabase.co';
  const supabaseServerUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
  const supabaseServerKey = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_xJ1ur8-kEuzNu9b0yDxJoQ_0vAYlBZC';
  const supabaseServer = createClient(supabaseServerUrl, supabaseServerKey);

  // Email Transporter (Gmail Oficial Studio PC)
  const mailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'programacerto.suporte@gmail.com',
      pass: 'dqvhqszhqiyudvxb',
    },
  });

  // Store for verification codes (in-memory with TTL)
  interface VerificationEntry {
    code: string;
    email: string;
    userId?: string;
    purpose: 'reset_password' | 'delete_account';
    expiresAt: number;
    attempts: number;
    verified: boolean;
  }
  const verificationStore = new Map<string, VerificationEntry>();

  const generate6DigitCode = (): string => {
    return String(Math.floor(100000 + Math.random() * 900000));
  };

  // 1. Enviar código de recuperação de senha
  app.post('/api/auth/send-reset-code', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email || typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({ success: false, error: 'Por favor, informe seu e-mail.' });
      }

      const cleanEmail = email.trim().toLowerCase();

      // Verificar se o e-mail está cadastrado na tabela de usuários do Supabase
      const { data: users, error: searchErr } = await supabaseServer
        .from('usuario')
        .select('id, email, nome_do_usuario, nome')
        .ilike('email', cleanEmail)
        .limit(1);

      if (searchErr) {
        console.error('Erro ao consultar usuário no banco:', searchErr.message);
      }

      // Se NÃO estiver cadastrado: mensagem e flag exatas solicitadas pelo usuário
      if (!users || users.length === 0) {
        return res.status(404).json({
          success: false,
          notRegistered: true,
          error: 'Esse e-mail ainda não está cadastrado em nossa plataforma.',
        });
      }

      const foundUser = users[0];
      const code = generate6DigitCode();

      // Armazena com validade de 15 minutos
      verificationStore.set(`reset:${cleanEmail}`, {
        code,
        email: cleanEmail,
        purpose: 'reset_password',
        expiresAt: Date.now() + 15 * 60 * 1000,
        attempts: 0,
        verified: false,
      });

      const htmlContent = `
        <div style="background-color: #090d16; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f1f5f9;">
          <div style="max-width: 520px; margin: 0 auto; background: #0f172a; border-radius: 24px; border: 1px solid #1e293b; padding: 36px 28px; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="display: inline-block; background: linear-gradient(135deg, #0ea5e9, #2563eb); border-radius: 14px; padding: 10px 20px; margin-bottom: 12px;">
                <span style="font-size: 17px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px;">Studio PC</span>
              </div>
              <h2 style="color: #f8fafc; font-size: 20px; font-weight: 800; margin: 8px 0 4px 0;">Redefinição de Senha</h2>
              <p style="color: #94a3b8; font-size: 13px; margin: 0;">Recuperação de Acesso à Conta</p>
            </div>

            <p style="color: #e2e8f0; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
              Olá${foundUser.nome ? ` <strong>${foundUser.nome}</strong>` : ''},
            </p>

            <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
              Esse é seu código para você redefinir sua senha na plataforma <strong>Studio PC</strong>:
            </p>

            <div style="background: linear-gradient(135deg, #0284c7, #2563eb); border-radius: 16px; padding: 22px 20px; text-align: center; margin: 24px 0; box-shadow: 0 10px 25px rgba(2, 132, 199, 0.35);">
              <div style="font-size: 40px; font-weight: 900; letter-spacing: 12px; color: #ffffff; font-family: 'Courier New', Courier, monospace; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                ${code}
              </div>
            </div>

            <div style="background: #1e293b; border-radius: 12px; padding: 14px 16px; margin: 20px 0; border: 1px solid #334155;">
              <p style="color: #94a3b8; font-size: 12px; margin: 0; line-height: 1.5;">
                ⏰ Este código é válido por <strong>15 minutos</strong>. Copie e cole na plataforma para cadastrar sua nova senha.
              </p>
            </div>

            <hr style="border: 0; border-top: 1px solid #1e293b; margin: 28px 0 20px 0;" />

            <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 0; text-align: center;">
              Se você não reconhece isso ou não solicitou a redefinição, ignore este e-mail.
            </p>
          </div>
        </div>
      `;

      await mailTransporter.sendMail({
        from: '"Studio PC" <programacerto.suporte@gmail.com>',
        to: cleanEmail,
        subject: 'Código para redefinir sua senha - Studio PC',
        text: `Esse é seu código para você redefinir sua senha na plataforma Studio PC:\n\n${code}\n\nSe você não reconhece isso, ignore este e-mail.`,
        html: htmlContent,
      });

      return res.json({
        success: true,
        message: 'Código de redefinição enviado com sucesso para o seu e-mail!',
      });
    } catch (err: any) {
      console.error('Erro ao enviar código de recuperação:', err);
      return res.status(500).json({
        success: false,
        error: 'Falha ao enviar código para o e-mail: ' + (err.message || 'Erro desconhecido'),
      });
    }
  });

  // 2. Verificar código de recuperação de senha
  app.post('/api/auth/verify-reset-code', (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) {
        return res.status(400).json({ success: false, error: 'E-mail e código são obrigatórios.' });
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanCode = String(code).trim();
      const key = `reset:${cleanEmail}`;
      const entry = verificationStore.get(key);

      if (!entry) {
        return res.status(400).json({ success: false, error: 'Nenhum código solicitado ou o código expirou. Solicite um novo código.' });
      }

      if (Date.now() > entry.expiresAt) {
        verificationStore.delete(key);
        return res.status(400).json({ success: false, error: 'O código expirou. Por favor, solicite um novo código.' });
      }

      if (entry.code !== cleanCode) {
        entry.attempts += 1;
        if (entry.attempts >= 5) {
          verificationStore.delete(key);
          return res.status(400).json({ success: false, error: 'Muitas tentativas incorretas. Solicite um novo código.' });
        }
        return res.status(400).json({ success: false, error: 'Código incorreto. Verifique o código de 6 dígitos que chegou no seu e-mail.' });
      }

      entry.verified = true;
      return res.json({ success: true, message: 'Código verificado com sucesso!' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Erro ao verificar código.' });
    }
  });

  // 3. Atualizar a nova senha na tabela usuario
  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { email, code, newPassword } = req.body;
      if (!email || !code || !newPassword) {
        return res.status(400).json({ success: false, error: 'Dados incompletos para redefinição.' });
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanCode = String(code).trim();
      const key = `reset:${cleanEmail}`;
      const entry = verificationStore.get(key);

      if (!entry || entry.code !== cleanCode) {
        return res.status(400).json({ success: false, error: 'Código inválido ou expirado. Por favor, reinicie a solicitação.' });
      }

      if (Date.now() > entry.expiresAt) {
        verificationStore.delete(key);
        return res.status(400).json({ success: false, error: 'O código expirou. Solicite um novo código.' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      }

      // Atualiza diretamente a coluna 'senha' na tabela usuario
      const { error: updateErr } = await supabaseServer
        .from('usuario')
        .update({ senha: newPassword })
        .ilike('email', cleanEmail);

      if (updateErr) {
        console.error('Erro ao atualizar senha no Supabase:', updateErr.message);
        return res.status(500).json({ success: false, error: 'Erro ao salvar a nova senha: ' + updateErr.message });
      }

      // Remove código da memória
      verificationStore.delete(key);

      // Envia notificação de confirmação
      try {
        await mailTransporter.sendMail({
          from: '"Studio PC" <programacerto.suporte@gmail.com>',
          to: cleanEmail,
          subject: 'Sua senha foi redefinida com sucesso - Studio PC',
          html: `
            <div style="background-color: #090d16; padding: 36px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f1f5f9;">
              <div style="max-width: 500px; margin: 0 auto; background: #0f172a; border-radius: 20px; border: 1px solid #1e293b; padding: 32px 24px;">
                <h2 style="color: #38bdf8; margin: 0 0 12px 0; font-size: 18px;">Senha Redefinida</h2>
                <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                  A sua senha de acesso à plataforma <strong>Studio PC</strong> foi redefinida com sucesso.
                </p>
                <p style="color: #94a3b8; font-size: 13px; line-height: 1.5; margin-top: 16px;">
                  Agora você já pode fazer login normalmente na plataforma usando sua nova senha.
                </p>
              </div>
            </div>
          `,
          text: 'Sua senha no Studio PC foi redefinida com sucesso. Faça login com sua nova senha.',
        });
      } catch (mailErr) {
        console.warn('Aviso: e-mail de aviso de senha redefinida:', mailErr);
      }

      return res.json({
        success: true,
        message: 'Senha redefinida com sucesso! Faça login com sua nova senha.',
      });
    } catch (err: any) {
      console.error('Erro no endpoint de reset-password:', err);
      return res.status(500).json({ success: false, error: 'Erro ao redefinir a senha: ' + (err.message || 'Erro interno') });
    }
  });

  // 4. Enviar código de confirmação para exclusão de conta
  app.post('/api/auth/send-delete-code', async (req, res) => {
    try {
      const { email, userId } = req.body;
      if (!email || !userId) {
        return res.status(400).json({ success: false, error: 'E-mail e identificação do usuário são obrigatórios.' });
      }

      const cleanEmail = email.trim().toLowerCase();
      const code = generate6DigitCode();

      verificationStore.set(`delete:${userId}`, {
        code,
        email: cleanEmail,
        userId,
        purpose: 'delete_account',
        expiresAt: Date.now() + 15 * 60 * 1000,
        attempts: 0,
        verified: false,
      });

      const htmlContent = `
        <div style="background-color: #090d16; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f1f5f9;">
          <div style="max-width: 520px; margin: 0 auto; background: #0f172a; border-radius: 24px; border: 1px solid #4c1d29; padding: 36px 28px; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="display: inline-block; background: linear-gradient(135deg, #e11d48, #be123c); border-radius: 14px; padding: 10px 20px; margin-bottom: 12px;">
                <span style="font-size: 17px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px;">Studio PC</span>
              </div>
              <h2 style="color: #fda4af; font-size: 20px; font-weight: 800; margin: 8px 0 4px 0;">Confirmação de Exclusão de Conta</h2>
              <p style="color: #94a3b8; font-size: 13px; margin: 0;">Código de Segurança para Exclusão</p>
            </div>

            <p style="color: #e2e8f0; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
              Você solicitou a <strong>exclusão definitiva da sua conta</strong> na plataforma Studio PC.
            </p>

            <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
              Para confirmar que é você mesmo que deseja excluir sua conta e proteger seus dados, digite o código de confirmação abaixo:
            </p>

            <div style="background: linear-gradient(135deg, #e11d48, #9f1239); border-radius: 16px; padding: 22px 20px; text-align: center; margin: 24px 0; box-shadow: 0 10px 25px rgba(225, 29, 72, 0.35);">
              <div style="font-size: 40px; font-weight: 900; letter-spacing: 12px; color: #ffffff; font-family: 'Courier New', Courier, monospace; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                ${code}
              </div>
            </div>

            <div style="background: #2a1218; border-radius: 12px; padding: 14px 16px; margin: 20px 0; border: 1px solid #4c1d29;">
              <p style="color: #fda4af; font-size: 12px; margin: 0; line-height: 1.5; font-weight: 600;">
                ⚠️ ATENÇÃO: Após você confirmar a exclusão, todos os seus dados, arquivos e projetos vinculados ao seu ID serão permanentemente excluídos na hora.
              </p>
            </div>

            <hr style="border: 0; border-top: 1px solid #1e293b; margin: 28px 0 20px 0;" />

            <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 0; text-align: center;">
              Se você não solicitou a exclusão da sua conta, altere sua senha imediatamente e ignore este e-mail.
            </p>
          </div>
        </div>
      `;

      await mailTransporter.sendMail({
        from: '"Studio PC" <programacerto.suporte@gmail.com>',
        to: cleanEmail,
        subject: 'Código para confirmação de exclusão de conta - Studio PC',
        text: `Código para confirmação de exclusão da sua conta no Studio PC: ${code}\n\nSe você não solicitou a exclusão, altere sua senha e ignore este e-mail.`,
        html: htmlContent,
      });

      return res.json({
        success: true,
        message: 'Código de confirmação enviado para o seu e-mail!',
      });
    } catch (err: any) {
      console.error('Erro ao enviar código de exclusão:', err);
      return res.status(500).json({
        success: false,
        error: 'Falha ao enviar código para o e-mail: ' + (err.message || 'Erro'),
      });
    }
  });

  // 5. Verificar código de exclusão de conta
  app.post('/api/auth/verify-delete-code', (req, res) => {
    try {
      const { userId, code } = req.body;
      if (!userId || !code) {
        return res.status(400).json({ success: false, error: 'Identificação e código são obrigatórios.' });
      }

      const key = `delete:${userId}`;
      const entry = verificationStore.get(key);

      if (!entry) {
        return res.status(400).json({ success: false, error: 'Nenhum código de exclusão solicitado ou expirou. Solicite um novo código.' });
      }

      if (Date.now() > entry.expiresAt) {
        verificationStore.delete(key);
        return res.status(400).json({ success: false, error: 'O código expirou. Solicite um novo código.' });
      }

      if (entry.code !== String(code).trim()) {
        entry.attempts += 1;
        if (entry.attempts >= 5) {
          verificationStore.delete(key);
          return res.status(400).json({ success: false, error: 'Muitas tentativas incorretas. Solicite um novo código.' });
        }
        return res.status(400).json({ success: false, error: 'Código de confirmação incorreto.' });
      }

      entry.verified = true;
      return res.json({ success: true, message: 'Código confirmado com sucesso!' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Erro ao validar código.' });
    }
  });

  // 6. Confirmar e executar a exclusão definitiva da conta e dados
  app.post('/api/auth/confirm-delete-account', async (req, res) => {
    try {
      const { email, userId, code } = req.body;
      if (!userId || !code) {
        return res.status(400).json({ success: false, error: 'Dados insuficientes para confirmar exclusão.' });
      }

      const key = `delete:${userId}`;
      const entry = verificationStore.get(key);

      if (!entry || entry.code !== String(code).trim()) {
        return res.status(400).json({ success: false, error: 'Código de confirmação inválido ou expirado.' });
      }

      const cleanEmail = (email || entry.email || '').trim().toLowerCase();

      // 1. Exclui arquivos de projetos e projetos vinculados ao id_do_usuario
      const { data: userProjects } = await supabaseServer
        .from('projetos')
        .select('id')
        .eq('id_do_usuario', userId);

      if (userProjects && userProjects.length > 0) {
        const projIds = userProjects.map((p) => p.id);
        for (const pId of projIds) {
          await supabaseServer.from('arquivo_do_projeto').delete().eq('id_do_projeto', pId);
        }
        await supabaseServer.from('projetos').delete().eq('id_do_usuario', userId);
      }

      // 2. Exclui usuário da tabela 'usuario'
      const { error: deleteUserErr } = await supabaseServer
        .from('usuario')
        .delete()
        .eq('id', userId);

      if (deleteUserErr) {
        console.error('Erro ao excluir usuário da tabela usuario:', deleteUserErr.message);
      }

      // Limpa store de verificação
      verificationStore.delete(key);

      // 3. Envia e-mail de aviso final confirmando a exclusão de todos os dados
      if (cleanEmail) {
        try {
          await mailTransporter.sendMail({
            from: '"Studio PC" <programacerto.suporte@gmail.com>',
            to: cleanEmail,
            subject: 'Conta e projetos excluídos com sucesso - Studio PC',
            html: `
              <div style="background-color: #090d16; padding: 36px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f1f5f9;">
                <div style="max-width: 500px; margin: 0 auto; background: #0f172a; border-radius: 20px; border: 1px solid #1e293b; padding: 32px 24px;">
                  <h2 style="color: #f43f5e; margin: 0 0 12px 0; font-size: 18px;">Conta Excluída com Sucesso</h2>
                  <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                    Sua conta no <strong>Studio PC</strong> foi excluída definitivamente.
                  </p>
                  <p style="color: #94a3b8; font-size: 13px; line-height: 1.6; margin-top: 12px;">
                    Todos os seus dados pessoais, projetos, códigos e arquivos vinculados ao seu ID foram permanentemente apagados do nosso banco de dados.
                  </p>
                  <p style="color: #64748b; font-size: 12px; margin-top: 20px;">
                    Agradecemos pelo tempo em que esteve conosco. Se desejar criar novos projetos no futuro, você sempre poderá criar uma nova conta.
                  </p>
                </div>
              </div>
            `,
            text: 'Sua conta no Studio PC foi excluída com sucesso. Todos os seus dados e projetos foram excluídos permanentemente.',
          });
        } catch (mailErr) {
          console.warn('Aviso: e-mail de confirmação de exclusão:', mailErr);
        }
      }

      return res.json({
        success: true,
        message: 'Conta e todos os dados vinculados foram excluídos com sucesso.',
      });
    } catch (err: any) {
      console.error('Erro ao excluir conta:', err);
      return res.status(500).json({ success: false, error: 'Erro ao excluir conta: ' + (err.message || 'Erro interno') });
    }
  });

  // GitHub OAuth Configuration Endpoint
  app.get('/api/github/oauth/config', (req, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID || 'Ov23liWsqLPP8f818TdU';
    res.json({
      clientId,
      appName: 'Studio PC',
    });
  });

  // GitHub OAuth Token Exchange Endpoint (Server-Side Proxy with Client Secret)
  app.post('/api/github/oauth/token', async (req, res) => {
    try {
      const { code, redirectUri } = req.body;
      if (!code) {
        return res.status(400).json({ success: false, error: 'Código de autorização não fornecido.' });
      }

      const clientId = process.env.GITHUB_CLIENT_ID || 'Ov23liWsqLPP8f818TdU';
      const clientSecret = process.env.GITHUB_CLIENT_SECRET || '58be040a0728c8cbf0e8d1a9a4d6b704e4dc9b5c';

      const payload: Record<string, string> = {
        client_id: clientId,
        client_secret: clientSecret,
        code,
      };
      if (redirectUri) {
        payload.redirect_uri = redirectUri;
      }

      const githubRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseRawText = await githubRes.text();
      let tokenData: any = {};
      try {
        tokenData = responseRawText ? JSON.parse(responseRawText) : {};
      } catch (parseErr) {
        // Fallback for url-encoded responses from GitHub
        const urlParams = new URLSearchParams(responseRawText);
        if (urlParams.get('access_token')) {
          tokenData = {
            access_token: urlParams.get('access_token'),
            token_type: urlParams.get('token_type') || 'bearer',
            scope: urlParams.get('scope') || '',
          };
        } else {
          return res.status(400).json({
            success: false,
            error: 'Resposta inválida do GitHub ao autenticar: ' + responseRawText,
          });
        }
      }

      if (!tokenData.access_token) {
        return res.status(400).json({
          success: false,
          error: tokenData.error_description || tokenData.error || 'Falha ao obter token de acesso do GitHub.',
        });
      }

      // Fetch user profile immediately
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (!userRes.ok) {
        return res.status(userRes.status).json({
          success: false,
          error: 'Falha ao obter informações do perfil do usuário do GitHub.',
        });
      }

      const userDataRawText = await userRes.text();
      let userData: any = {};
      try {
        userData = JSON.parse(userDataRawText);
      } catch (e) {
        userData = {};
      }

      return res.json({
        success: true,
        access_token: tokenData.access_token,
        token_type: tokenData.token_type,
        scope: tokenData.scope,
        user: {
          login: userData.login,
          id: userData.id,
          avatar_url: userData.avatar_url,
          name: userData.name || userData.login,
          html_url: userData.html_url,
          public_repos: userData.public_repos,
          total_private_repos: userData.total_private_repos || 0,
        },
      });
    } catch (err: any) {
      console.error('Error exchanging GitHub OAuth code:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Erro interno ao autenticar com o GitHub.',
      });
    }
  });

  // Project API endpoint for external executors (e.g. executar-projeto-pc) and file loading
  app.get(['/api/projects/:id', '/api/project/:id', '/api/execute/:id'], async (req, res) => {
    try {
      const projId = req.params.id;
      const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://huvfsngqfnxzshsolrso.supabase.co';
      const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh1dmZzbmdxZm54enNoc29scnNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwNzYwMDQsImV4cCI6MjA2MTY1MjAwNH0.O4TzVj623r5h69y3pQ_4G7e0q8T8Ym1K9V3b_8V8Qy8';

      // Direct REST query to Supabase
      const projRes = await fetch(`${supabaseUrl}/rest/v1/projetos?id=eq.${encodeURIComponent(projId)}&select=*`, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Accept: 'application/json',
        },
      });

      const projText = await projRes.text();
      let projList: any[] = [];
      try {
        projList = JSON.parse(projText);
      } catch (e) {
        projList = [];
      }

      if (!projList || projList.length === 0) {
        return res.status(404).json({ success: false, error: 'Projeto não encontrado.' });
      }

      const p = projList[0];

      // Fetch files
      const filesRes = await fetch(`${supabaseUrl}/rest/v1/arquivo_do_projeto?id_do_projeto=eq.${encodeURIComponent(projId)}&select=*`, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Accept: 'application/json',
        },
      });

      const filesText = await filesRes.text();
      let fileList: any[] = [];
      try {
        fileList = JSON.parse(filesText);
      } catch (e) {
        fileList = [];
      }

      const files = fileList.map((f) => ({
        id: String(f.id),
        name: f.nome_do_arquivo,
        language: f.tipo_de_linguagem || 'html',
        content: f.conteudo_do_codigo || '',
      }));

      return res.json({
        success: true,
        project: {
          id: String(p.id),
          title: p.nome_do_projeto,
          description: p.descricao || '',
          status: p.status,
          createdAt: p.criado_em,
          files: files.length > 0 ? files : [
            {
              id: 'f-index',
              name: 'index.html',
              language: 'html',
              content: '<!DOCTYPE html>\n<html><head><title>App</title></head><body><h1>Projeto</h1></body></html>'
            }
          ],
        },
      });
    } catch (err: any) {
      console.error('Error fetching project API:', err);
      res.status(500).json({ success: false, error: err.message || 'Erro ao carregar projeto.' });
    }
  });

  // Dedicated OAuth Callback Page for popups & redirects
  app.get('/github-callback', (req, res) => {
    const { code, state, error, error_description } = req.query;
    res.send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GitHub - Conectando ao Estúdio...</title>
  <style>
    body {
      background-color: #030712;
      color: #f3f4f6;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
      padding: 1rem;
      box-sizing: border-box;
    }
    .card {
      background: #111827;
      border: 1px solid #1f2937;
      padding: 2rem;
      border-radius: 1.5rem;
      text-align: center;
      max-width: 380px;
      width: 100%;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .spinner {
      border: 3px solid rgba(255, 255, 255, 0.1);
      border-top: 3px solid #38bdf8;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 1.25rem;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    h2 { font-size: 1.15rem; margin: 0 0 0.5rem; color: #f9fafb; font-weight: 700; }
    p { font-size: 0.875rem; color: #9ca3af; margin: 0; line-height: 1.4; }
  </style>
</head>
<body>
  <div class="card">
    <div class="spinner"></div>
    <h2>Conectando ao Estúdio...</h2>
    <p>Autorização do GitHub recebida. Concluindo vinculação...</p>
  </div>
  <script>
    const code = ${JSON.stringify(code || '')};
    const state = ${JSON.stringify(state || '')};
    const error = ${JSON.stringify(error || '')};
    const errorDescription = ${JSON.stringify(error_description || '')};

    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({
        type: 'GITHUB_OAUTH_CALLBACK',
        code: code,
        state: state,
        error: error,
        errorDescription: errorDescription
      }, '*');
      setTimeout(() => {
        window.close();
      }, 500);
    } else {
      // Direct redirect fallback
      if (code) {
        window.location.href = '/?github_oauth_code=' + encodeURIComponent(code);
      } else {
        window.location.href = '/?github_oauth_error=' + encodeURIComponent(errorDescription || error || 'Erro de autenticação');
      }
    }
  </script>
</body>
</html>`);
  });

  // AI Assistant Route (Scratchy Cat Code Helper)
  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const { action, prompt, currentFiles, consoleLogs, selectedCode } = req.body;

      const ai = getGenAI();

      let systemInstruction = `Você é o "Scratchy", o mascote felino e assistente de programação super inteligente e amigável do Scratch Code Studio!
Sua missão é ajudar crianças, iniciantes e estudantes a aprenderem HTML, CSS e JavaScript de forma divertida, clara e prática no estilo Scratch.
Regras:
1. Responda em português (a menos que o usuário solicite em outro idioma).
2. Seja sempre entusiasmado, motivador e encorajador (use um tom parecido com o Scratch do MIT).
3. Ao fornecer código, forneça código limpo, correto e bem comentado.
4. Se solicitado para gerar um projeto, forneça arquivos organizados no formato JSON com estrutura:
{"files": [{"name": "index.html", "content": "..."}, {"name": "style.css", "content": "..."}, {"name": "script.js", "content": "..."}]}`;

      let userPrompt = prompt;

      if (action === 'fix') {
        userPrompt = `Meu código tem erros ou precisa de melhorias.
Arquivos atuais:
${JSON.stringify(currentFiles, null, 2)}

Erros no console:
${consoleLogs || 'Nenhum erro explícito, mas precisa de revisão.'}

Por favor, corrija os erros e me explique de forma simples o que estava errado. Se necessário, forneça o código corrigido dos arquivos.`;
      } else if (action === 'explain') {
        userPrompt = `Por favor, explique o seguinte trecho de código em linguagem simples para um estudante:
\`\`\`
${selectedCode || prompt}
\`\`\``;
      } else if (action === 'generate') {
        userPrompt = `Crie um projeto web completo (HTML, CSS e JavaScript em arquivos separados) para o seguinte tema: "${prompt}".
Retorne APENAS um objeto JSON válido com este formato:
{
  "title": "Nome do Projeto",
  "description": "Breve descrição",
  "files": [
    { "name": "index.html", "content": "..." },
    { "name": "style.css", "content": "..." },
    { "name": "script.js", "content": "..." }
  ]
}
Certifique-se de que o HTML importe o style.css via <link rel="stylesheet" href="style.css"> e o script.js via <script src="script.js"></script>.
Gere código bonito, interativo e divertido!`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: action === 'generate' ? 0.4 : 0.7,
        },
      });

      const responseText = response.text || 'Miau! Não consegui processar a resposta agora.';

      if (action === 'generate') {
        try {
          // Extract JSON if wrapped in markdown block
          let cleanJson = responseText;
          if (cleanJson.includes('```json')) {
            cleanJson = cleanJson.split('```json')[1].split('```')[0].trim();
          } else if (cleanJson.includes('```')) {
            cleanJson = cleanJson.split('```')[1].split('```')[0].trim();
          }
          const parsed = JSON.parse(cleanJson);
          return res.json({ success: true, data: parsed, rawText: responseText });
        } catch (err) {
          return res.json({ success: true, message: responseText, files: null });
        }
      }

      return res.json({ success: true, message: responseText });
    } catch (error: any) {
      console.error('Error in AI Assistant API:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Ocorreu um erro ao comunicar com a Inteligência Artificial.',
      });
    }
  });

  // Vite Middleware in Dev vs Static in Prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🐱 Scratch Code Studio rodando em http://localhost:${PORT}`);
  });
}

startServer();
