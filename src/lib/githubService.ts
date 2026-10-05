import { CodeFile } from '../types';

export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string;
  html_url: string;
  public_repos: number;
  total_private_repos?: number;
}

export interface GitHubAuthData {
  token: string;
  user: GitHubUser;
  connectedAt: string;
}

export interface GitHubRepoDetails {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  private: boolean;
  default_branch: string;
  description: string;
}

export const GITHUB_CLIENT_ID = 'Ov23liWsqLPP8f818TdU';
export const GITHUB_CLIENT_SECRET = '58be040a0728c8cbf0e8d1a9a4d6b704e4dc9b5c';
export const GITHUB_OAUTH_SCOPES = 'repo,user';

export const GITHUB_DIRECT_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=repo,user&description=Studio+PC';

const GITHUB_AUTH_STORAGE_KEY = 'webcode_github_auth_data';

// Helper to encode UTF-8 string to base64 safely across all Unicode characters
export function unicodeToBase64(str: string): string {
  try {
    const bytes = new TextEncoder().encode(str);
    const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
    return btoa(binString);
  } catch (e) {
    return btoa(unescape(encodeURIComponent(str)));
  }
}

// Retrieve stored GitHub credentials
export function getStoredGitHubAuth(): GitHubAuthData | null {
  try {
    const data = localStorage.getItem(GITHUB_AUTH_STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Erro ao ler dados do GitHub do localStorage:', e);
  }
  return null;
}

// Save GitHub credentials
export function saveGitHubAuth(token: string, user: GitHubUser): GitHubAuthData {
  const authData: GitHubAuthData = {
    token: token.trim(),
    user,
    connectedAt: new Date().toISOString(),
  };
  localStorage.setItem(GITHUB_AUTH_STORAGE_KEY, JSON.stringify(authData));
  return authData;
}

// Remove GitHub credentials
export function clearGitHubAuth(): void {
  localStorage.removeItem(GITHUB_AUTH_STORAGE_KEY);
}

// Validate Personal Access Token by fetching authenticated user details
export async function validateGitHubToken(token: string): Promise<GitHubUser> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error('Por favor, informe um Token de Acesso Pessoal do GitHub.');
  }

  const response = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${cleanToken}`,
      Accept: 'application/vnd.github.v3+json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Token inválido ou expirado. Verifique se copiou o token corretamente.');
    }
    if (response.status === 403) {
      throw new Error('Acesso negado ou limite de requisições do GitHub atingido.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Erro ao autenticar com GitHub (Status ${response.status})`);
  }

  const user = (await response.json()) as GitHubUser;
  return user;
}

// Connect with Personal Access Token (validates and persists in localStorage)
export async function connectWithGitHubToken(token: string): Promise<GitHubAuthData> {
  const cleanToken = token.trim();
  const user = await validateGitHubToken(cleanToken);
  return saveGitHubAuth(cleanToken, user);
}

// List user's repositories
export async function listUserRepositories(token: string): Promise<GitHubRepoDetails[]> {
  const response = await fetch('https://api.github.com/user/repos?sort=updated&per_page=50&affiliation=owner', {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github.v3+json',
    },
  });

  if (!response.ok) {
    return [];
  }

  return response.json();
}

// Create a new GitHub repository
export async function createGitHubRepository(
  token: string,
  name: string,
  description: string,
  isPrivate: boolean
): Promise<GitHubRepoDetails> {
  const cleanToken = token.trim();
  const sanitizedName = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_.]/g, '-');

  if (!sanitizedName) {
    throw new Error('Nome de repositório inválido.');
  }

  const response = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cleanToken}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: sanitizedName,
      description: description || 'Projeto criado no Studio PC',
      private: isPrivate,
      auto_init: true, // initialize with README so branch exists immediately
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 422) {
      throw new Error(
        `O repositório "${sanitizedName}" já existe na sua conta ou o nome é inválido.`
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        'Sem permissão para criar repositórios. Certifique-se de que seu Token possui a permissão "repo" ativada.'
      );
    }
    throw new Error(errorData.message || `Erro ao criar repositório no GitHub (Status ${response.status})`);
  }

  return response.json();
}

// Get file SHA from repository if it already exists (needed for updating files via contents API)
async function getFileSha(
  token: string,
  owner: string,
  repo: string,
  path: string,
  branch?: string
): Promise<string | undefined> {
  try {
    const branchParam = branch ? `?ref=${encodeURIComponent(branch)}` : '';
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(cleanPath)}${branchParam}`,
      {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          Accept: 'application/vnd.github.v3+json',
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      return data.sha;
    }
  } catch {
    // File doesn't exist yet
  }
  return undefined;
}

// Upload or update a single file in repository
async function uploadFileToRepo(
  token: string,
  owner: string,
  repo: string,
  filePath: string,
  content: string,
  commitMessage: string,
  branch?: string
): Promise<void> {
  const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
  const sha = await getFileSha(token, owner, repo, cleanPath, branch);

  const body: any = {
    message: commitMessage,
    content: unicodeToBase64(content),
  };

  if (sha) {
    body.sha = sha;
  }
  if (branch) {
    body.branch = branch;
  }

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(cleanPath)}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Erro ao enviar arquivo "${cleanPath}" para o GitHub (Status ${response.status})`
    );
  }
}

export interface SyncProgressCallback {
  (current: number, total: number, currentFileName: string): void;
}

// Push all project files to the GitHub repository and ensure README.md is present
export async function pushProjectFilesToGitHub(
  token: string,
  owner: string,
  repo: string,
  files: CodeFile[],
  projectTitle: string,
  projectDescription?: string,
  commitMessage: string = 'Atualização do projeto via Studio PC',
  branch: string = 'main',
  onProgress?: SyncProgressCallback
): Promise<{ url: string; syncedAt: string }> {
  const filesToUpload: { name: string; content: string }[] = files.map((f) => ({
    name: f.name,
    content: f.content,
  }));

  // Check if README.md exists; if not, generate a nice project description README
  const hasReadme = filesToUpload.some(
    (f) => f.name.toLowerCase() === 'readme.md' || f.name.toLowerCase().endsWith('/readme.md')
  );

  if (!hasReadme) {
    const generatedReadme = `# ${projectTitle}

${projectDescription || 'Projeto desenvolvido no **Studio PC**.'}

## 🚀 Como Executar

Este projeto contém os seguintes arquivos:
${files.map((f) => `- \`${f.name}\` (${f.language})`).join('\n')}

---
*Exportado e sincronizado automaticamente através do [Studio PC](https://executar-projeto-pc.netlify.app).*
`;
    filesToUpload.push({
      name: 'README.md',
      content: generatedReadme,
    });
  }

  const total = filesToUpload.length;

  for (let i = 0; i < total; i++) {
    const file = filesToUpload[i];
    if (onProgress) {
      onProgress(i + 1, total, file.name);
    }
    await uploadFileToRepo(token, owner, repo, file.name, file.content, commitMessage, branch);
  }

  const repoUrl = `https://github.com/${owner}/${repo}`;
  const syncedAt = new Date().toLocaleString('pt-BR');

  return {
    url: repoUrl,
    syncedAt,
  };
}
