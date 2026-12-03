# KFit — Personal Fitness Tracker (PWA)

Aplicação PWA mobile-first para acompanhamento pessoal de musculação, jiu-jitsu e evolução física (Fase 1 — MVP).

## Stack

- **Front-end:** React 18, TypeScript, Vite, React Router, Tailwind CSS v4, Lucide React, Recharts, `vite-plugin-pwa`
- **Back-end:** Node.js, Express, TypeScript, Mongoose, Zod, JWT, Helmet
- **Banco de dados:** MongoDB (Atlas ou local)

## Funcionalidades desta versão (Fase 1 — MVP)

- Autenticação via JWT (com flag `ALLOW_REGISTRATION` para fechar o cadastro após criar sua conta).
- Provisionamento automático dos 4 treinos padrão (**Upper A**, **Lower A**, **Upper B**, **Lower B**) e da agenda semanal (musculação + jiu-jitsu + descanso).
- **Dashboard:** saudação, data no fuso local, peso atual, meta diária, atividade do dia, sequência de dias, próximo jiu-jitsu, progresso semanal e acompanhamento do ciclo de 12 semanas.
- **Semana e Agenda:** visualização semanal com status (`Concluído`, `Em andamento`, `Programado`, `Não realizado`, `Sem registro`, `Descanso`), marcação de jiu-jitsu e edição da agenda (incluindo troca rápida entre quarta/sexta e segunda/quarta).
- **Treinos interativos:** registro de carga e repetições por série, pré-preenchimento da última carga usada, indicador de progressão dupla, cronômetro de descanso com alerta sonoro/vibração, observações por exercício/sessão e preservação do histórico ao editar fichas.
- **Histórico e evolução:** histórico de sessões e gráfico de evolução de carga + 1RM estimado por exercício, além de registro e gráfico de peso corporal no Perfil.
- **PWA instalável:** manifest, ícones e service worker com cache de assets e fallback de leitura offline.

## Configuração

1. **Requisitos:** Node.js 20+ (testado com Node 21) e uma instância MongoDB (ex.: MongoDB Atlas gratuito).
2. **Instalar dependências:**
   ```bash
   npm install
   ```
3. **Configurar variáveis de ambiente do back-end:**
   Copie `backend/.env.example` para `backend/.env` e preencha `MONGODB_URI` e `JWT_SECRET`:
   ```bash
   cp backend/.env.example backend/.env
   ```
4. **(Opcional) Criar usuário e popular os treinos via CLI:**
   ```bash
   npm run seed -- --email voce@exemplo.com --password "suaSenhaForte" --name "Seu Nome"
   ```
   Ou crie a conta diretamente na tela de login enquanto `ALLOW_REGISTRATION=true`. Depois de criar sua conta, altere `ALLOW_REGISTRATION=false` em `backend/.env`.

## Scripts

- `npm run dev` — inicia API (`http://localhost:3333`) e front-end (`http://localhost:5173`) em paralelo.
- `npm run typecheck` — verifica tipos do back-end e do front-end.
- `npm run build` — compila back-end (`backend/dist`) e front-end (`frontend/dist`).
- `npm start` — inicia o servidor de produção (API + front-end estático).
- `npm run smoke` — executa o smoke test end-to-end da API com MongoDB em memória (`mongodb-memory-server`).
