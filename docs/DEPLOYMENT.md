# Student Union 上线部署 SOP

适用于第一次在新服务器上部署，以及同一台机器上的后续升级。本文采用 **Debian 13、Nginx 终止 HTTPS、systemd 运行一个 Java 进程、本机 PostgreSQL 17**。构建在开发机或 CI 完成。首次实测最好用专用的两个域名和空库，走完整的 `prod` 流程。以下示例用 `cd` 作为首城。

| 入口或目录 | 部署内容 |
| --- | --- |
| `https://cd.example.org/` | C 端，静态根目录指向 `current/web` |
| `https://console.example.org/` | 工作台，静态根目录指向 `current/console` |
| 两个域名各自的 `/api/` | 原路径转发到 `127.0.0.1:8080` |
| `/srv/student-union/releases/<版本号>/` | 同次发布的 JAR、两套静态文件、前后端提交号 |
| `/etc/student-union/`、`/var/lib/student-union/` | 外部配置和两份持久化私有媒体，跨版本保留 |

**执行顺序**　首次上线按第 1–7 节顺序做。已有业务数据的升级先读第 8 节，在新 JAR 首次连库前完成备份。文中的 Bash 块分别标明构建机和服务器，配置块标明保存路径。域名、SSH 账号和密码均须换成自己的值。第一次测试若只想在开发机体验种子数据，直接按[本地联调](../README.md#本地联调)启动即可。

**本次演练记录（2026-12-04）**　前端 `50c9255` 的契约、静态检查、测试和生产构建通过，本地 Playwright 通过 16 项。后端 `3eacb19` 的 Maven 验证通过 1,403 项，零跳过。在隔离的 PostgreSQL 17 空库上验证了 `prod` 启动、管理员登录、CSRF 轮换、开城、私有凭证上传及数据库备份恢复。Nginx 配置另用临时 TLS 证书、两份真实静态产物和回显上游验过路由。目标机的 DNS、证书签发和真实浏览器全链路留给第 5–7 节现场验收。

## 1. 在构建机验收并打出同一批产物

在前端仓库根目录打开 Bash，旁边应有 `../student-union-rev`。准备 JDK 25、Node.js 26.x、pnpm 12.25.1 和可供 Testcontainers 使用的容器服务。Node 可用 `fnm use 26` 切换，pnpm 可通过 `npm install -g pnpm@12.25.1` 安装。先确认两个检出目录都是本次要发布的源码。 [Node.js 下载](https://nodejs.org/en/download) · [pnpm 安装](https://pnpm.io/installation)

```bash
set -euo pipefail
FRONT=$(pwd -P)
BACK=$(cd ../student-union-rev && pwd -P)
node -v
test "$(node -p 'process.versions.node.split(".")[0]')" = 26
test "$(pnpm -v)" = 12.25.1
(cd "$BACK" && ./mvnw -v)                 # 确认 Maven 使用 Java 25
cmp "$FRONT/specs/openapi-v1.json" "$BACK/docs/openapi-v1.json"

pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium webkit  # Linux 构建机首次安装
pnpm api:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
(cd "$BACK" && ./mvnw clean verify)
```

检查 Maven 的测试汇总和 `target/surefire-reports`。缺少容器服务时 PostgreSQL 集成测试会被跳过，此时需在有容器的构建机补跑。另有 `pnpm test:e2e`，它连接本机 `dev,seed` 做公开浏览，会员和工作台场景使用夹具。第 7 节验证发布后的真实链路。

Telegram 登录是可选项。如启用，在构建前把 Bot Token 冒号前的**公开数字 ID** 写入 `apps/web/.env.production.local` 的 `VITE_TELEGRAM_BOT_ID`。机器人变更后重新执行 `pnpm build`。完整 Telegram Bot Token 和 Turnstile Secret 只配置在后端。前端按同源相对路径调用 API。

```bash
REL="$(date -u +%Y%m%dT%H%M%SZ)-$(git -C "$FRONT" rev-parse --short HEAD)-$(git -C "$BACK" rev-parse --short HEAD)"
OUT="$(mktemp -d)/$REL"
mkdir "$OUT"
cp "$BACK/target/student-union-backend-0.0.1-SNAPSHOT.jar" "$OUT/server.jar"
test -s "$FRONT/apps/web/dist/index.html"
test -s "$FRONT/apps/console/dist/index.html"
tar -C "$FRONT/apps/web/dist" -czf "$OUT/web.tar.gz" .
tar -C "$FRONT/apps/console/dist" -czf "$OUT/console.tar.gz" .
git -C "$FRONT" rev-parse HEAD > "$OUT/frontend.commit"
git -C "$BACK" rev-parse HEAD > "$OUT/backend.commit"
(cd "$OUT" && sha256sum server.jar web.tar.gz console.tar.gz *.commit > SHA256SUMS)
printf '本次版本号 %s\n' "$REL"
scp -r "$OUT" deploy@YOUR_SERVER:~/
```

## 2. 准备服务器和独立数据库

以下服务器命令在 `sudo -i` 后的 **root Bash** 执行。示例假定 SSH 账号为 `deploy`，家目录为 `/home/deploy`。两个域名的 A 记录指向本网关，配置了 AAAA 时也要能通过 IPv6 到达。防火墙开放 80/443 和管理用的 SSH 来源，5432 和 8080 只监听回环。首次实测可在防火墙或负载均衡器将 443 临时限制为验收人员 IP，保留公网 80 供 ACME 验证，第 7 节通过后再开放 443。

```bash
set -euo pipefail
WEB_HOST=cd.example.org
CONSOLE_HOST=console.example.org
BASE=/srv/student-union
apt-get update
apt-get install -y nginx postgresql-17 postgresql-client-17 certbot curl jq ca-certificates
systemctl enable --now postgresql nginx
pg_lsclusters
if [ -x /usr/bin/java ]; then /usr/bin/java -version; fi
```

服务器要有系统服务可用的 Java 25。若上一步找不到 Java 或版本不符，按 Temurin 的 Debian 安装说明安装 `temurin-25-jdk`，再核对 `/usr/bin/java`。多 JDK 机器可在第 4 节把 `ExecStart` 的 Java 路径改为 Java 25 的绝对路径。确认本例的 PostgreSQL 17 集群为 `online`、端口 5432。 [Temurin 安装说明](https://adoptium.net/installation/linux/) · [Debian 13 的 PostgreSQL 17 包](https://packages.debian.org/trixie/postgresql-17)

以下建库命令只在新环境执行一次。在密码提示里输入密码管理器生成的数据库密码，留给第 4 节使用。建议采用单行 ASCII 字母数字随机串，方便写入环境文件。`su_app` 拥有自己的库，Flyway 用它建表和升级。

```bash
runuser -u postgres -- createuser --pwprompt --no-superuser --no-createdb --no-createrole su_app
runuser -u postgres -- createdb --owner=su_app student_union
psql -h 127.0.0.1 -p 5432 -U su_app -d student_union -W -c 'select current_user, current_database()'
ss -lnt | grep ':5432'
```

仓内 `compose.yaml` 用于本地开发，只包含 PostgreSQL。若使用托管 PostgreSQL 17，则由平台创建相应数据库和所有者，在下一节配置平台提供的私网 JDBC 连接与 TLS 参数，同时用平台快照或对应连接执行第 8 节的备份恢复。

## 3. 安装发布包和私有目录

在同一服务器 shell 粘贴第 1 节输出的版本号。新建版本目录可防止覆盖旧包。以下示例首次部署切换 `current`。升级时先解包，**切换链接和重启必须留到第 8 节的维护窗口**。

```bash
read -rp '本次版本号：' REL
[[ "$REL" =~ ^[0-9]{8}T[0-9]{6}Z-[0-9a-f]+-[0-9a-f]+$ ]]
SRC="/home/deploy/$REL"
DST="$BASE/releases/$REL"
(cd "$SRC" && sha256sum -c SHA256SUMS)
id -u student-union >/dev/null 2>&1 || useradd --system --user-group --no-create-home --shell /usr/sbin/nologin student-union
install -d -m 0755 "$BASE" "$BASE/releases"
mkdir -m 0755 "$DST"
install -d -m 0755 "$DST/web" "$DST/console"
install -m 0644 "$SRC/server.jar" "$SRC/frontend.commit" "$SRC/backend.commit" "$DST/"
tar --no-same-owner -xzf "$SRC/web.tar.gz" -C "$DST/web"
tar --no-same-owner -xzf "$SRC/console.tar.gz" -C "$DST/console"
chmod -R u=rwX,go=rX "$DST/web" "$DST/console"
test -s "$DST/web/index.html" && test -s "$DST/console/index.html"
install -d -o root -g student-union -m 0750 /etc/student-union
install -d -o student-union -g student-union -m 0700 /var/lib/student-union{,/review-evidence,/member-gallery}
```

首次部署执行 `ln -s "$DST" "$BASE/current"`。两份媒体目录使用私有磁盘上的真实目录，保留服务账号的所有权与 0700 权限，只通过后端鉴权接口读取。Nginx 的静态根目录只指向 `web` 或 `console`。

## 4. 配好 prod、引导管理员并启动后端

保存为 `/etc/student-union/application.yml`。将域名改为实际值。多城时在 `city-domains` 增加完整域名映射，随后还需在控制台启用每座城市。启动参数会显式加载本文件。

```yaml
server:
  address: 127.0.0.1
  port: 8080
  request:
    header:
      forwarded:
        strategy: web-server
  tomcat:
    remoteip:
      internal-proxies: "127.0.0.1/32"
app:
  default-city: cd
  city-domains:
    "[cd.example.org]": cd
  media:
    private-evidence-root: /var/lib/student-union/review-evidence
  catalog:
    member-media-root: /var/lib/student-union/member-gallery
  identity:
    captcha:
      site-key: ${TURNSTILE_SITE_KEY}
      secret-key: ${TURNSTILE_SECRET_KEY}
      china-endpoint: ${TURNSTILE_CHINA_ENDPOINT:false}
    bootstrap-admin:
      enabled: ${FIRST_ADMIN_ENABLED:false}
      username: ${FIRST_ADMIN_USERNAME:}
      password: ${FIRST_ADMIN_PASSWORD:}
```

先创建权限受限的空文件，再用编辑器或密钥管理工具写入值。此步仅用于首次安装。引导管理员的用户名须为 3–32 个字母、数字、点、下划线或连字符，密码至少 8 个字符、含字母和数字、UTF-8 至多 72 字节。建议使用密码管理器生成的独立长随机密码并保存，避免记录进命令历史。

```bash
chown root:student-union /etc/student-union/application.yml
chmod 0640 /etc/student-union/application.yml
install -m 0600 /dev/null /etc/student-union/backend.env
install -m 0600 /dev/null /etc/student-union/first-admin.env
```

`/etc/student-union/backend.env` 填入数据库密码和为实际 C 端域名签发的 Turnstile 凭据。`prod` 默认开启注册验证，缺少有效配置会阻止启动。

```ini
SPRING_PROFILES_ACTIVE=prod
DB_URL=jdbc:postgresql://127.0.0.1:5432/student_union
DB_USERNAME=su_app
DB_PASSWORD=替换为数据库实际密码
TURNSTILE_SITE_KEY=替换为实际公开站点键
TURNSTILE_SECRET_KEY=替换为相应私钥
```

`/etc/student-union/first-admin.env` 仅首次引导使用。程序在全库没有 ADMIN 时创建账号，已有管理员时跳过。该开关不能重置现有管理员密码。

```ini
FIRST_ADMIN_ENABLED=true
FIRST_ADMIN_USERNAME=ops_admin
FIRST_ADMIN_PASSWORD=替换为管理员实际密码
```

保存为 `/etc/systemd/system/student-union.service`。

```ini
[Unit]
Description=Student Union API
After=network.target postgresql.service

[Service]
User=student-union
Group=student-union
WorkingDirectory=/var/lib/student-union
EnvironmentFile=/etc/student-union/backend.env
EnvironmentFile=-/etc/student-union/first-admin.env
ExecStart=/usr/bin/java -jar /srv/student-union/current/server.jar --spring.config.additional-location=file:/etc/student-union/application.yml
Restart=on-failure
RestartSec=5
UMask=0077
PrivateTmp=true
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now student-union
curl --retry 30 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1:8080/actuator/health | jq -e '.status == "UP"'
journalctl -u student-union -b -n 100 --no-pager
runuser -u postgres -- psql -d student_union -c 'SELECT version, success FROM flyway_schema_history ORDER BY installed_rank'
```

首次引导应看到“首次部署的管理员账号已创建”。当前版本的空库应成功执行 V1–V23。`prod` 不加载演示数据，默认开启竞拍到期扫描和 UTC 日榜结算。项目会在启动时重投未完成的应用事件，因此恢复演练使用隔离数据库和媒体目录。

**注册验收。** 检查 `GET /api/v1/public/auth/registration-challenge` 返回的 `enabled` 为真、`siteKey` 有值、`action` 为 `register`。中国区 Enterprise 组件设 `TURNSTILE_CHINA_ENDPOINT=true`，同时确保后端从中国大陆出口访问 Siteverify。浏览器和服务端分别需要访问同一区域的 Cloudflare 服务。纯离线且仅供既有会员使用时，先在所有入口封闭注册接口、限制后端直连，再覆盖验证码开关并移除上述密钥占位配置。离线自助注册需要另接自托管验证器。[Cloudflare 中国区部署](https://developers.cloudflare.com/turnstile/get-started/turnstile-in-china/)

**可选集成。** Telegram 的后端属性为 `app.identity.telegram.bot-token`，与第 1 节的公开数字 ID 对应，并在 BotFather 配置站点域名。需要真实发言排行或任务进度时，再接入向管理接口提供数据的采集服务。

## 5. 为两个域名配置 HTTPS 和同源代理

以下命令仍使用第 2 节的 `WEB_HOST` 和 `CONSOLE_HOST`。先部署 HTTP 验证入口，申请一张覆盖两域名的证书。若已有受信任证书，沿用现有续签方式，在后面的 HTTPS 配置里替换证书路径。新机请确认 Nginx 加载了 `/etc/nginx/conf.d/*.conf`，且没有其他站点占用这两个域名。

```bash
install -d -m 0755 /var/www/student-union-acme /etc/nginx/snippets
cat > /etc/nginx/conf.d/student-union-http.conf <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $WEB_HOST $CONSOLE_HOST;
    location /.well-known/acme-challenge/ { root /var/www/student-union-acme; }
    location / { return 301 https://\$host\$request_uri; }
}
EOF
nginx -t
systemctl reload nginx
certbot certonly --webroot -w /var/www/student-union-acme --cert-name student-union -d "$WEB_HOST" -d "$CONSOLE_HOST"
```

保存下面的公共片段为 `/etc/nginx/snippets/student-union-site.conf`。保持 Nginx 变量的 `$` 原样。两个站点共享代理规则，各自使用自己的 HTML 入口。上游使用原始 URI 和浏览器访问的 Host，城市选择和同源 Cookie 才能按应用约定工作。网关默认放行 64 MiB 请求。管理端异步导入支持 512 MiB 单文件，该路径的请求体上限设为 520 MiB，为 multipart 封装预留空间。 [Nginx 反代](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass) · [Nginx try_files](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files)

```nginx
ssl_certificate /etc/letsencrypt/live/student-union/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/student-union/privkey.pem;
client_max_body_size 64m;
index index.html;
if (-f /srv/student-union/MAINTENANCE) { return 503; }

location ^~ /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    # 本例 Nginx 直接接受浏览器连接；覆盖客户端提供的转发头，以真实对端 IP 计算注册配额。
    proxy_set_header Forwarded "";
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Port $server_port;
    proxy_http_version 1.1;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_cache off;
    proxy_cookie_flags XSRF-TOKEN secure samesite=lax;

    location = /api/v1/admin/data-transfer/jobs/imports/speech-samples {
        client_max_body_size 520m;
        proxy_pass http://127.0.0.1:8080;
    }
}
location ^~ /actuator { return 404; }
location ^~ /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
}
location = /theme-init.js {
    try_files $uri =404;
    add_header Cache-Control "no-cache";
}
location = /index.html {
    try_files $uri =404;
    add_header Cache-Control "no-cache";
}
location / { try_files $uri /index.html; }
```

```bash
for app in web console; do
  host="$WEB_HOST"
  if [ "$app" = console ]; then host="$CONSOLE_HOST"; fi
  cat > "/etc/nginx/conf.d/student-union-$app.conf" <<EOF
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name $host;
    root /srv/student-union/current/$app;
    include /etc/nginx/snippets/student-union-site.conf;
}
EOF
done
nginx -t
systemctl reload nginx
systemctl enable --now certbot.timer
install -d -m 0755 /etc/letsencrypt/renewal-hooks/deploy
cat > /etc/letsencrypt/renewal-hooks/deploy/student-union-nginx <<'SH'
#!/bin/sh
/usr/sbin/nginx -t && /usr/bin/systemctl reload nginx
SH
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/student-union-nginx
certbot renew --cert-name student-union --dry-run
```

同源模式沿用后端默认的空 CORS 名单和转发头策略。Nginx 保留客户端显式发送的城市头，避免为全站强加 `X-City-Code`。如果前面还有 CDN，应对两域名的整个 `/api/*` 绕过缓存，允许 Cookie、CSRF 头、请求体和 `Set-Cookie` 原样通过。 [Certbot 的 webroot 与自动续签](https://eff-certbot.readthedocs.io/en/stable/using.html#webroot)

## 6. 登录控制台，开通第一座城市

1. 打开工作台域名的 `/login`，使用引导账号登录。管理员应进入 `/admin/dashboard`。在 `/admin/regions` 点“新建城市”，填写城市代码 `cd`、名称和实际 C 端域名，**勾选“启用站点”**，保存。需要测试档案时，在该城市创建并启用行政区。
2. 后端 `app.city-domains` 决定请求 Host 解析成哪个城市，控制台里的站点记录决定该城市是否开放。检查两处用的是同一代码。首次建城前，`ping` 能返回 `cd`，同时 `/api/v1/public/regions` 可以返回 404“城市未开放”。
3. 确认密码已保管、管理员能登录并完成建城后，移除一次性引导文件。重启后再用独立浏览器窗口登录一次。

```bash
rm /etc/student-union/first-admin.env
systemctl restart student-union
curl --retry 30 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1:8080/actuator/health | jq -e '.status == "UP"'
```

## 7. 放量前的冒烟验收

从能访问这两个域名的客户端执行。以下检查会验证证书、两个 HTML 入口、API 转发、城市数据和游客访问边界。把变量改为实际值。新开城市的车库返回空数组属于正常结果。

```bash
set -euo pipefail
WEB=https://cd.example.org
CONSOLE=https://console.example.org
CITY=cd
curl -fsS "$WEB/discover" | grep -F '<title>Student Union · 车库</title>' >/dev/null
curl -fsS "$CONSOLE/admin/regions" | grep -F '<title>运营工作台 · Student Union</title>' >/dev/null
for site in "$WEB" "$CONSOLE"; do
  curl -fsS "$site/api/v1/public/ping" | jq -e '.service == "student-union-backend"'
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$site/api/v1/me")" = 401
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$site/assets/missing-sop.js")" = 404
done
curl -fsS "$WEB/api/v1/public/ping" | jq -e --arg c "$CITY" '.cityCode == $c'
curl -fsS "$WEB/api/v1/public/regions" | jq -e --arg c "$CITY" '.currentCity.cityCode == $c'
curl -fsS "$WEB/api/v1/public/listings?size=1" | jq -e '.items | type == "array"'
```

| 在真实浏览器执行 | 通过条件 |
| --- | --- |
| 手机打开 C 端，桌面打开工作台，分别从子页面刷新 | 两个域名显示各自应用，JS/CSS 为 200。城市与筛选 URL 刷新后可还原 |
| 用测试会员注册或登录 C 端，打开“我的”，再退出 | 登录后 `GET /api/v1/me` 为 200，退出后为 401。登录和退出后均有新的 `GET /api/v1/public/ping`，下一次写请求没有 CSRF 403。浏览器中 `SU_SESSION` 为 Secure、HttpOnly、SameSite=Lax。两个域名分别登录 |
| 管理员在工作台新建一条可撤回的测试草稿 | 保存成功，管理请求通过参数或请求体选择城市，开发者工具中没有 `X-City-Code`。审核员账号需先获授 REVIEWER 角色和城市，在 `/review/listings` 选中授权城市后可读队列 |
| 在验收城市用获授权的测试档案和无敏感内容的图片跑一次投稿 | 档案年龄留空可核验并发布。投稿时年龄段可留空、手填或点选建议，上传返回 201，提交返回待审回执。审核员可看到私有预览，响应有 `Cache-Control: no-store`。档案核验和报告审批中的内容合法、发布授权两项初始均未勾选，按实际材料分别确认。验收完撤下测试内容 |

**放量条件**　两个入口可用，数据库及城市读写正常，会话和 CSRF 轮换通过，计划开放的业务链路已验收。记录版本号、时间、域名、验收人和失败请求的 `traceId`。遇到持续 5xx、错城、鉴权异常或私有预览可被匿名读取时，保持测试访问范围并按第 8 节处理。

## 8. 后续发布、备份和回滚

**升级到 V23 时**，先让所有旧后端实例退出，确认新后端已完成 Flyway V23 迁移，再开放新版前端。旧后端仍要求年龄核验，且无法读取部分新格式数据，写入新数据后须先验证兼容性再回滚。

这是单实例停机发布。先完成第 1 节和第 3 节的解包，将新版本放在独立的 `$DST`。保留旧包、旧配置和两份媒体数据。以下在目标机 root Bash 执行，确认 `BASE=/srv/student-union`、`DST` 为新版本的绝对路径。若还有其他采集服务或写入实例，先暂停它们。

```bash
set -euo pipefail
OLD=$(readlink -e "$BASE/current")
test -s "$DST/server.jar"
test "$DST" != "$OLD"
touch "$BASE/MAINTENANCE"                  # 两个 HTTPS 入口返回 503
systemctl stop student-union               # 同时停掉后台任务
SAVE="/var/backups/student-union/$(date -u +%Y%m%dT%H%M%SZ)"
install -d -m 0700 "$SAVE"
umask 077
printf '%s\n' "$OLD" > "$SAVE/previous-release"
runuser -u postgres -- pg_dump -Fc -d student_union > "$SAVE/db.dump"
tar -C /var/lib/student-union -czf "$SAVE/media.tgz" review-evidence member-gallery
tar -C / -czf "$SAVE/config.tgz" etc/student-union etc/systemd/system/student-union.service \
  etc/nginx/conf.d/student-union-{http,web,console}.conf etc/nginx/snippets/student-union-site.conf
pg_restore --list "$SAVE/db.dump" >/dev/null
tar -tzf "$SAVE/media.tgz" >/dev/null
(cd "$SAVE" && sha256sum db.dump media.tgz config.tgz previous-release > SHA256SUMS)
umask 022
```

将备份加密复制到独立存储，限制访问并按私有凭证的保留策略过期清理。定期实际恢复到独立库，配合媒体抽样验证。让 `$SAVE` 指向选中的备份。以下命令将数据恢复到**新的演练库和媒体目录**。若要启动演练实例，使用独立端口，将 JDBC 地址和两项媒体路径指向演练副本。

```bash
(cd "$SAVE" && sha256sum -c SHA256SUMS)
CHECK_DB="su_restore_$(date -u +%Y%m%d%H%M%S)"
runuser -u postgres -- createdb -O su_app "$CHECK_DB"
runuser -u postgres -- pg_restore --exit-on-error --single-transaction --no-owner --no-acl \
  --role=su_app -d "$CHECK_DB" < "$SAVE/db.dump"
runuser -u postgres -- psql -d "$CHECK_DB" -c 'SELECT version, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1'
CHECK_MEDIA="/var/lib/student-union-restore/$CHECK_DB"
install -d -o root -g student-union -m 0710 /var/lib/student-union-restore
install -d -o student-union -g student-union -m 0700 "$CHECK_MEDIA"
runuser -u student-union -- tar --no-same-owner -xzf - -C "$CHECK_MEDIA" < "$SAVE/media.tgz"
tar -dzf "$SAVE/media.tgz" -C "$CHECK_MEDIA"
```

切换版本前，为前一版已打开的浏览器标签页保留仍会按需加载的哈希资源。以下在单个发布者的维护窗口执行。

```bash
for app in web console; do
  cp -a --update=none "$OLD/$app/assets/." "$DST/$app/assets/"
done
ln -s "$DST" "$BASE/current.next"
mv -Tf "$BASE/current.next" "$BASE/current"
systemctl start student-union
curl --retry 30 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1:8080/actuator/health | jq -e '.status == "UP"'
journalctl -u student-union -n 80 --no-pager
```

先从回环核验 `/api/v1/public/regions` 和 Flyway 结果，在入口临时限制测试来源，再执行 `rm "$BASE/MAINTENANCE"` 并重跑第 7 节。通过后恢复用户流量和采集服务。按回滚窗口清理过期发布包及累积的旧哈希文件。

| 故障时机 | 回滚动作 |
| --- | --- |
| 构建、校验或备份失败，尚未切换版本 | 保持旧链接。若已停机，启动旧服务，确认健康后移除维护标记 |
| 新版本故障，已确认旧 JAR 兼容当前库与媒体格式 | 重新设置维护标记，停止服务。用下方命令切回旧版，必要时恢复与旧版配套的应用配置，重启并验收两个站点 |
| 已执行不兼容迁移，或已产生新业务写入 | 保持维护，先保存故障现场的数据库和文件。优先评估前向修复。确需数据回退时，核对可能丢失的报告、出价、积分等变更，在独立库和目录恢复同一时点的数据库及两份媒体，确认业务方认可恢复点后，再将旧服务指向恢复数据。保留故障库供对账 |

```bash
# 仅用于已确认兼容的应用回滚。SAVE 取本次升级的备份目录。
touch "$BASE/MAINTENANCE"
systemctl stop student-union
OLD=$(cat "$SAVE/previous-release")
test -s "$OLD/server.jar"
ln -s "$OLD" "$BASE/current.rollback"
mv -Tf "$BASE/current.rollback" "$BASE/current"
systemctl start student-union
curl --retry 30 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1:8080/actuator/health | jq -e '.status == "UP"'
```

按上面的受限流量步骤移除维护标记后，再验收。首次上线没有旧版本时，保留新建数据库和文件、限制流量、修正配置后重试。 [PostgreSQL 17 备份](https://www.postgresql.org/docs/17/app-pgdump.html) · [PostgreSQL 17 恢复](https://www.postgresql.org/docs/17/app-pgrestore.html)

## 故障速查

| 现象 | 优先检查 |
| --- | --- |
| 502 / 健康检查失败 | `systemctl status student-union`、`journalctl -u student-union -n 120`、Java 版本、数据库连接与 Flyway 首个错误。检查网关目标与回环监听端口是否一致 |
| 首页能开，刷新子路由 404，或 API 返回 HTML | 两个静态根目录、`/assets/` 和 `/api/` 的独立 location、SPA 回退。资源请求应得到 JS/CSS 对应的 Content-Type |
| `ping` 正常，车库 404 或串城 | 对比 `ping.cityCode`、`regions.currentCity.cityCode`、城市启用状态，以及网关的 Host、应用域名映射和浏览器手动城市覆写 |
| 登录后仍 401 / 写请求 403 | 先看 HTTPS 和当前域名的 Cookie，再看登录后的 ping 是否更新 XSRF、下一次写是否带 `X-XSRF-TOKEN`。只有审核操作失败时，再查角色及城市授权 |
| 413 / 私有文件看不到 | 核对 CDN、Nginx、Spring 三层大小限制。凭证每张 10 MB、最多 9 张，实拍图片 10 MB、视频 50 MB。核对服务账号目录权限、任务状态和 `/admin/ops/media` |
| 编辑返回 409 / 运维请求异常 | 按页面提示刷新最新版本并比较后重试。查看 `/admin/ops/events`、审计记录及问题响应中的 `traceId`，记录路径和时间，工单中隐去 Cookie、认领令牌和私有文件 |
