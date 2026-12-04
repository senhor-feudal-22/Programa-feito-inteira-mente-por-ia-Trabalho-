# StockMaster Pro

Sistema Web Inteligente de Controle e Gerenciamento de Estoque.

## Visão Geral

O **StockMaster Pro** centraliza o controle de produtos, movimentações de entrada e saída, alertas inteligentes de estoque mínimo e relatórios gerenciais em uma plataforma moderna, responsiva e segura.

## Tecnologias Utilizadas

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Zod, React Router DOM
- **Backend & Banco de Dados:** Supabase (PostgreSQL, Supabase Auth, Row Level Security)
- **Testes:** Vitest, Testing Library

## Pré-requisitos

- Node.js 18+ e npm
- Conta no [Supabase](https://supabase.com)
- Conta na [Vercel](https://vercel.com) (para publicação do frontend)

## Instalação e Execução Local

1. Clone o repositório e acesse a pasta do projeto:
   ```bash
   git clone <url-do-repositorio>
   cd Trabalho_ia_Bryan_Eduardo_Matheus
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Configure as variáveis de ambiente:
   - Copie `.env.example` para `.env`:
     ```bash
     cp .env.example .env
     ```
   - Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com as credenciais do seu projeto no Supabase.

4. Execute o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## Configuração do Banco de Dados (Supabase)

1. Acesse o **SQL Editor** no painel do seu projeto Supabase.
2. Execute as migrations na ordem abaixo:
   - `supabase/migrations/0001_initial_schema.sql` (tabelas, índices, triggers e função transacional `registrar_movimentacao_estoque`)
   - `supabase/migrations/0002_rls_policies.sql` (políticas de Row Level Security por perfil)
   - `supabase/migrations/0003_profiles_realtime.sql` (sincronização em tempo real dos perfis)
   - `supabase/migrations/0004_sync_legacy_profiles_roles.sql` (sincroniza alterações de cargo entre `profiles` e `perfis`, quando ambas existem)
3. (Opcional) Execute `supabase/seed.sql` para popular as categorias iniciais.
4. Em **Authentication > Users**, crie os usuários. Os perfis ficam em `public.perfis`, no campo `papel`, com os valores `admin`, `gerente`, `estoquista` ou `funcionario`. Novas contas começam como `funcionario`; para definir o primeiro administrador, atualize `papel` para `admin` no SQL Editor.

## Funcionalidades e Perfis de Acesso

- **Administrador (`admin`):** Acesso completo, incluindo gerenciamento de usuários e permissões.
- **Gerente (`gerente`):** Dashboard, consulta de produtos, histórico de movimentações e exportação de relatórios.
- **Estoquista (`estoquista`):** Cadastro/edição de produtos e registro de entradas e saídas.
- **Funcionário Autorizado (`funcionario`):** Consulta de produtos e histórico de movimentações.

## Testes

Para executar a suíte de testes automatizados:

```bash
npm test
```

Para verificar a compilação TypeScript e build de produção:

```bash
npm run build
```

## Implantação na Vercel

1. Conecte o repositório GitHub à Vercel.
2. Configure o framework preset como **Vite**.
3. Adicione as variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas configurações do projeto na Vercel.
4. Clique em **Deploy**.
