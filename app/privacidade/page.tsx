import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

// Política de privacidade do app, escrita para atender ao art. 9º da LGPD (Lei 13.709/2018) e, como boa prática,
// aos arts. 13 e 15 a 21 do RGPD europeu. Cada item descreve o que o código realmente faz: ao mudar o que o app guarda
// (tabela nova, serviço novo, outro prazo), mude esta página e a data de atualização.
const CONTACT = "contato@cursosduo.com.br";
const UPDATED = "3 de dezembro de 2026";
const mail = <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

export default function PrivacyPage() {
  return <main className="content prose">
    <BrandLogo />
    <h1>Privacidade</h1>
    <p className="muted">Atualizada em {UPDATED}.</p>
    <p>Este app é oferecido pelo <strong>Cursos DUO</strong> aos alunos do curso Reta Final DPE-SP. O Cursos DUO é o controlador dos dados: é quem decide como eles são usados. Esta página segue a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).</p>

    <h2>Quem cuida dos seus dados</h2>
    <p>Controlador: Cursos DUO. Canal de atendimento ao titular, para qualquer pedido ou dúvida sobre os seus dados: {mail}.</p>

    <h2>O que guardamos</h2>
    <ul>
      <li><strong>Cadastro:</strong> seu e-mail e nome, para liberar e identificar o seu acesso. A senha fica guardada de forma criptografada; ninguém da equipe a vê.</li>
      <li><strong>Seu estudo:</strong> grifos, anotações e o caderno de revisão; a última seção lida em cada disciplina; suas respostas no banco de questões; seus flashcards; as atividades do cronograma que você marcou como concluídas; o cronograma que você escolheu ou o arquivo de cronograma que enviou.</li>
      <li><strong>Avisos no celular (só se você ativar):</strong> o endereço técnico do aparelho fornecido pelo navegador, para enviar a notificação de material novo.</li>
      <li><strong>Segurança:</strong> um contador de uso por aluno, para evitar abuso do sistema, e registros técnicos das requisições (rota, horário, resultado), sem o conteúdo do seu estudo.</li>
      <li><strong>PDFs baixados:</strong> cada PDF que você baixa leva o seu e-mail e a data na marca d’água e no rodapé. Essa informação vai no arquivo; não fica guardada em outro lugar.</li>
    </ul>
    <p>Não usamos ferramentas de análise de navegação, publicidade nem rastreamento de terceiros. O app não toma decisões automatizadas sobre você.</p>

    <h2>Para que usamos e com qual base legal</h2>
    <ul>
      <li><strong>Prestar o curso contratado</strong> (cadastro e dados de estudo): execução do contrato com você (art. 7º, V, da LGPD).</li>
      <li><strong>Proteger os direitos autorais do material</strong> (identificação nos PDFs) e <strong>manter o app seguro</strong> (contador de uso e registros técnicos): legítimo interesse do Cursos DUO (art. 7º, IX), limitado ao necessário.</li>
      <li><strong>Avisos no celular:</strong> seu consentimento (art. 7º, I). Você pode desativar a qualquer momento no próprio app ou nas configurações do navegador.</li>
    </ul>
    <p>Os dados servem só para o seu estudo dentro do curso. Ninguém além de você vê seus grifos, anotações e respostas. A equipe vê apenas quem tem acesso ao app (nome, e-mail e se o acesso está ativo).</p>

    <h2>Com quem compartilhamos</h2>
    <p>Não vendemos nem cedemos seus dados. Eles são tratados por prestadores que operam o app em nome do Cursos DUO, só para esse fim:</p>
    <ul>
      <li><strong>Supabase:</strong> banco de dados, login e armazenamento de arquivos, em servidores em São Paulo.</li>
      <li><strong>Vercel:</strong> hospedagem do app, com servidores nos Estados Unidos.</li>
      <li><strong>Serviço de notificações do seu navegador</strong> (Google, Apple ou Mozilla), só se você ativar os avisos.</li>
    </ul>
    <p>Esses prestadores são empresas estrangeiras, e parte do tratamento acontece fora do Brasil. É uma transferência internacional de dados, feita apenas para operar o app (art. 33 da LGPD).</p>

    <h2>Por quanto tempo</h2>
    <p>Guardamos seus dados enquanto durar o curso. Quando ele termina, ou antes, se você pedir, os dados são excluídos, exceto o que a lei nos obrigar a manter (art. 16 da LGPD).</p>

    <h2>Cookies e memória do navegador</h2>
    <p>Usamos apenas o cookie de login, necessário para manter você conectado. O navegador também guarda preferências suas, como tema escuro, tamanho da letra e avisos já fechados; elas ficam só no seu aparelho.</p>

    <h2>Segurança</h2>
    <p>A conexão é sempre criptografada (HTTPS), a senha é guardada criptografada e cada aluno só consegue acessar os próprios dados de estudo.</p>

    <h2>Seus direitos</h2>
    <p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
    <ul>
      <li>confirmação de que tratamos seus dados e acesso a eles;</li>
      <li>correção de dados incompletos, inexatos ou desatualizados;</li>
      <li>anonimização, bloqueio ou exclusão de dados desnecessários ou tratados em desacordo com a lei;</li>
      <li>portabilidade dos seus dados (cópia em formato estruturado);</li>
      <li>exclusão dos dados tratados com o seu consentimento e revogação desse consentimento;</li>
      <li>informação sobre com quem compartilhamos seus dados e sobre as consequências de não consentir.</li>
    </ul>
    <p>Você também pode se opor a um tratamento feito com base no legítimo interesse e reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">gov.br/anpd ↗</a>.</p>
    <p>Se você estiver na União Europeia, tem os mesmos direitos pelo Regulamento Geral sobre a Proteção de Dados (RGPD, arts. 15 a 21), incluindo reclamar à autoridade de proteção de dados do seu país.</p>

    <h2>Como pedir</h2>
    <p>Escreva para {mail} a partir do e-mail cadastrado no app, para confirmarmos que o pedido é seu. Respondemos em até 15 dias (art. 19 da LGPD). A exclusão dos dados encerra o acesso ao app.</p>

    <h2>Mudanças nesta página</h2>
    <p>Se mudarmos a forma de tratar seus dados, atualizamos esta página e a data no topo.</p>

    <p><Link href="/login">Voltar</Link></p>
  </main>;
}
