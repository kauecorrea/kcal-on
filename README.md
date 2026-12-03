<div align="center">

# KFit — Personal Fitness Tracker

**Plataforma PWA mobile-first para acompanhamento contínuo de musculação, jiu-jitsu, alimentação, suplementação e evolução física.**

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Instalável-D4AF37?style=for-the-badge)

</div>

---

## Objetivo do projeto

O **KFit** centraliza o planejamento físico e alimentar em um único ambiente pensado para uso real durante a rotina — especialmente pelo celular na academia. Em vez de funcionar apenas como uma ficha estática, o sistema usa o planejamento como referência e os registros reais para alimentar indicadores de consistência, progressão de cargas, consumo nutricional e evolução corporal ao longo de ciclos de **12 semanas**.

---

## Funcionalidades

### Dashboard & Rotina
- Saudação e data calculadas no **fuso horário local** do usuário.
- Atividade programada do dia (treino de musculação, jiu-jitsu ou descanso) com início rápido.
- Resumo de **peso atual**, **calorias e proteína consumidas hoje**, **sequência de dias ativos**, **próximo jiu-jitsu** e progresso semanal.

### Treinos & Progressão
- Provisionamento automático da divisão **Upper / Lower** (`Upper A`, `Lower A`, `Upper B`, `Lower B`) e edição completa das fichas.
- Sessões interativas com registro de carga e repetições por série, **pré-preenchimento da última carga utilizada** e observações.
- **Cronômetro de descanso** em barra flutuante com alerta sonoro e vibração.
- **Snapshot imutável:** alterações futuras na ficha não alteram o histórico de sessões anteriores.
- Histórico por sessão e por exercício com gráfico de carga máxima, **1RM estimado** e indicador de **progressão dupla**.

### Semana & Agenda Editável
- Visualização semanal com status detalhado (`Concluído`, `Em andamento`, `Programado`, `Não realizado`, `Sem registro`, `Descanso`).
- Reorganização flexível da agenda (incluindo troca rápida do jiu-jitsu entre quarta/sexta e segunda/quarta).

### Alimentação & Suplementação
- Plano alimentar base com **6 refeições** configuráveis e **edição completa pela interface** (`/dieta/plano`) com escala proporcional de macros ao alterar gramas.
- Marcação diária como **realizada**, **parcial** ou **não realizada**, além de refeições fora do planejamento.
- Tabela editável de **substituições alimentares aproximadas** e histórico de consumo diário.
- Controle diário e histórico de **suplementação** (creatina, whey protein e suplementos extras).

### Evolução Física & Guia
- Registro e histórico de **peso corporal e medidas** (cintura, abdômen, braço, peito e pernas).
- Gráficos de peso, medidas corporais, consistência semanal e consumo de calorias/proteína.
- **Comparação de períodos** (médias de peso, cintura, macros e treinos entre dois intervalos de datas).
- Acompanhamento do ciclo de **12 semanas** dividido em 3 etapas concluíveis.
- **Biblioteca de princípios científicos** (`/guia`) para consulta rápida.

### Segurança, Backup & PWA
- Autenticação via **JWT** com hash de senha (`bcryptjs`), validação de entrada (`Zod`), cabeçalhos de segurança (`Helmet`) e flag `ALLOW_REGISTRATION` para fechar cadastros após criar a conta pessoal.
- **Exportação e restauração** de backup em JSON e opção de exclusão completa da conta e dados pessoais.
- **PWA instalável** com `manifest.webmanifest`, ícones e Service Worker (`vite-plugin-pwa` / Workbox) com cache de assets e fallback de leitura offline.

---

## Stack tecnológica

| Camada | Tecnologias |
|---|---|
| **Front-end** | React 18, TypeScript, Vite 6, React Router 6, Tailwind CSS v4, Lucide React, Recharts, `vite-plugin-pwa` |
| **Back-end** | Node.js, Express 4, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS |
| **Banco de dados** | MongoDB + Mongoose 8 (`mongodb-memory-server` para smoke tests) |

---

## Estrutura do projeto

```text
Kcal-On/
├── backend/
│   ├── server.ts
│   ├── .env.example
│   └── src/
│       ├── config/         # Variáveis de ambiente, conexão MongoDB, programa e dieta padrão
│       ├── controllers/    # Auth, dashboard, treinos, sessões, agenda, dieta, evolução, suplementos, conta
│       ├── middlewares/    # Autenticação JWT e tratamento centralizado de erros
│       ├── models/         # Schemas Mongoose
│       ├── routes/         # Rotas REST (/api/*)
│       ├── scripts/        # Seed CLI e smoke test end-to-end
│       ├── services/       # Provisionamento, histórico de cargas e cálculo semanal
│       ├── utils/          # Datas no fuso local e helpers HTTP
│       └── validators/     # Schemas Zod
├── frontend/
│   ├── public/             # Ícones PWA e manifest assets
│   └── src/
│       ├── components/     # UI base, cronômetro de descanso, suplementos, prompt PWA
│       ├── contexts/       # Contexto de autenticação
│       ├── hooks/          # useAsync e useRestTimer
│       ├── layouts/        # Layout responsivo (bottom nav mobile + sidebar desktop)
│       ├── pages/          # Telas da aplicação
│       ├── services/       # Cliente HTTP da API
│       ├── types/          # Tipagens TypeScript
│       └── utils/          # Formatação de datas e números
└── package.json            # Workspaces npm (backend + frontend)
```

---

## Como executar localmente

### 1. Pré-requisitos
- **Node.js 20+**
- Uma instância **MongoDB** (ex.: MongoDB Atlas gratuito ou local)

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar variáveis de ambiente
Copie `backend/.env.example` para `backend/.env` e preencha sua connection string e um segredo JWT:

```env
PORT=3333
MONGODB_URI=mongodb+srv://USUARIO:SENHA@cluster.mongodb.net/kfit?retryWrites=true&w=majority
JWT_SECRET=sua-chave-secreta-longa
JWT_EXPIRES_IN=30d
ALLOW_REGISTRATION=true
CORS_ORIGIN=http://localhost:5173
```

### 4. Iniciar em desenvolvimento
```bash
npm run dev
```
- Front-end: `http://localhost:5173`
- API REST: `http://localhost:3333/api`

### 5. Criar sua conta e fechar o cadastro
Acesse `http://localhost:5173`, crie sua conta pela tela de login (ou via CLI com `npm run seed -- --email voce@exemplo.com --password "suaSenhaForte" --name "Seu Nome"`) e depois altere `ALLOW_REGISTRATION=false` em `backend/.env`.

---

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia API e front-end em paralelo com hot-reload |
| `npm run typecheck` | Executa verificação de tipos TypeScript no `backend` e `frontend` |
| `npm run build` | Compila back-end (`backend/dist`) e front-end PWA (`frontend/dist`) |
| `npm start` | Inicia o servidor de produção (API + arquivos estáticos do front-end) |
| `npm run smoke` | Executa o smoke test end-to-end da API com MongoDB em memória |
| `npm run seed` | Cria usuário e provisiona o programa padrão via linha de comando |
