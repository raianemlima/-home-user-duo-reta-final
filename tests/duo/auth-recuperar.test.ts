import { describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
const exchangeCodeForSession = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp, exchangeCodeForSession } }) }));
import { GET } from "@/app/auth/recuperar/route";

const go = async (query: string) => new URL((await GET(new Request(`http://app.duo/auth/recuperar?${query}`))).headers.get("location") as string);

describe("/auth/recuperar (link do e-mail 'Esqueci minha senha')", () => {
  it("link com token_hash abre a sessão e leva à tela de nova senha", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    const target = await go("token_hash=t&type=recovery");
    expect(target.pathname).toBe("/redefinir-senha");
    expect(verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: "t" });
  });
  it("link com ?code= (modelo padrão do Supabase) também leva à nova senha", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    expect((await go("code=abc")).pathname).toBe("/redefinir-senha");
  });
  it("o destino é sempre a nova senha, mesmo com ?next= de fora", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    for (const next of ["%2F", "%2F%2Fevil.com", "https%3A%2F%2Fevil.com", "%2Fcaderno"]) {
      const target = await go(`token_hash=t&type=recovery&next=${next}`);
      expect(target.host).toBe("app.duo");
      expect(target.pathname).toBe("/redefinir-senha");
    }
  });
  it("link vencido, usado ou sem token volta para pedir outro", async () => {
    verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const vencido = await go("token_hash=t&type=recovery");
    expect(vencido.pathname + vencido.search).toBe("/esqueci-senha?motivo=link-expirado");
    const vazio = await go("type=recovery");
    expect(vazio.pathname + vazio.search).toBe("/esqueci-senha?motivo=link-expirado");
  });
});
