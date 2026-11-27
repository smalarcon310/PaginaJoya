import Storefront, { type StoreCategory, type StoreProduct, type StoreSettings } from './storefront'
import { getPublicSupabaseClient, hasPublicSupabaseConfig } from '@/lib/supabase'
import { defaultStoreContent } from '@/lib/store-content'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  if (!hasPublicSupabaseConfig()) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
        <p className="eyebrow">MAVI ACCESORIOS</p>
        <h1 className="section-title">Conecta tu catálogo</h1>
        <p role="alert" className="mt-6 leading-7 text-[#68564a]">
          Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY siguiendo el
          archivo .env.example y ejecuta supabase/schema.sql en tu proyecto Supabase.
        </p>
      </main>
    )
  }

  const supabase = getPublicSupabaseClient()
  const [productsResult, categoriesResult, settingsResult, contentResult] = await Promise.all([
    supabase.from('products').select('*').eq('is_active', true).order('sort_order').limit(100),
    supabase.from('categories').select('*').order('sort_order').limit(50),
    supabase.from('shop_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('store_content').select('content').eq('id', 1).maybeSingle(),
  ])

  const missingTableError = [
    productsResult.error,
    categoriesResult.error,
    settingsResult.error,
  ].find((error) => error?.code === 'PGRST205')

  if (missingTableError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
        <p className="eyebrow">MAVI ACCESORIOS</p>
        <h1 className="section-title">Prepara tu catálogo</h1>
        <p role="alert" className="mt-6 leading-7 text-[#68564a]">
          Supabase está conectado, pero todavía no encuentra las tablas de la tienda. Ejecuta
          supabase/schema.sql en el SQL Editor de tu proyecto y vuelve a cargar esta página.
        </p>
      </main>
    )
  }

  if (productsResult.error) {
    throw new Error(`Could not load products: ${productsResult.error.message}`)
  }
  if (categoriesResult.error) {
    throw new Error(`Could not load categories: ${categoriesResult.error.message}`)
  }
  if (settingsResult.error) {
    throw new Error(`Could not load shop settings: ${settingsResult.error.message}`)
  }
  if (contentResult.error && contentResult.error.code !== 'PGRST205') {
    throw new Error(`Could not load store content: ${contentResult.error.message}`)
  }
  if (contentResult.error) {
    console.warn('Store content migration has not been applied:', contentResult.error.message)
  }

  const categoryById = new Map(
    (categoriesResult.data ?? []).map((category) => [category.id, category]),
  )

  const categories: StoreCategory[] = (categoriesResult.data ?? []).map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image_url,
  }))

  const products: StoreProduct[] = (productsResult.data ?? []).map((product) => {
    const category = categoryById.get(product.category_id)
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: Number(product.price),
      category: category?.name ?? 'Sin categoría',
      categorySlug: category?.slug ?? '',
      image: product.image_url,
      availability: product.availability,
      badge: product.badge,
      isDemo: product.is_demo,
    }
  })

  const settings = settingsResult.data
  const storeSettings: StoreSettings = {
    whatsappNumber: settings?.whatsapp_number ?? '',
    instagramUrl: settings?.instagram_url ?? '',
    facebookUrl: settings?.facebook_url ?? '',
    contactEmail: settings?.contact_email ?? '',
    contactCity: settings?.contact_city ?? '',
  }

  const content = { ...defaultStoreContent, ...contentResult.data?.content }
  return (
    <Storefront
      products={products}
      categories={categories}
      settings={storeSettings}
      content={content}
    />
  )
}
