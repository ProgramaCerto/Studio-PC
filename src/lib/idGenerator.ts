/**
 * Gera um ID de projeto composto exatamente por 10 dígitos numéricos.
 * Exemplo: "8492019485"
 */
export function generate10DigitId(): string {
  const num = Math.floor(1000000000 + Math.random() * 9000000000);
  return num.toString();
}

/**
 * Garante que o ID do projeto seja composto por exatamente 10 dígitos numéricos.
 * Se o ID já contiver 10 dígitos numéricos, retorna o mesmo.
 * Caso contrário, gera ou converte deterministicamente em 10 dígitos numéricos.
 */
export function ensure10DigitId(id?: string): string {
  if (!id) return generate10DigitId();
  const trimmed = String(id).trim();
  if (/^\d{10}$/.test(trimmed)) {
    return trimmed;
  }
  
  if (/^\d+$/.test(trimmed)) {
    if (trimmed.length > 10) {
      return trimmed.slice(0, 10);
    }
    return trimmed.padStart(10, '0');
  }

  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash << 5) - hash + trimmed.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  const formatted = (1000000000 + (positiveHash % 9000000000)).toString();
  return formatted;
}
