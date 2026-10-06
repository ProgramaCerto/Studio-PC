import { supabase } from './supabase';
import { Project, CodeFile, FileLanguage, ProjectFolder } from '../types';
import { ensure10DigitId } from './idGenerator';

/**
 * Busca pastas vinculadas a um projeto no Supabase (suporta tabela 'pastas' ou 'pasta_do_projeto' com id_projeto / id_do_projeto e nome_pasta)
 */
async function fetchProjectFoldersFromSupabase(projectId: string): Promise<ProjectFolder[]> {
  try {
    const { data, error } = await supabase
      .from('pastas')
      .select('*')
      .eq('id_projeto', projectId);

    if (!error && data && data.length > 0) {
      return data.map((row: any) => ({
        id: String(row.id),
        projectId: String(row.id_projeto || row.id_do_projeto || projectId),
        name: String(row.nome_pasta || row.nome_da_pasta || 'pasta'),
        createdAt: row.criado_em || new Date().toISOString(),
      }));
    }

    const { data: altData, error: altError } = await supabase
      .from('pastas')
      .select('*')
      .eq('id_do_projeto', projectId);

    if (!altError && altData && altData.length > 0) {
      return altData.map((row: any) => ({
        id: String(row.id),
        projectId: String(row.id_do_projeto || row.id_projeto || projectId),
        name: String(row.nome_pasta || row.nome_da_pasta || 'pasta'),
        createdAt: row.criado_em || new Date().toISOString(),
      }));
    }
  } catch {
    // Tabela de pastas ainda não criada no Supabase; ignora silenciosamente
  }
  return [];
}

/**
 * Extrai pastas implícitas dos caminhos dos arquivos (ex: "componentes/header.js" -> pasta "componentes")
 */
