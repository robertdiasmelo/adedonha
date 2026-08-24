export const SETUP_SQL = `-- ============================================================
--  Adedonha (Stop) — schema do Supabase
--  Rode este SQL uma única vez no SQL Editor do seu projeto.
-- ============================================================

-- Perfil de cada jogador (ligado à conta de login)
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text  not null default 'Jogador',
  color        text  not null default '#e8443a',
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Qualquer usuário logado pode ler perfis (para mostrar nomes nas salas/ranking)
create policy "profiles_select_all"
  on public.profiles for select
  using (true);

-- Cada um só pode criar/atualizar o próprio perfil
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);
`;

export const SETUP_STEPS = [
  {
    title: "Crie um projeto grátis",
    body: "Acesse supabase.com, entre com sua conta e crie um novo projeto (o plano gratuito já serve).",
  },
  {
    title: "Pegue a URL e a chave anon",
    body: "No painel do Supabase, vá em Project Settings → API. Copie a “Project URL” e a “anon public key” e cole abaixo.",
  },
  {
    title: "Rode o SQL",
    body: "Ainda no Supabase, abra o SQL Editor, cole o SQL ao lado e clique em Run. Isso cria a tabela de perfis com as regras de segurança (RLS).",
  },
  {
    title: "(Opcional) Desligue a confirmação de e-mail",
    body: "Para testar rapidinho: Authentication → Providers → Email → desative “Confirm email”. Assim a conta já entra na hora, sem precisar abrir o e-mail.",
  },
];
