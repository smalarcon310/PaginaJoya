'use client'

import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import type { StoreContent } from '@/lib/store-content'

export type StoreCategory = {
  id: string
  name: string
  slug: string
  description: string
  image: string | null
}

export type StoreProduct = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  category: string
  categorySlug: string
  image: string | null
  availability: 'available' | 'low' | 'sold-out'
  badge: 'new' | 'featured' | 'sale' | 'bestseller' | null
  isDemo: boolean
}

export type StoreSettings = {
  whatsappNumber: string
  instagramUrl: string
  facebookUrl: string
  contactEmail: string
  contactCity: string
}

type CartLine = StoreProduct & { quantity: number }

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

function Icon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    bag: <><path d="M6 8h12l1 13H5L6 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14" /></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
    whatsapp: <><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z" /><path d="M9 8c.5 3 2 4.5 5 5" /></>,
  }
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function ProductImage({ product, className = '' }: { product: StoreProduct; className?: string }) {
  return product.image ? (
    <Image src={product.image} alt={product.name} fill sizes="(max-width: 768px) 80vw, 30vw" className={`object-cover ${className}`} />
  ) : (
    <div className="absolute inset-0 grid place-items-center bg-[#eee4d6] text-xs tracking-[.2em] text-[#846f5d]">FOTO PENDIENTE</div>
  )
}

