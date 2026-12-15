import { NextResponse } from "next/server";
import { GET as confirm } from "@/app/auth/confirm/route";

// Link do e-mail "Esqueci minha senha": abre a sessão pelo mesmo caminho de /auth/confirm, mas o destino é sempre a tela
// de nova senha (nunca o início, nem um ?next= de fora). Link vencido volta para pedir outro, não para o login.
export async function GET(request: Request) {
  const url = new URL(request.url);
  url.searchParams.set("next", "/redefinir-senha");
  const response = await confirm(new Request(url));
  const target = new URL(response.headers.get("location") ?? "/login", url.origin);
  if (target.pathname === "/login") return NextResponse.redirect(new URL("/esqueci-senha?motivo=link-expirado", url.origin));
  return response;
}
