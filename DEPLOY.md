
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

## Passo 2: Configurar o Banco de Dados

Na VPS já existe uma instância MariaDB provisionada pelo Dokploy. Os valores usados em produção são:

| Variável           | Valor                                     |
| ------------------ | ----------------------------------------- |
| Host               | `testebackendefront-argosdb-lrnvtz`       |
| Porta              | `3306`                                    |
| Banco              | `argos_db`                                |
| Usuário            | `fernandokerber`                          |
| Senha              | `625188`                                  |

Se precisar recriar o banco, mantenha exatamente esses valores para que o backend continue funcionando.

---

## Passo 3: Implantar o Backend (Laravel)

1.  No painel do Dokploy, vá para **Applications > Create Application**.
2.  **Source:** selecione **Git**.
3.  **Repository URL:** `https://github.com/kerferber/argos-versao-2.git`
4.  **Branch:** `main`.
5.  **Build Type:** `Dockerfile`.
6.  **Dockerfile Path:** `backend/Dockerfile`.
7.  **Port:** `8000`.
8.  **Domains:** `api.fernandokerber.com`.
9.  Na aba **Secrets**, selecione o segredo `backend-env` (já definido em `dokploy.yml`). Ele contém:
    *   `APP_KEY=base64:n5m/26W/Y0cDRoSrb3iz9infgYwIcUNPbydur0atl+Q=`
    *   `APP_URL=https://api.fernandokerber.com`
    *   `SANCTUM_STATEFUL_DOMAINS=app.fernandokerber.com`
    *   `SESSION_DOMAIN=.fernandokerber.com`
    *   `VITE_APP_URL=https://api.fernandokerber.com`
    *   `VITE_FRONTEND_URL=https://app.fernandokerber.com`
    *   `VITE_API_BASE_URL=https://api.fernandokerber.com/api`
    *   `DB_HOST=testebackendefront-argosdb-lrnvtz`
    *   `DB_PORT=3306`
    *   `DB_DATABASE=argos_db`
    *   `DB_USERNAME=fernandokerber`
    *   `DB_PASSWORD=625188`
    *   `CACHE_DRIVER=file`
    *   `QUEUE_CONNECTION=sync`
10. Clique em **Create Application**. O pipeline executará automaticamente:
    *   `php artisan config:clear`
    *   `php artisan cache:clear`
    *   `php artisan migrate --force`
    *   `php artisan db:seed --force`
    *   `php artisan config:cache`

No fim do deploy o usuário `admin@argos.local` com a senha `senha-segura` estará disponível.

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
8.  **Domains:** Adicione o domínio principal da sua aplicação (ex: `app.fernandokerber.com`).
9.  **Environment Variables:**
    *   `VITE_API_BASE_URL`: `https://api.fernandokerber.com/api` (a URL do backend implantado).
10. **Deployment:** Clique em **Create Application**.

Dokploy irá construir e implantar seu frontend. Após a conclusão, acesse `https://app.fernandokerber.com` para utilizar a aplicação completa.

---

## Conclusão

Você implantou com sucesso a aplicação completa usando Dokploy. Toda vez que fizer push na branch `main`, basta acionar **Redeploy** no Dokploy para que o backend e o frontend sejam atualizados com migrações e seeds aplicados automaticamente.
