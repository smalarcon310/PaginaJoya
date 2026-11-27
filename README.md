# MAVI ACCESORIOS

Tienda en Next.js para Vercel. Supabase guarda el catálogo y las imágenes;
Firebase Authentication protege el panel propio en `/admin`.

## Preparar el entorno

1. Usa la versión de Node indicada en `.mise.toml` y ejecuta `npm install`.
2. Crea un proyecto Supabase nuevo y ejecuta [`supabase/schema.sql`](./supabase/schema.sql)
   desde el SQL Editor. Esto crea tablas, políticas de lectura pública y el
   bucket público `catalog`; las escrituras quedan reservadas al servidor.
3. En Firebase, habilita Email/Password en Authentication y crea la cuenta
   administradora.
4. Copia [`.env.example`](./.env.example) a `.env.local` y completa las claves
   del proyecto Supabase y Firebase. Obtén el UID de la cuenta administradora y
   colócalo en `ADMIN_FIREBASE_UIDS`.
5. Inicia con `npm run dev`. En Vercel, configura esas mismas variables antes del
   despliegue.

## Imágenes del catálogo

En `/admin`, selecciona una imagen en el formulario de producto o categoría y
espera a que aparezca la vista previa; después guarda el formulario. Se aceptan
JPG, PNG, WebP y AVIF de hasta 8 MB. Las imágenes se suben al bucket público
`catalog` de Supabase; para leer y modificar el catálogo y subir imágenes, el
servidor necesita `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.

## Contenido de la página

En `/admin`, abre **Contenido de la página** para editar los textos, botones,
enlaces e imágenes de las secciones existentes. Guarda los cambios para
publicarlos. Los enlaces de los botones admiten HTTPS o una sección interna,
por ejemplo `#catalogo`. Si se quita una imagen de portada o de colección, se
muestra la imagen de demostración.

Para un proyecto Supabase existente que ya tiene el catálogo, ejecuta
[`supabase/store-content-migration.sql`](./supabase/store-content-migration.sql)
en el SQL Editor. Para proyectos nuevos, `supabase/schema.sql` ya incluye esta
tabla. La migración no modifica los productos, categorías ni contactos.

`SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_CLIENT_EMAIL` y `FIREBASE_PRIVATE_KEY`
son secretos del servidor: no los publiques ni los nombres con prefijo
`NEXT_PUBLIC_`. Los datos anteriores de Figma Cloud no se migran a este proyecto
nuevo.