function mergeFoldersWithFilePaths(explicitFolders: ProjectFolder[], files: CodeFile[], projectId: string): ProjectFolder[] {
  const folderMap = new Map<string, ProjectFolder>();
  for (const folder of explicitFolders) {
    const cleanName = folder.name.replace(/^\/+|\/+$/g, '').trim();
    if (cleanName) {
      folderMap.set(cleanName.toLowerCase(), { ...folder, name: cleanName });
    }
  }
  for (const file of files) {
    if (file.name.includes('/')) {
      const folderName = file.name.split('/')[0].trim();
      if (folderName && !folderMap.has(folderName.toLowerCase())) {
        folderMap.set(folderName.toLowerCase(), {
          id: 'folder-' + folderName.toLowerCase(),
          projectId,
          name: folderName,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }
  return Array.from(folderMap.values());
}

/**
 * Busca os projetos do usuário logado no Supabase
 */
export async function fetchUserProjectsFromSupabase(userId: string): Promise<Project[]> {
  if (!userId || userId === 'guest') return [];

  try {
    const { data: projRows, error: projErr } = await supabase
      .from('projetos')
      .select('*')
      .eq('id_do_usuario', userId)
      .order('criado_em', { ascending: false });

    if (projErr || !projRows) {
      console.warn('Busca de projetos no Supabase:', projErr?.message);
      return [];
    }

    const projectsWithFiles: Project[] = await Promise.all(
      projRows.map(async (p) => {
        const projId = ensure10DigitId(String(p.id));

        const { data: fileRows } = await supabase
          .from('arquivo_do_projeto')
          .select('*')
          .eq('id_do_projeto', p.id);

        const files: CodeFile[] = (fileRows || []).map((f) => ({
          id: String(f.id),
          name: f.nome_do_arquivo,
          language: (f.tipo_de_linguagem as FileLanguage) || 'html',
          content: f.conteudo_do_codigo || '',
        }));

        const dbFolders = await fetchProjectFoldersFromSupabase(String(p.id));
        const folders = mergeFoldersWithFilePaths(dbFolders, files, projId);

        const statusStr = p.status ? String(p.status).toLowerCase() : 'privado';
        const isProjectPublic = statusStr === 'público' || statusStr === 'publico' || statusStr === 'public';

        return {
          id: projId,
          title: p.nome_do_projeto,
          description: p.descricao || '',
          author: 'Você',
          createdAt: p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
          updatedAt: p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
          isPublic: isProjectPublic,
          tags: ['Web'],
          likes: 0,
          views: 0,
          folders,
          files: files.length > 0 ? files : [
            {
              id: 'f-index',
              name: 'index.html',
              language: 'html',
              content: '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <title>index.html</title>\n</head>\n<body>\n  <h1>Meu Projeto</h1>\n</body>\n</html>',
            },
          ],
        };
      })
    );

    return projectsWithFiles;
  } catch (err) {
    console.error('Erro ao buscar projetos do Supabase:', err);
    return [];
  }
}

/**
 * Salva ou atualiza um projeto, suas pastas e seus arquivos no Supabase
 * 'id' em projetos é TEXT contendo o ID numérico de 10 dígitos.
 */
export async function saveProjectToSupabase(userId: string, project: Project): Promise<string | undefined> {
  if (!userId || userId === 'guest') return undefined;

  try {
    const proj10DigitId = ensure10DigitId(project.id);
    const statusValue = project.isPublic ? 'público' : 'privado';

    const payload = {
      id: proj10DigitId,
      id_do_usuario: userId,
      nome_do_projeto: project.title,
      descricao: project.description || '',
      status: statusValue,
    };

    // Upsert na tabela 'projetos' (chave primária 'id' é TEXT)
    const { error: upsertErr } = await supabase
      .from('projetos')
      .upsert(payload, { onConflict: 'id' });

    if (upsertErr) {
      console.error('Erro ao salvar projeto no Supabase:', upsertErr.message);
      return undefined;
    }

    // Sincroniza pastas na tabela 'pastas' (id, id_projeto, nome_pasta, criado_em) caso a tabela exista
    try {
      await supabase.from('pastas').delete().eq('id_projeto', proj10DigitId);
      if (project.folders && project.folders.length > 0) {
        const folderPayloads = project.folders.map((folder) => ({
          id_projeto: proj10DigitId,
          nome_pasta: folder.name,
          criado_em: folder.createdAt || new Date().toISOString(),
        }));
        await supabase.from('pastas').insert(folderPayloads);
      }
    } catch {
      // Ignora silenciosamente se a tabela 'pastas' ainda não existir no banco
    }

    // Remove arquivos antigos vinculados ao id_do_projeto
    await supabase
      .from('arquivo_do_projeto')
      .delete()
      .eq('id_do_projeto', proj10DigitId);

    // Insere os arquivos novos
    if (project.files && project.files.length > 0) {
      const filePayloads = project.files.map((f) => ({
        id_do_projeto: proj10DigitId,
        nome_do_arquivo: f.name,
        tipo_de_linguagem: f.language || 'html',
        conteudo_do_codigo: f.content || '',
      }));

      const { error: fileInsertErr } = await supabase
        .from('arquivo_do_projeto')
        .insert(filePayloads);

      if (fileInsertErr) {
        console.error('Erro ao salvar arquivos no Supabase:', fileInsertErr.message);
      }
    }

    return proj10DigitId;
  } catch (err) {
    console.error('Erro ao salvar no Supabase:', err);
    return undefined;
  }
}

/**
 * Exclui um projeto do Supabase (com ON DELETE CASCADE para os arquivos)
 */
export async function deleteProjectFromSupabase(userId: string, projectId: string): Promise<void> {
  if (!userId || userId === 'guest') return;

  try {
    const targetId = ensure10DigitId(projectId);
    const { error } = await supabase
      .from('projetos')
      .delete()
      .eq('id', targetId);

    if (error) {
      console.error('Erro ao deletar projeto do Supabase:', error.message);
    }
  } catch (err) {
    console.error('Erro ao deletar projeto:', err);
  }
}

/**
 * Busca todos os projetos públicos do Supabase
 */
export async function fetchAllPublicProjectsFromSupabase(): Promise<Project[]> {
  try {
    const { data: projRows, error: projErr } = await supabase
      .from('projetos')
      .select('*')
      .or('status.eq.público,status.eq.publico,status.eq.public')
      .order('criado_em', { ascending: false });

    if (projErr || !projRows) {
      console.warn('Busca de projetos públicos no Supabase:', projErr?.message);
      return [];
    }

    const projectsWithFiles: Project[] = await Promise.all(
      projRows.map(async (p) => {
        const projId = ensure10DigitId(String(p.id));

        const { data: fileRows } = await supabase
          .from('arquivo_do_projeto')
          .select('*')
          .eq('id_do_projeto', p.id);

        const files: CodeFile[] = (fileRows || []).map((f) => ({
          id: String(f.id),
          name: f.nome_do_arquivo,
          language: (f.tipo_de_linguagem as FileLanguage) || 'html',
          content: f.conteudo_do_codigo || '',
        }));

        const dbFolders = await fetchProjectFoldersFromSupabase(String(p.id));
        const folders = mergeFoldersWithFilePaths(dbFolders, files, projId);

        return {
          id: projId,
          title: p.nome_do_projeto,
          description: p.descricao || '',
          author: 'Comunidade',
          createdAt: p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
          updatedAt: p.criado_em ? new Date(p.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
          isPublic: true,
          tags: ['Web'],
          likes: 0,
          views: 0,
          folders,
          files: files.length > 0 ? files : [],
        };
      })
    );

    return projectsWithFiles;
  } catch (err) {
    console.error('Erro ao buscar projetos públicos:', err);
    return [];
  }
}

/**
 * Busca um projeto específico pelo ID de 10 dígitos no Supabase (incluindo dados do dono na tabela 'usuario')
 */
export async function fetchProjectByIdFromSupabase(projectId: string): Promise<Project | null> {
  if (!projectId) return null;
  try {
    const targetId = ensure10DigitId(projectId);
    const { data: proj, error } = await supabase
      .from('projetos')
      .select('*')
      .eq('id', targetId)
      .maybeSingle();

    if (error || !proj) {
      return null;
    }

    let ownerName = 'Usuário';
    let ownerUsername = 'usuario';
    let ownerEmail = '';

    if (proj.id_do_usuario) {
      try {
        const { data: userRow } = await supabase
          .from('usuario')
          .select('id, nome_completo, nome_do_usuario, email')
          .eq('id', proj.id_do_usuario)
          .maybeSingle();

        if (userRow) {
          ownerName = userRow.nome_completo || userRow.nome_do_usuario || 'Usuário';
          ownerUsername = userRow.nome_do_usuario || 'usuario';
          ownerEmail = userRow.email || '';
        }
      } catch {
        // Ignora caso não consiga consultar a tabela usuario
      }
    }

    const { data: fileRows } = await supabase
      .from('arquivo_do_projeto')
      .select('*')
      .eq('id_do_projeto', proj.id);

    const files: CodeFile[] = (fileRows || []).map((f) => ({
      id: String(f.id),
      name: f.nome_do_arquivo,
      language: (f.tipo_de_linguagem as FileLanguage) || 'html',
      content: f.conteudo_do_codigo || '',
    }));

    const dbFolders = await fetchProjectFoldersFromSupabase(String(proj.id));
    const folders = mergeFoldersWithFilePaths(dbFolders, files, targetId);

    const statusStr = proj.status ? String(proj.status).toLowerCase() : 'privado';
    const isProjectPublic = statusStr === 'público' || statusStr === 'publico' || statusStr === 'public';

    return {
      id: targetId,
      title: proj.nome_do_projeto,
      description: proj.descricao || '',
      author: ownerName,
      ownerId: proj.id_do_usuario ? String(proj.id_do_usuario) : undefined,
      ownerName,
      ownerUsername,
      ownerEmail,
      createdAt: proj.criado_em ? new Date(proj.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
      updatedAt: proj.criado_em ? new Date(proj.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
      isPublic: isProjectPublic,
      tags: ['Web'],
      likes: 0,
      views: 0,
      folders,
      files: files.length > 0 ? files : [],
    };
  } catch (err) {
    console.error('Erro ao buscar projeto por ID:', err);
    return null;
  }
}



