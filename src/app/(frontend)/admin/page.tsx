'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { createClient } from '@supabase/supabase-js'
import { getFirebaseAuth } from '@/lib/firebase-client'
import type { CategoryRow, ProductRow, ShopSettingsRow } from '@/lib/catalog-types'
import {
  defaultStoreContent,
  storeContentSections,
  type StoreContent,
  type StoreContentKey,
} from '@/lib/store-content'

type CatalogResponse = {
  products: ProductRow[]
  categories: CategoryRow[]
  settings: ShopSettingsRow | null
}

type ProductDraft = {
  name: string
  slug: string
  description: string
  price: string
  category_id: string
  image_url: string
  availability: ProductRow['availability']
  badge: ProductRow['badge']
  is_demo: boolean
  is_active: boolean
  sort_order: string
}

type CategoryDraft = {
  name: string
  slug: string
  description: string
  image_url: string
  sort_order: string
}

const emptyProduct: ProductDraft = {
  name: '',
  slug: '',
  description: '',
  price: '',
  category_id: '',
  image_url: '',
  availability: 'available',
  badge: null,
  is_demo: false,
  is_active: true,
  sort_order: '0',
}

const emptyCategory: CategoryDraft = {
  name: '',
  slug: '',
  description: '',
  image_url: '',
  sort_order: '0',
}

const emptySettings = {
  whatsapp_number: '',
  instagram_url: '',
  facebook_url: '',
  contact_email: '',
  contact_city: '',
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function responseJSON(response: Response) {
  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.error || 'No se pudo completar la solicitud.')
  }
  return result
}

function ImageUpload({
  label,
  url,
  busy,
  uploading,
  onChange,
  onRemove,
}: {
  label: string
  url: string
  busy: boolean
  uploading: boolean
  onChange: (event: FormEvent<HTMLInputElement>) => void
  onRemove: () => void
}) {
  const id = useId()

  return (
    <div className="rounded-xl border border-dashed border-[#cdbba3] bg-[#faf7f2] p-4">
      <p className="text-sm font-semibold">{label}</p>
      <p id={`${id}-help`} className="mt-1 text-xs leading-5 text-[#766357]">
        JPG, PNG, WebP o AVIF. Máximo 8 MB.
      </p>
      {url && (
        <div className="mt-3 flex items-center gap-4">
          <img
            src={url}
            alt={`Vista previa de ${label.toLowerCase()}`}
            className="h-24 w-24 rounded-lg border border-[#e7dbce] object-cover"
          />
          <button
            type="button"
            disabled={busy}
            onClick={onRemove}
            className="text-sm text-[#8a433b] underline disabled:opacity-50"
          >
            Quitar imagen
          </button>
        </div>
      )}
      <label
        htmlFor={id}
        className={`mt-3 inline-flex rounded-lg border border-[#8b725c] bg-white px-4 py-2 text-sm font-medium ${busy ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-[#f1e9de]'}`}
      >
        {uploading ? 'Subiendo imagen…' : url ? 'Cambiar imagen' : 'Seleccionar imagen'}
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        aria-describedby={`${id}-help`}
        disabled={busy}
        onChange={onChange}
        className="sr-only"
      />
      {url && (
        <p className="mt-2 text-xs text-[#766357]">Guarda el formulario para aplicar la imagen.</p>
      )}
    </div>
  )
}

