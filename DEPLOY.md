
# Guia de Implantação com Dokploy

Este guia detalha como implantar a aplicação full-stack (Frontend React, Backend Laravel, Banco de Dados MariaDB) em uma VPS usando Dokploy.

## Pré-requisitos

1.  Uma VPS (Virtual Private Server) com um sistema operacional Linux (ex: Ubuntu 22.04).
2.  Dokploy instalado na sua VPS. Se não estiver, siga o [guia de instalação oficial do Dokploy](https://dokploy.com/docs/installation).
3.  Um repositório Git (ex: GitHub, GitLab) com o código do projeto.
4.  Um domínio ou subdomínio apontado para o endereço IP da sua VPS.

---

## Passo 1: Preparar o Repositório Git

Faça o push de todo o projeto, incluindo as pastas `frontend` e `backend`, e os arquivos `docker-compose.yml` e `DEPLOY.md`, para o seu repositório Git. Dokploy irá clonar este repositório para realizar as implantações.

---

## Passo 2: Configurar o Banco de Dados (MariaDB)

Primeiro, vamos criar o serviço de banco de dados.

1.  No painel do Dokploy, vá para **Databases > Create Database**.
2.  **Database Name:** `argos_db`
3.  **Database Type:** Selecione `MariaDB`.
4.  **Version:** `latest` (ou uma versão estável como `10.6`).
5.  Clique em **Create**.
6.  Dokploy irá provisionar o banco de dados e fornecer as credenciais (usuário, senha, host interno). Anote-as, pois serão usadas na configuração do backend.

---

## Passo 3: Implantar o Backend (Laravel)

Agora, vamos implantar a API Laravel.

1.  No painel do Dokploy, vá para **Applications > Create Application**.
2.  **Source:** Selecione **Git**.
3.  **Repository URL:** Cole a URL do seu repositório Git (ex: `https://github.com/seu-usuario/seu-repo.git`).
4.  **Branch:** `main` (ou sua branch principal).
5.  **Build Type:** Selecione **Dockerfile**.
6.  **Dockerfile Path:** `backend/Dockerfile`.
7.  **Port:** `8000` (esta é a porta que a aplicação Laravel expõe dentro do container).
8.  **Domains:** Adicione o domínio para a sua API (ex: `api.argos.seusite.com`). Dokploy irá configurar o proxy reverso e o SSL automaticamente.
9.  **Environment Variables:** Adicione as seguintes variáveis de ambiente, substituindo os valores conforme necessário.
    *   `APP_NAME`: `Argos`
    *   `APP_ENV`: `production`
    *   `APP_DEBUG`: `false`
    *   `APP_URL`: `https://api.argos.seusite.com`
    *   `FRONTEND_URL`: `https://argos.seusite.com` (o domínio que você usará para o frontend).
    *   `DB_CONNECTION`: `mysql`
    *   `DB_HOST`: O nome do host interno do banco de dados fornecido pelo Dokploy (ex: `dokploy-argos_db`).
    *   `DB_PORT`: `3306`
    *   `DB_DATABASE`: `argos`
    *   `DB_USERNAME`: O usuário do banco de dados fornecido pelo Dokploy.
    *   `DB_PASSWORD`: A senha do banco de dados fornecida pelo Dokploy.
    *   `SANCTUM_STATEFUL_DOMAINS`: `argos.seusite.com`
10. **Deployment:** Clique em **Create Application**. Dokploy irá clonar, construir a imagem Docker e iniciar o container.

**Executando Migrações e Seeders (Após o primeiro deploy):**

1.  Após o deploy ser concluído com sucesso, vá para a página da aplicação backend no Dokploy.
2.  Abra a aba **Console** (ou **Exec**).
3.  Execute os seguintes comandos, um de cada vez:
    *   `php artisan key:generate`
    *   `php artisan migrate --force`
    *   `php artisan db:seed --force`

Seu backend agora está online e pronto para receber requisições.

---

## Passo 4: Implantar o Frontend (React)

Finalmente, vamos implantar a interface do usuário.

1.  No painel do Dokploy, vá para **Applications > Create Application**.
2.  **Source:** Selecione **Git**.
3.  **Repository URL:** Cole a mesma URL do seu repositório Git.
4.  **Branch:** `main`.
5.  **Build Type:** Selecione **Dockerfile**.
6.  **Dockerfile Path:** `frontend/Dockerfile`.
7.  **Port:** `80` (esta é a porta que o Nginx no container do frontend expõe).
8.  **Domains:** Adicione o domínio principal da sua aplicação (ex: `argos.seusite.com`).
9.  **Environment Variables:**
    *   `VITE_API_BASE_URL`: `https://api.argos.seusite.com` (a URL do seu backend implantado).
10. **Deployment:** Clique em **Create Application**.

Dokploy irá construir e implantar seu frontend. Após a conclusão, você poderá acessar `https://argos.seusite.com` e usar a aplicação completa.

---

## Conclusão

Você implantou com sucesso uma aplicação full-stack complexa de forma simples e gerenciável usando Dokploy. Dokploy cuidará automaticamente de renovações de SSL e permitirá que você atualize suas aplicações simplesmente fazendo push de novas alterações para o seu repositório Git e clicando em "Redeploy".
