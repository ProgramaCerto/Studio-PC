export type FileLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'json'
  | 'markdown'
  | 'xml'
  | 'php'
  | 'sql'
  | 'cpp'
  | 'java'
  | 'csharp'
  | 'ruby'
  | 'rust'
  | 'go'
  | 'yaml'
  | 'shell'
  | 'plain'
  | (string & {});

// Estrutura das Tabelas do Banco de Dados
export interface TabelaUsuario {
  id: string;
  nome: string;
  nome_do_usuario: string;
  email: string;
}

export interface TabelaProjeto {
  id: string;
  id_do_usuario: string;
  nome_do_projeto: string;
  descricao: string;
  data_da_criacao: string;
}

export interface TabelaArquivoDoProjeto {
  id: string;
  id_do_projeto: string;
  nome_do_arquivo: string;
  tipo_de_linguagem: FileLanguage;
  conteudo_do_codigo: string;
}

export interface TabelaPastaDoProjeto {
  id: string;
  id_projeto: string;
  nome_pasta: string;
  criado_em: string;
}

export interface ProjectFolder {
  id: string;
  projectId?: string;
  name: string;
  createdAt?: string;
}

export interface CodeFile {
  id: string;
  name: string;
  content: string;
  language: FileLanguage;
  isReadOnly?: boolean;
}

export interface ProjectGitHubSync {
  owner: string;
  repo: string;
  fullName: string;
  url: string;
  branch: string;
  isPrivate?: boolean;
  lastSyncedAt?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  author: string;
  ownerId?: string;
  ownerName?: string;
  ownerUsername?: string;
  ownerEmail?: string;
  createdAt: string;
  updatedAt: string;
  files: CodeFile[];
  folders?: ProjectFolder[];
  tags: string[];
  isPublic?: boolean;
  likes?: number;
  views?: number;
  instructions?: string;
  notes?: string;
  thumbnailSvg?: string;
  githubRepo?: ProjectGitHubSync;
}

export interface ConsoleLog {
  id: string;
  type: 'log' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

export interface AssetItem {
  id: string;
  name: string;
  category: 'sprites' | 'backgrounds' | 'sounds' | 'widgets';
  previewSvg?: string;
  description: string;
  codeSnippet: {
    targetFile: string;
    code: string;
  };
}

