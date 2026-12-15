// Mensagem única para qualquer falha de login: não revela se o e-mail é de aluno.
export const LOGIN_FAILED_MESSAGE = "E-mail ou senha incorretos. Use o e-mail da sua matrícula.";

export const LOGIN_REASONS: Record<string, string> = {
  "sem-acesso": "Seu acesso ao curso não está ativo. Fale com a equipe do Cursos DUO.",
  "link-expirado": "O link de acesso expirou ou já foi usado. Entre com e-mail e senha.",
};

// Recuperação de senha. A mesma resposta para qualquer e-mail: não revela se ele é de aluno.
export const RECOVERY_SENT_MESSAGE = "Se este e-mail estiver cadastrado no curso, enviamos um link para criar uma nova senha. Confira também a caixa de spam.";
export const RECOVERY_FAILED_MESSAGE = "Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos.";
export const RECOVERY_RATE_LIMIT_MESSAGE = "Já enviamos um link há pouco. Aguarde um minuto antes de pedir outro.";
export const RECOVERY_REASONS: Record<string, string> = {
  "link-expirado": "O link para criar a nova senha expirou ou já foi usado. Peça um novo abaixo.",
};
