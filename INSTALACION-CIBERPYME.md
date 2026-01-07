

composer create-project laravel/laravel ciberpyme
cd /ciberpyme

composer install
npm install

composer require inertiajs/inertia-laravel
composer require openai-php/client
composer require barryvdh/laravel-dompdf
composer require spatie/browsershot


# Instalar dependencias de frontend
npm i -D vite@^7 laravel-vite-plugin@^2 @vitejs/plugin-react-swc@^3
npm install @inertiajs/react react react-dom @vitejs/plugin-react
npm install -D typescript @types/react @types/react-dom
npm install bootstrap bootstrap-icons jspdf html2canvas
npm i react-qr-code
npm i ziggy-js
npm install lucide-react

# Para renderizar el informe en Markdown
npm i marked
# (Si no tienes axios en el proyecto)
npm i axios
npm i react-to-print
npm i html2pdf.js
npm i sweetalert2

cp .env.example .env

#Abrir .env y pegar este contenido (Modificar por tu contraseĆ±a de mysql)

APP_NAME=CiberPyme
APP_ENV=local
APP_KEY=base64:MEk40SCRLwnqh3IQyXdMfzdhcoisXabZ+pT0qrjI9s8=
APP_DEBUG=true
APP_URL=http://localhost

APP_LOCALE=es
APP_FALLBACK_LOCALE=es
APP_FAKER_LOCALE=es_CL
APP_TIMEZONE=America/Santiago
APP_MAINTENANCE_DRIVER=file
# APP_MAINTENANCE_STORE=database

PHP_CLI_SERVER_WORKERS=4

BCRYPT_ROUNDS=12

LOG_CHANNEL=stack
LOG_STACK=single
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=debug

#DB_CONNECTION=sqlite
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=questionnaire
DB_USERNAME=root
DB_PASSWORD=

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
SESSION_PATH=/
SESSION_DOMAIN=null

BROADCAST_CONNECTION=log
FILESYSTEM_DISK=local
QUEUE_CONNECTION=database

CACHE_STORE=database
# CACHE_PREFIX=

MEMCACHED_HOST=127.0.0.1

REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379

MAIL_MAILER=log
MAIL_SCHEME=null
MAIL_HOST=127.0.0.1
MAIL_PORT=2525
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_FROM_ADDRESS="hello@example.com"
MAIL_FROM_NAME="${APP_NAME}"

AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=us-east-1
AWS_BUCKET=
AWS_USE_PATH_STYLE_ENDPOINT=false

VITE_APP_NAME="${APP_NAME}"

OPENAI_API_KEY=coloca_tu_api_key_aqui
OPENAI_MODEL=gpt-4o-mini



#Genera token y base de datos
php artisan key:generate

php artisan migrate
php artisan db:seed



# Terminal 1 - Backend Laravel
php artisan serve

# Terminal 2 - Frontend React
npm run dev

# CUIDADO: Esto borra todos los datos
php artisan migrate:fresh --seed


#Ese comando levanta el worker de colas de Laravel para que procese los jobs en segundo plano, se levanta en una consola aparte
php artisan queue:work --queue=default -v

# Limpiar todo
php artisan cache:clear
php artisan config:clear
php artisan route:clear
php artisan view:clear
composer dump-autoload