function ContentEditor({
  busy,
  uploading,
  uploadImage,
}: {
  busy: boolean
  uploading: string | null
  uploadImage: (
    event: FormEvent<HTMLInputElement>,
    target: 'hero' | 'feature',
    onUploaded: (url: string) => void,
  ) => void
}) {
  const [content, setContent] = useState<StoreContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/admin/content', { credentials: 'include' })
      .then(responseJSON)
      .then((data: { content: StoreContent }) => setContent(data.content))
      .catch((error: unknown) =>
        setMessage(error instanceof Error ? error.message : 'No se pudo cargar el contenido.'),
      )
      .finally(() => setLoading(false))
  }, [])

  function update(key: StoreContentKey, value: string) {
    setContent((current) => (current ? { ...current, [key]: value } : current))
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!content) return
    setSaving(true)
    setMessage('')
    try {
      await responseJSON(
        await fetch('/api/admin/content', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(content),
        }),
      )
      setMessage('Contenido guardado. Los cambios ya están disponibles en la tienda.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar el contenido.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      id="contenido-pagina"
      className="mt-8 scroll-mt-6 rounded-2xl border border-[#eaded0] bg-[#fffcf8] p-5 shadow-sm sm:p-6"
    >
      <h2 className="font-serif text-3xl">Contenido de la página</h2>
      <p className="mt-1 text-sm text-[#766357]">
        Edita los textos, imágenes y enlaces de las secciones de la tienda.
      </p>
      {loading && <p className="mt-4 text-sm text-[#766357]">Cargando contenido…</p>}
      {message && (
        <p role="status" className="mt-4 rounded-lg border border-[#cdbba3] bg-white p-3 text-sm">
          {message}
        </p>
      )}
      {content && (
        <form onSubmit={save} className="mt-5 space-y-4">
          <fieldset disabled={busy || saving} className="space-y-4 disabled:opacity-70">
            {storeContentSections.map((section) => (
              <details
                key={section.title}
                className="rounded-xl border border-[#e4d7c8] bg-white p-4"
              >
                <summary className="cursor-pointer font-serif text-2xl">{section.title}</summary>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {section.fields.map((field) =>
                    field.kind === 'image' ? (
                      <div key={field.key} className="sm:col-span-2">
                        <ImageUpload
                          label={field.label}
                          url={content[field.key]}
                          busy={busy || saving}
                          uploading={
                            uploading === (field.key === 'hero_image' ? 'hero' : 'feature')
                          }
                          onChange={(event) =>
                            uploadImage(
                              event,
                              field.key === 'hero_image' ? 'hero' : 'feature',
                              (url) => update(field.key, url),
                            )
                          }
                          onRemove={() => update(field.key, '')}
                        />
                        <p className="mt-1 text-xs text-[#766357]">
                          Si quitas la imagen, se mostrará la imagen de demostración.
                        </p>
                      </div>
                    ) : (
                      <label
                        key={field.key}
                        className={`block text-sm ${field.kind === 'long' ? 'sm:col-span-2' : ''}`}
                      >
                        <span className="mb-1 block font-medium">{field.label}</span>
                        {field.kind === 'long' ? (
                          <textarea
                            maxLength={5000}
                            value={content[field.key]}
                            onChange={(event) => update(field.key, event.target.value)}
                            className="min-h-24 w-full rounded border border-[#cdbba3] px-3 py-2"
                          />
                        ) : (
                          <input
                            maxLength={5000}
                            value={content[field.key]}
                            onChange={(event) => update(field.key, event.target.value)}
                            className="w-full rounded border border-[#cdbba3] px-3 py-2"
                          />
                        )}
                        {field.kind === 'link' && (
                          <span className="mt-1 block text-xs text-[#766357]">
                            Usa un enlace HTTPS o una sección como #catalogo.
                          </span>
                        )}
                      </label>
                    ),
                  )}
                </div>
              </details>
            ))}
            <div className="flex flex-wrap gap-4">
              <button className="rounded-lg bg-[#4a382e] px-5 py-3 text-sm text-white">
                {saving ? 'Guardando…' : 'Guardar contenido'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      '¿Restaurar todos los textos e imágenes de demostración? Guarda el formulario para aplicar el cambio.',
                    )
                  )
                    setContent({ ...defaultStoreContent })
                }}
                className="text-sm underline"
              >
                Restaurar contenido inicial
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  )
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [catalog, setCatalog] = useState<CatalogResponse>({
    products: [],
    categories: [],
    settings: null,
  })
  const [catalogLoaded, setCatalogLoaded] = useState(false)
  const [product, setProduct] = useState<ProductDraft>(emptyProduct)
  const [category, setCategory] = useState<CategoryDraft>(emptyCategory)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const [settings, setSettings] = useState(emptySettings)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'product' | 'category' | 'hero' | 'feature' | null>(
    null,
  )
  const [message, setMessage] = useState('')

  async function loadCatalog() {
    let data: CatalogResponse
    try {
      data = await responseJSON(await fetch('/api/admin/catalog', { credentials: 'include' }))
    } catch (error) {
      setCatalogLoaded(false)
      throw error
    }
    setCatalog({
      products: data.products,
      categories: data.categories,
      settings: data.settings,
    })
    if (data.settings) {
      setSettings({
        whatsapp_number: data.settings.whatsapp_number,
        instagram_url: data.settings.instagram_url,
        facebook_url: data.settings.facebook_url,
        contact_email: data.settings.contact_email,
        contact_city: data.settings.contact_city,
      })
    }
    setCatalogLoaded(true)
  }

  useEffect(() => {
    fetch('/api/admin/session', { credentials: 'include' })
      .then(async (response) => {
        if (response.status === 401) return
        await responseJSON(response)
        setAuthenticated(true)
        await loadCatalog()
      })
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'No se pudo cargar el panel.')
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const auth = getFirebaseAuth()
      const credentials = await signInWithEmailAndPassword(auth, email, password)
      const idToken = await credentials.user.getIdToken()
      await responseJSON(
        await fetch('/api/admin/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ idToken }),
        }),
      )
      await signOut(auth)
      setAuthenticated(true)
      await loadCatalog()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo iniciar sesión.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setBusy(true)
    try {
      await responseJSON(
        await fetch('/api/admin/session', {
          method: 'DELETE',
          credentials: 'include',
        }),
      )
      setAuthenticated(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo cerrar sesión.')
    } finally {
      setBusy(false)
    }
  }

  async function saveRecord(
    resource: 'products' | 'categories' | 'settings',
    record: unknown,
    id?: string | null,
  ) {
    const response = await fetch('/api/admin/catalog', {
      method: id ? 'PUT' : 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource, record, ...(id ? { id } : {}) }),
    })
    await responseJSON(response)
    await loadCatalog()
    setMessage('Cambios guardados.')
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await saveRecord(
        'products',
        {
          ...product,
          price: Number(product.price),
          sort_order: Number(product.sort_order),
          image_url: product.image_url || null,
        },
        editingProductId,
      )
      setProduct(emptyProduct)
      setEditingProductId(null)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar.')
    } finally {
      setBusy(false)
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await saveRecord(
        'categories',
        {
          ...category,
          sort_order: Number(category.sort_order),
          image_url: category.image_url || null,
        },
        editingCategoryId,
      )
      setCategory(emptyCategory)
      setEditingCategoryId(null)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar.')
    } finally {
      setBusy(false)
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await saveRecord('settings', settings)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar.')
    } finally {
      setBusy(false)
    }
  }

  async function uploadImage(
    event: FormEvent<HTMLInputElement>,
    target: 'product' | 'category' | 'hero' | 'feature',
    onUploaded: (url: string) => void,
  ) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setBusy(true)
    setUploading(target)
    setMessage('')
    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: file.type, size: file.size }),
      })
      const result = await responseJSON(response)
      if (
        typeof result.path !== 'string' ||
        typeof result.token !== 'string' ||
        typeof result.url !== 'string' ||
        !result.path ||
        !result.token ||
        !result.url
      ) {
        throw new Error('El servidor no devolvió los datos para subir la imagen.')
      }
      const supabaseURL = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      if (!supabaseURL || !supabaseKey) {
        throw new Error('La conexión con Supabase no está configurada.')
      }
      const supabase = createClient(supabaseURL, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      const { error } = await supabase.storage
        .from('catalog')
        .uploadToSignedUrl(result.path, result.token, file, { contentType: file.type })
      if (error) throw error
      onUploaded(result.url)
      setMessage('Imagen subida. Guarda el formulario para aplicar el cambio.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo subir la imagen.')
    } finally {
      setBusy(false)
      setUploading(null)
      input.value = ''
    }
  }

  async function deleteRecord(resource: 'products' | 'categories', id: string) {
    if (!window.confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) {
      return
    }
    setBusy(true)
    try {
      await responseJSON(
        await fetch('/api/admin/catalog', {
          method: 'DELETE',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource, id }),
        }),
      )
      await loadCatalog()
      setMessage('Registro eliminado.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo eliminar.')
    } finally {
      setBusy(false)
    }
  }

  function editProduct(item: ProductRow) {
    setEditingProductId(item.id)
    setProduct({
      name: item.name,
      slug: item.slug,
      description: item.description,
      price: String(item.price),
      category_id: item.category_id,
      image_url: item.image_url ?? '',
      availability: item.availability,
      badge: item.badge,
      is_demo: item.is_demo,
      is_active: item.is_active,
      sort_order: String(item.sort_order),
    })
    document.getElementById('formulario-producto')?.scrollIntoView({ block: 'start' })
  }

  function editCategory(item: CategoryRow) {
    setEditingCategoryId(item.id)
    setCategory({
      name: item.name,
      slug: item.slug,
      description: item.description,
      image_url: item.image_url ?? '',
      sort_order: String(item.sort_order),
    })
    document.getElementById('formulario-categoria')?.scrollIntoView({ block: 'start' })
  }

  if (loading) {
    return <main className="mx-auto max-w-5xl px-6 py-24">Cargando panel…</main>
  }

  if (!authenticated) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
        <a href="/" className="text-sm underline">
          Volver a la tienda
        </a>
        <h1 className="mt-8 font-serif text-4xl">Administrar MAVI</h1>
        <p className="mt-2 text-sm text-[#766357]">
          Inicia sesión con una cuenta autorizada de Firebase.
        </p>
        <form onSubmit={handleLogin} className="mt-8 space-y-4">
          <label className="block text-sm">
            Correo
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full border border-[#cdbba3] bg-white px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full border border-[#cdbba3] bg-white px-3 py-2"
            />
          </label>
          <button
            disabled={busy}
            className="w-full bg-[#4a382e] px-4 py-3 text-sm text-white disabled:opacity-60"
          >
            {busy ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
        </form>
        {message && (
          <p role="alert" className="mt-4 text-sm text-red-800">
            {message}
          </p>
        )}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dfd0bf] pb-7">
        <div>
          <a href="/" className="text-xs uppercase tracking-widest text-[#98784e] hover:underline">
            ← Volver a la tienda
          </a>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl">Panel de administración</h1>
          <p className="mt-2 text-sm text-[#766357]">Gestiona el catálogo y los datos de MAVI.</p>
        </div>
        <button
          onClick={handleLogout}
          disabled={busy}
          className="rounded-lg border border-[#8b725c] px-4 py-2 text-sm hover:bg-white disabled:opacity-50"
        >
          Cerrar sesión
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="sticky top-3 z-10 mt-5 rounded-lg border border-[#cdbba3] bg-white p-4 text-sm shadow-md"
        >
          {message}
        </p>
      )}
      <nav aria-label="Secciones del panel" className="mt-6 flex flex-wrap gap-2 text-sm">
        <a href="#productos" className="rounded-full bg-[#4a382e] px-4 py-2 text-white">
          Productos
        </a>
        <a
          href="#categorias"
          className="rounded-full border border-[#cdbba3] bg-white px-4 py-2 hover:bg-[#f1e9de]"
        >
          Categorías
        </a>
        <a
          href="#datos-tienda"
          className="rounded-full border border-[#cdbba3] bg-white px-4 py-2 hover:bg-[#f1e9de]"
        >
          Datos de la tienda
        </a>
        <a
          href="#contenido-pagina"
          className="rounded-full border border-[#cdbba3] bg-white px-4 py-2 hover:bg-[#f1e9de]"
        >
          Contenido de la página
        </a>
      </nav>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#eaded0] bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-[#98784e]">Productos</p>
          <p className="mt-1 font-serif text-3xl">
            {catalogLoaded ? catalog.products.length : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-[#eaded0] bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-[#98784e]">Categorías</p>
          <p className="mt-1 font-serif text-3xl">
            {catalogLoaded ? catalog.categories.length : '—'}
          </p>
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section
          id="productos"
          className="scroll-mt-6 rounded-2xl border border-[#eaded0] bg-[#fffcf8] p-5 shadow-sm sm:p-6"
        >
          <h2 className="font-serif text-3xl">Productos</h2>
          <p className="mt-1 text-sm text-[#766357]">
            Administra las piezas que aparecen en tu tienda.
          </p>
          <div className="mt-4 space-y-2">
            {catalogLoaded &&
              catalog.products.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#eaded0] bg-white p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#f1e9de] text-xl text-[#a88d6c]"
                      >
                        ◇
                      </span>
                    )}
                    <div className="min-w-0">
                      <p>{item.name}</p>
                      <p className="text-xs text-[#766357]">
                        ${Number(item.price).toLocaleString('es-CO')}
                      </p>
                      <p className="text-xs text-[#766357]">
                        {item.is_active ? 'Visible' : 'Oculto'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <button
                      disabled={busy}
                      onClick={() => editProduct(item)}
                      className="underline disabled:opacity-50"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => deleteRecord('products', item.id)}
                      disabled={busy}
                      className="text-red-800 underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            {catalogLoaded && !catalog.products.length && (
              <p className="text-sm text-[#766357]">Aún no hay productos.</p>
            )}
          </div>

          <form
            id="formulario-producto"
            onSubmit={saveProduct}
            className="mt-6 scroll-mt-6 space-y-3 rounded-xl border border-[#e4d7c8] bg-white p-5"
          >
            <fieldset disabled={!catalogLoaded || busy} className="space-y-3 disabled:opacity-70">
              <h3 className="font-serif text-2xl">
                {editingProductId ? 'Editar producto' : 'Nuevo producto'}
              </h3>
              <input
                required
                aria-label="Nombre del producto"
                placeholder="Nombre"
                value={product.name}
                onChange={(event) =>
                  setProduct({
                    ...product,
                    name: event.target.value,
                    slug: editingProductId ? product.slug : slugify(event.target.value),
                  })
                }
                className="w-full border px-3 py-2"
              />
              <input
                required
                aria-label="Identificador del producto"
                placeholder="Slug (ej. aretes-dorados)"
                value={product.slug}
                onChange={(event) => setProduct({ ...product, slug: slugify(event.target.value) })}
                className="w-full border px-3 py-2"
              />
              <textarea
                required
                aria-label="Descripción del producto"
                placeholder="Descripción"
                value={product.description}
                onChange={(event) => setProduct({ ...product, description: event.target.value })}
                className="min-h-24 w-full border px-3 py-2"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  aria-label="Precio en pesos colombianos"
                  placeholder="Precio en COP"
                  value={product.price}
                  onChange={(event) => setProduct({ ...product, price: event.target.value })}
                  className="w-full border px-3 py-2"
                />
                <select
                  required
                  aria-label="Categoría del producto"
                  value={product.category_id}
                  onChange={(event) => setProduct({ ...product, category_id: event.target.value })}
                  className="w-full border px-3 py-2"
                >
                  <option value="">Selecciona categoría</option>
                  {catalogLoaded &&
                    catalog.categories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </div>
              <ImageUpload
                label="Imagen del producto"
                url={product.image_url}
                busy={busy}
                uploading={uploading === 'product'}
                onChange={(event) =>
                  uploadImage(event, 'product', (url) =>
                    setProduct((current) => ({ ...current, image_url: url })),
                  )
                }
                onRemove={() => setProduct((current) => ({ ...current, image_url: '' }))}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  aria-label="Disponibilidad"
                  value={product.availability}
                  onChange={(event) =>
                    setProduct({
                      ...product,
                      availability: event.target.value as ProductDraft['availability'],
                    })
                  }
                  className="w-full border px-3 py-2"
                >
                  <option value="available">Disponible</option>
                  <option value="low">Últimas unidades</option>
                  <option value="sold-out">Agotado</option>
                </select>
                <select
                  aria-label="Distintivo"
                  value={product.badge ?? ''}
                  onChange={(event) =>
                    setProduct({
                      ...product,
                      badge: (event.target.value || null) as ProductDraft['badge'],
                    })
                  }
                  className="w-full border px-3 py-2"
                >
                  <option value="">Sin distintivo</option>
                  <option value="new">Nuevo</option>
                  <option value="featured">Destacado</option>
                  <option value="sale">Oferta</option>
                  <option value="bestseller">Más vendido</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={product.is_active}
                  onChange={(event) => setProduct({ ...product, is_active: event.target.checked })}
                />
                Visible en la tienda
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={product.is_demo}
                  onChange={(event) => setProduct({ ...product, is_demo: event.target.checked })}
                />
                Marcar como producto de demostración
              </label>
              <label className="block text-sm">
                Orden de aparición
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={product.sort_order}
                  onChange={(event) => setProduct({ ...product, sort_order: event.target.value })}
                  className="mt-1 w-full border px-3 py-2"
                />
              </label>
              <div className="flex gap-3">
                <button
                  disabled={busy || !catalog.categories.length}
                  className="bg-[#4a382e] px-5 py-3 text-sm text-white disabled:opacity-50"
                >
                  {busy ? 'Guardando…' : 'Guardar producto'}
                </button>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductId(null)
                      setProduct(emptyProduct)
                    }}
                    className="text-sm underline"
                  >
                    Cancelar
                  </button>
                )}
              </div>
              {catalogLoaded && !catalog.categories.length && (
                <p className="text-xs text-red-800">
                  Crea una categoría antes de guardar productos.
                </p>
              )}
            </fieldset>
          </form>
        </section>

        <div className="space-y-10">
          <section
            id="categorias"
            className="scroll-mt-6 rounded-2xl border border-[#eaded0] bg-[#fffcf8] p-5 shadow-sm sm:p-6"
          >
            <h2 className="font-serif text-3xl">Categorías</h2>
            <p className="mt-1 text-sm text-[#766357]">Organiza tus productos por colección.</p>
            <div className="mt-4 space-y-2">
              {catalog.categories.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#eaded0] bg-white p-3"
                >
                  <div className="flex items-center gap-3">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt=""
                        className="h-14 w-14 rounded-lg object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#f1e9de] text-xl text-[#a88d6c]"
                      >
                        ◇
                      </span>
                    )}
                    <p>{item.name}</p>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <button
                      disabled={busy}
                      onClick={() => editCategory(item)}
                      className="underline disabled:opacity-50"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => deleteRecord('categories', item.id)}
                      disabled={busy}
                      className="text-red-800 underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
              {catalogLoaded && !catalog.categories.length && (
                <p className="text-sm text-[#766357]">Aún no hay categorías.</p>
              )}
            </div>
            <form
              id="formulario-categoria"
              onSubmit={saveCategory}
              className="mt-6 scroll-mt-6 space-y-3 rounded-xl border border-[#e4d7c8] bg-white p-5"
            >
              <fieldset disabled={!catalogLoaded || busy} className="space-y-3 disabled:opacity-70">
                <h3 className="font-serif text-2xl">
                  {editingCategoryId ? 'Editar categoría' : 'Nueva categoría'}
                </h3>
                <input
                  required
                  aria-label="Nombre de la categoría"
                  placeholder="Nombre"
                  value={category.name}
                  onChange={(event) =>
                    setCategory({
                      ...category,
                      name: event.target.value,
                      slug: editingCategoryId ? category.slug : slugify(event.target.value),
                    })
                  }
                  className="w-full border px-3 py-2"
                />
                <input
                  required
                  aria-label="Identificador de la categoría"
                  placeholder="Slug"
                  value={category.slug}
                  onChange={(event) =>
                    setCategory({ ...category, slug: slugify(event.target.value) })
                  }
                  className="w-full border px-3 py-2"
                />
                <textarea
                  aria-label="Descripción de la categoría"
                  placeholder="Descripción"
                  value={category.description}
                  onChange={(event) =>
                    setCategory({ ...category, description: event.target.value })
                  }
                  className="min-h-20 w-full border px-3 py-2"
                />
                <ImageUpload
                  label="Imagen de la categoría"
                  url={category.image_url}
                  busy={busy}
                  uploading={uploading === 'category'}
                  onChange={(event) =>
                    uploadImage(event, 'category', (url) =>
                      setCategory((current) => ({ ...current, image_url: url })),
                    )
                  }
                  onRemove={() => setCategory((current) => ({ ...current, image_url: '' }))}
                />
                <label className="block text-sm">
                  Orden de aparición
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={category.sort_order}
                    onChange={(event) =>
                      setCategory({ ...category, sort_order: event.target.value })
                    }
                    className="mt-1 w-full border px-3 py-2"
                  />
                </label>
                <div className="flex gap-3">
                  <button disabled={busy} className="bg-[#4a382e] px-5 py-3 text-sm text-white">
                    {busy ? 'Guardando…' : 'Guardar categoría'}
                  </button>
                  {editingCategoryId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(null)
                        setCategory(emptyCategory)
                      }}
                      className="text-sm underline"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          </section>

          <section
            id="datos-tienda"
            className="scroll-mt-6 rounded-2xl border border-[#eaded0] bg-[#fffcf8] p-5 shadow-sm sm:p-6"
          >
            <h2 className="font-serif text-3xl">Datos de la tienda</h2>
            <p className="mt-1 text-sm text-[#766357]">
              Actualiza los medios de contacto de tus clientes.
            </p>
            <form
              onSubmit={saveSettings}
              className="mt-4 space-y-3 rounded-xl border border-[#e4d7c8] bg-white p-5"
            >
              <fieldset disabled={!catalogLoaded || busy} className="space-y-3 disabled:opacity-70">
                <input
                  aria-label="Número de WhatsApp"
                  placeholder="WhatsApp (código país + número)"
                  value={settings.whatsapp_number}
                  onChange={(event) =>
                    setSettings({ ...settings, whatsapp_number: event.target.value })
                  }
                  className="w-full border px-3 py-2"
                />
                <input
                  type="url"
                  aria-label="URL de Instagram"
                  placeholder="URL de Instagram"
                  value={settings.instagram_url}
                  onChange={(event) =>
                    setSettings({ ...settings, instagram_url: event.target.value })
                  }
                  className="w-full border px-3 py-2"
                />
                <input
                  type="url"
                  aria-label="URL de Facebook"
                  placeholder="URL de Facebook"
                  value={settings.facebook_url}
                  onChange={(event) =>
                    setSettings({ ...settings, facebook_url: event.target.value })
                  }
                  className="w-full border px-3 py-2"
                />
                <input
                  type="email"
                  aria-label="Correo de contacto"
                  placeholder="Correo de contacto"
                  value={settings.contact_email}
                  onChange={(event) =>
                    setSettings({ ...settings, contact_email: event.target.value })
                  }
                  className="w-full border px-3 py-2"
                />
                <input
                  aria-label="Ciudad"
                  placeholder="Ciudad"
                  value={settings.contact_city}
                  onChange={(event) =>
                    setSettings({ ...settings, contact_city: event.target.value })
                  }
                  className="w-full border px-3 py-2"
                />
                <button disabled={busy} className="bg-[#4a382e] px-5 py-3 text-sm text-white">
                  Guardar configuración
                </button>
              </fieldset>
            </form>
          </section>
        </div>
      </div>
      <ContentEditor busy={busy} uploading={uploading} uploadImage={uploadImage} />
    </main>
  )
}