export default function Storefront({
  products,
  categories,
  settings,
  content,
}: {
  products: StoreProduct[]
  categories: StoreCategory[]
  settings: StoreSettings
  content: StoreContent
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [selected, setSelected] = useState<StoreProduct | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [availability, setAvailability] = useState('all')
  const [price, setPrice] = useState('all')
  const [cart, setCart] = useState<CartLine[]>([])
  const [toast, setToast] = useState('')

  useEffect(() => {
    const stored = window.localStorage.getItem('mavi-cart')
    if (stored) setCart(JSON.parse(stored))
  }, [])
  useEffect(() => {
    window.localStorage.setItem('mavi-cart', JSON.stringify(cart))
  }, [cart])

  const add = (product: StoreProduct, quantity = 1) => {
    if (product.availability === 'sold-out') return
    setCart((lines) => {
      const found = lines.find((line) => line.id === product.id)
      return found
        ? lines.map((line) => line.id === product.id ? { ...line, quantity: line.quantity + quantity } : line)
        : [...lines, { ...product, quantity }]
    })
    setToast(`${product.name} se agregó a tu selección`)
    window.setTimeout(() => setToast(''), 2600)
  }

  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase())
    const matchesCategory = category === 'all' || product.categorySlug === category
    const matchesAvailability = availability === 'all' || product.availability === availability
    const matchesPrice = price === 'all' || (price === 'under60' ? product.price < 60000 : product.price >= 60000)
    return matchesQuery && matchesCategory && matchesAvailability && matchesPrice
  }), [products, query, category, availability, price])

  const totalItems = cart.reduce((sum, line) => sum + line.quantity, 0)
  const total = cart.reduce((sum, line) => sum + line.price * line.quantity, 0)

  const checkout = () => {
    if (!settings.whatsappNumber) {
      setToast('Configura el número de WhatsApp en el panel administrativo')
      window.setTimeout(() => setToast(''), 3500)
      return
    }
    const detail = cart.map((line) => `• ${line.name}\n  ${line.quantity} × ${money.format(line.price)} = ${money.format(line.quantity * line.price)}`).join('\n\n')
    const message = `Hola MAVI ACCESORIOS, quiero realizar este pedido:\n\n${detail}\n\nTOTAL: ${money.format(total)}\n\nQuedo atenta para coordinar disponibilidad y entrega.`
    window.open(`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  const categoryFallbacks = ['/demo/mavi-earrings.png', '/demo/mavi-necklaces.png', '/demo/mavi-necklaces.png', '/demo/mavi-hero.png', '/demo/mavi-hero.png']

  return (
    <main className="overflow-hidden bg-[#f9f5ee] text-[#4a382e]">
      {toast && <div role="status" className="fixed left-1/2 top-24 z-[80] -translate-x-1/2 rounded-full bg-[#4a382e] px-5 py-3 text-sm text-white shadow-xl">{toast}</div>}

      <div className="bg-[#4a382e] px-4 py-2 text-center text-[10px] uppercase tracking-[.22em] text-[#f8efe3]">{content.announcement}</div>
      <header className="sticky top-0 z-50 border-b border-[#d8c4a5]/50 bg-[#fbf8f2]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-5 lg:px-10">
          <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden" aria-label="Abrir menú"><Icon name={menuOpen ? 'close' : 'menu'} /></button>
          <a href="#" className="text-center leading-none">
            <span className="block font-serif text-[28px] tracking-[.18em]">{content.brand_name}</span>
            <span className="block text-[8px] tracking-[.46em] text-[#9b7b4f]">{content.brand_subtitle}</span>
          </a>
          <nav className={`${menuOpen ? 'flex' : 'hidden'} absolute left-0 right-0 top-20 flex-col gap-6 border-b border-[#d8c4a5] bg-[#fbf8f2] p-8 text-sm lg:static lg:flex lg:flex-row lg:border-0 lg:bg-transparent lg:p-0`}>
            <a href="#" onClick={() => setMenuOpen(false)}>{content.nav_home}</a>
            <a href="#catalogo" onClick={() => setMenuOpen(false)}>{content.nav_catalog}</a>
            <a href="#colecciones" onClick={() => setMenuOpen(false)}>{content.nav_categories}</a>
            <a href="#nosotros" onClick={() => setMenuOpen(false)}>{content.nav_about}</a>
          </nav>
          <div className="flex items-center gap-4">
            <a href="#catalogo" aria-label="Buscar"><Icon name="search" /></a>
            <button onClick={() => setCartOpen(true)} className="relative" aria-label="Abrir carrito">
              <Icon name="bag" />
              {totalItems > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-[#b79460] px-1 text-[10px] text-white">{totalItems}</span>}
            </button>
          </div>
        </div>
      </header>

      <section className="relative min-h-[760px] lg:min-h-[800px]">
        <Image src={content.hero_image || '/demo/mavi-hero.png'} alt={content.hero_image_alt} fill priority unoptimized={!content.hero_image} sizes="100vw" className="object-cover object-[62%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f5ead8]/95 via-[#f5ead8]/60 to-transparent" />
        <div className="relative mx-auto flex min-h-[760px] max-w-[1400px] items-center px-6 py-24 lg:min-h-[800px] lg:px-12">
          <div className="max-w-xl">
            <p className="mb-6 text-xs uppercase tracking-[.3em] text-[#8f7046]">{content.hero_eyebrow}</p>
            <h1 className="font-serif text-6xl leading-[.95] tracking-tight sm:text-7xl lg:text-[92px]">{content.hero_title}<br /><em className="font-normal text-[#9a7546]">{content.hero_highlight}</em></h1>
            <p className="mt-8 max-w-md text-base leading-7 text-[#68564a]">{content.hero_description}</p>
            <a href={content.hero_link} className="mt-10 inline-flex items-center gap-4 bg-[#4a382e] px-7 py-4 text-xs uppercase tracking-[.18em] text-white transition hover:bg-[#7d624d]">{content.hero_button} <Icon name="arrow" /></a>
          </div>
        </div>
        <span className="absolute bottom-6 right-8 text-[10px] uppercase tracking-[.18em] text-[#6b5748]">{content.hero_caption}</span>
      </section>

      <section id="colecciones" className="mx-auto max-w-[1400px] px-5 py-24 lg:px-10 lg:py-32">
        <div className="mb-12 flex items-end justify-between">
          <div><p className="eyebrow">{content.categories_eyebrow}</p><h2 className="section-title">{content.categories_title}</h2></div>
          <a href="#catalogo" className="hidden border-b border-[#96754a] pb-1 text-xs uppercase tracking-[.15em] md:block">{content.categories_button}</a>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {(categories.length ? categories : [
            { id: '1', name: 'Aretes', slug: 'aretes', description: '', image: null },
            { id: '2', name: 'Collares', slug: 'collares', description: '', image: null },
            { id: '3', name: 'Pulseras', slug: 'pulseras', description: '', image: null },
            { id: '4', name: 'Sets y combos', slug: 'sets', description: '', image: null },
            { id: '5', name: 'Especiales', slug: 'especiales', description: '', image: null },
          ]).map((item, index) => (
            <button key={item.id} onClick={() => { setCategory(item.slug); document.querySelector('#catalogo')?.scrollIntoView({ behavior: 'smooth' }) }} className="group text-left">
              <div className="relative aspect-[3/4] overflow-hidden bg-[#eee4d6]">
                <Image src={item.image || categoryFallbacks[index % categoryFallbacks.length]} alt={`Categoría ${item.name}`} fill unoptimized={!item.image} sizes="20vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                <span className="absolute bottom-4 left-4 font-serif text-xl text-white">{item.name}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section id="catalogo" className="bg-[#f0e7da] px-5 py-24 lg:px-10 lg:py-32">
        <div className="mx-auto max-w-[1400px]">
          <div className="text-center"><p className="eyebrow">{content.catalog_eyebrow}</p><h2 className="section-title">{content.catalog_title}</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#786659]">{content.catalog_description}</p></div>
          <div className="my-12 grid gap-3 border-y border-[#cdbb9f] py-5 md:grid-cols-4">
            <label className="flex items-center gap-3 border-b border-[#cdbb9f] px-2 py-3 md:border-b-0 md:border-r"><Icon name="search" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre" className="w-full bg-transparent text-sm outline-none placeholder:text-[#8c7b6f]" /></label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent px-3 text-sm outline-none"><option value="all">Todas las categorías</option>{categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select>
            <select value={price} onChange={(e) => setPrice(e.target.value)} className="bg-transparent px-3 text-sm outline-none"><option value="all">Todos los precios</option><option value="under60">Menos de $60.000</option><option value="over60">$60.000 o más</option></select>
            <select value={availability} onChange={(e) => setAvailability(e.target.value)} className="bg-transparent px-3 text-sm outline-none"><option value="all">Toda disponibilidad</option><option value="available">Disponible</option><option value="low">Últimas unidades</option><option value="sold-out">Agotado</option></select>
          </div>
          {filtered.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
            {filtered.map((product) => <article key={product.id} className="group">
              <div className="relative aspect-[4/5] overflow-hidden bg-[#e8dccb]">
                <ProductImage product={product} className="transition duration-700 group-hover:scale-105" />
                {product.badge && <span className="absolute left-3 top-3 bg-[#fbf8f2] px-3 py-1 text-[9px] uppercase tracking-[.15em]">{({new:'Nuevo',featured:'Destacado',sale:'Oferta',bestseller:'Más vendido'} as Record<string,string>)[product.badge]}</span>}
                {product.isDemo && <span className="absolute bottom-3 left-3 bg-[#4a382e]/80 px-2 py-1 text-[8px] uppercase tracking-[.14em] text-white">Demo</span>}
                <button onClick={() => add(product)} disabled={product.availability === 'sold-out'} className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-[#fbf8f2] opacity-100 shadow-lg transition hover:bg-[#4a382e] hover:text-white disabled:opacity-40 lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100" aria-label={`Agregar ${product.name}`}><Icon name="plus" /></button>
              </div>
              <div className="pt-4"><p className="text-[9px] uppercase tracking-[.18em] text-[#9b7b4f]">{product.category}</p><h3 className="mt-1 font-serif text-xl">{product.name}</h3><div className="mt-2 flex items-center justify-between"><span className="text-sm">{money.format(product.price)}</span><button onClick={() => setSelected(product)} className="text-[10px] uppercase tracking-[.12em] underline underline-offset-4">Ver detalles</button></div></div>
            </article>)}
          </div> : <div className="py-20 text-center"><p className="font-serif text-2xl">No encontramos piezas con esos filtros.</p><button onClick={() => { setQuery(''); setCategory('all'); setAvailability('all'); setPrice('all') }} className="mt-5 text-xs uppercase tracking-[.14em] underline">Limpiar filtros</button></div>}
        </div>
      </section>

      <section className="grid bg-[#4a382e] text-[#f6ede1] lg:grid-cols-2">
        <div className="relative min-h-[520px]"><Image src={content.feature_image || '/demo/mavi-necklaces.png'} alt={content.feature_image_alt} fill unoptimized={!content.feature_image} sizes="50vw" className="object-cover" /></div>
        <div className="flex items-center px-8 py-20 lg:px-20">
          <div><p className="mb-5 text-xs uppercase tracking-[.25em] text-[#d0ad77]">{content.feature_eyebrow}</p><h2 className="font-serif text-5xl leading-tight lg:text-6xl">{content.feature_title}</h2><p className="mt-6 max-w-lg leading-7 text-[#ddcfc2]">{content.feature_description}</p><a href={content.feature_link} onClick={() => { if (content.feature_link === '#catalogo') setCategory('all') }} className="mt-9 inline-flex items-center gap-4 border-b border-[#d0ad77] pb-2 text-xs uppercase tracking-[.16em]">{content.feature_button} <Icon name="arrow" /></a></div>
        </div>
      </section>

      <section id="nosotros" className="mx-auto grid max-w-[1200px] gap-14 px-6 py-28 lg:grid-cols-[1fr_1.2fr] lg:py-36">
        <div><p className="eyebrow">{content.about_eyebrow}</p><h2 className="section-title">{content.about_title}</h2></div>
        <div className="space-y-5 text-lg leading-8 text-[#6f5c4f]"><p>{content.about_paragraph_1}</p><p>{content.about_paragraph_2}</p><p className="font-serif text-2xl italic text-[#9a7546]">{content.about_signature}</p></div>
      </section>

      <footer className="border-t border-[#d6c6b0] bg-[#eee3d4] px-6 py-16">
        <div className="mx-auto grid max-w-[1400px] gap-12 md:grid-cols-4">
          <div><span className="font-serif text-3xl tracking-[.15em]">{content.brand_name}</span><p className="mt-4 max-w-xs text-sm leading-6">{content.footer_description}</p></div>
          <div><h3 className="footer-title">{content.footer_categories}</h3><div className="mt-4 flex flex-col gap-2 text-sm">{categories.slice(0,5).map((item) => <a key={item.id} href="#catalogo">{item.name}</a>)}</div></div>
          <div><h3 className="footer-title">{content.footer_contact}</h3><div className="mt-4 space-y-2 text-sm"><p>{settings.contactCity || 'Ciudad por configurar'}</p><p>{settings.contactEmail || 'Correo por configurar'}</p><a href="/admin" className="block underline underline-offset-4">Administrar tienda</a></div></div>
          <div><h3 className="footer-title">{content.footer_social}</h3><button onClick={checkout} className="mt-4 inline-flex items-center gap-3 bg-[#4a382e] px-5 py-3 text-xs uppercase tracking-[.14em] text-white"><Icon name="whatsapp" /> WhatsApp</button><div className="mt-5 flex gap-4 text-xs underline">{settings.instagramUrl && <a href={settings.instagramUrl}>Instagram</a>}{settings.facebookUrl && <a href={settings.facebookUrl}>Facebook</a>}</div></div>
        </div>
        <div className="mx-auto mt-14 max-w-[1400px] border-t border-[#cdbba3] pt-6 text-[10px] uppercase tracking-[.14em] text-[#7f6c5d]">{content.footer_note}</div>
      </footer>

      {selected && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/35 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null) }}>
        <div className="grid max-h-[92vh] w-full max-w-4xl overflow-auto bg-[#fbf8f2] shadow-2xl md:grid-cols-2">
          <div className="relative min-h-[420px] bg-[#e8dccb]"><ProductImage product={selected} /></div>
          <div className="relative flex flex-col justify-center p-8 lg:p-12"><button onClick={() => setSelected(null)} className="absolute right-5 top-5" aria-label="Cerrar detalles"><Icon name="close" /></button><p className="eyebrow">{selected.category}</p><h2 className="font-serif text-4xl">{selected.name}</h2><p className="mt-3 text-xl">{money.format(selected.price)}</p><p className="mt-6 leading-7 text-[#766357]">{selected.description}</p><p className="mt-5 text-xs uppercase tracking-[.13em] text-[#8f7046]">{selected.availability === 'available' ? 'Disponible' : selected.availability === 'low' ? 'Últimas unidades' : 'Agotado'}</p><button onClick={() => { add(selected); setSelected(null) }} disabled={selected.availability === 'sold-out'} className="mt-8 bg-[#4a382e] px-6 py-4 text-xs uppercase tracking-[.16em] text-white disabled:opacity-40">Agregar al carrito</button></div>
        </div>
      </div>}

      <div className={`fixed inset-0 z-[75] transition ${cartOpen ? 'pointer-events-auto bg-black/35' : 'pointer-events-none bg-transparent'}`} onMouseDown={(e) => { if (e.target === e.currentTarget) setCartOpen(false) }}>
        <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#fbf8f2] shadow-2xl transition duration-300 ${cartOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="flex items-center justify-between border-b border-[#ded0be] p-6"><div><p className="font-serif text-2xl">Tu selección</p><p className="text-xs text-[#806e60]">{totalItems} {totalItems === 1 ? 'pieza' : 'piezas'}</p></div><button onClick={() => setCartOpen(false)} aria-label="Cerrar carrito"><Icon name="close" /></button></div>
          <div className="flex-1 overflow-auto p-6">{cart.length ? <div className="space-y-6">{cart.map((line) => <div key={line.id} className="grid grid-cols-[84px_1fr] gap-4"><div className="relative aspect-[4/5] overflow-hidden bg-[#e8dccb]"><ProductImage product={line} /></div><div><div className="flex justify-between gap-2"><div><p className="font-serif text-lg">{line.name}</p><p className="text-xs">{money.format(line.price)}</p></div><button onClick={() => setCart((items) => items.filter((item) => item.id !== line.id))} aria-label={`Eliminar ${line.name}`}><Icon name="trash" className="h-4 w-4" /></button></div><div className="mt-4 inline-flex items-center border border-[#cdbba3]"><button className="p-2" onClick={() => setCart((items) => items.map((item) => item.id === line.id ? { ...item, quantity: Math.max(1, item.quantity - 1) } : item))}><Icon name="minus" className="h-3 w-3" /></button><span className="px-3 text-xs">{line.quantity}</span><button className="p-2" onClick={() => setCart((items) => items.map((item) => item.id === line.id ? { ...item, quantity: item.quantity + 1 } : item))}><Icon name="plus" className="h-3 w-3" /></button></div></div></div>)}</div> : <div className="grid h-full place-items-center text-center"><div><Icon name="bag" className="mx-auto h-10 w-10 text-[#a28764]" /><p className="mt-5 font-serif text-2xl">Tu selección está vacía</p><p className="mt-2 text-sm text-[#806e60]">Descubre una pieza que hable de ti.</p><button onClick={() => setCartOpen(false)} className="mt-5 text-xs uppercase tracking-[.14em] underline">Continuar comprando</button></div></div>}</div>
          {cart.length > 0 && <div className="border-t border-[#ded0be] p-6"><div className="flex justify-between font-serif text-xl"><span>Total</span><span>{money.format(total)}</span></div><p className="mt-2 text-[11px] text-[#806e60]">El envío y la disponibilidad final se coordinan por WhatsApp.</p><button onClick={checkout} className="mt-5 flex w-full items-center justify-center gap-3 bg-[#4a382e] py-4 text-xs uppercase tracking-[.15em] text-white"><Icon name="whatsapp" /> Finalizar por WhatsApp</button><button onClick={() => setCartOpen(false)} className="mt-4 w-full text-xs uppercase tracking-[.12em] underline">Continuar comprando</button></div>}
        </aside>
      </div>
    </main>
  )
}
