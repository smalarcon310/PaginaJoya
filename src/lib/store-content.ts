export const defaultStoreContent = {
  announcement: 'Envíos a toda Colombia · Compra segura por WhatsApp',
  brand_name: 'MAVI',
  brand_subtitle: 'ACCESORIOS',
  nav_home: 'Inicio',
  nav_catalog: 'Catálogo',
  nav_categories: 'Colecciones',
  nav_about: 'Nosotros',
  hero_eyebrow: 'Accesorios para cada historia',
  hero_title: 'Pequeños detalles,',
  hero_highlight: 'grandes momentos.',
  hero_description:
    'Piezas delicadas que acompañan tu esencia y transforman lo cotidiano en algo especial.',
  hero_button: 'Descubrir colección',
  hero_link: '#catalogo',
  hero_image: '',
  hero_image_alt: 'Fotografía demostrativa de accesorios dorados MAVI',
  hero_caption: 'Fotografía demostrativa',
  categories_eyebrow: 'Encuentra tu estilo',
  categories_title: 'Explora por categoría',
  categories_button: 'Ver todo',
  catalog_eyebrow: 'Selección MAVI',
  catalog_title: 'Detalles para enamorarte',
  catalog_description:
    'Productos de demostración: reemplázalos con tu inventario real desde el panel administrativo.',
  feature_eyebrow: 'Colección especial',
  feature_title: 'Capas de luz',
  feature_description:
    'Combina texturas, largos y brillos sutiles. Una selección pensada para crear composiciones que se sienten tan tuyas como tu historia.',
  feature_button: 'Explorar selección',
  feature_link: '#catalogo',
  feature_image: '',
  feature_image_alt: 'Collares y pulsera dorados de demostración',
  about_eyebrow: 'Nuestra esencia',
  about_title: 'Creemos en los detalles que hablan de ti.',
  about_paragraph_1:
    'MAVI ACCESORIOS nace para acompañar a mujeres auténticas con piezas delicadas, bonitas y accesibles que complementan diferentes estilos.',
  about_paragraph_2:
    'Elegimos cada detalle pensando en esos momentos —grandes o cotidianos— que merecen sentirse especiales.',
  about_signature: 'Pequeños detalles, grandes momentos.',
  footer_description: 'Pequeños detalles, grandes momentos.',
  footer_categories: 'Categorías',
  footer_contact: 'Contacto',
  footer_social: 'Hablemos',
  footer_note: 'MAVI ACCESORIOS · Datos de demostración hasta configurar inventario',
}

export type StoreContent = { [K in keyof typeof defaultStoreContent]: string }
export type StoreContentKey = keyof StoreContent

type ContentField = {
  key: StoreContentKey
  label: string
  kind?: 'long' | 'link' | 'image'
}

export const storeContentSections: { title: string; fields: ContentField[] }[] = [
  {
    title: 'Identidad y navegación',
    fields: [
      { key: 'announcement', label: 'Anuncio superior' },
      { key: 'brand_name', label: 'Nombre de la marca' },
      { key: 'brand_subtitle', label: 'Subtítulo de la marca' },
      { key: 'nav_home', label: 'Menú: inicio' },
      { key: 'nav_catalog', label: 'Menú: catálogo' },
      { key: 'nav_categories', label: 'Menú: colecciones' },
      { key: 'nav_about', label: 'Menú: nosotros' },
    ],
  },
  {
    title: 'Portada',
    fields: [
      { key: 'hero_eyebrow', label: 'Texto superior' },
      { key: 'hero_title', label: 'Primera línea del título' },
      { key: 'hero_highlight', label: 'Segunda línea del título' },
      { key: 'hero_description', label: 'Descripción', kind: 'long' },
      { key: 'hero_button', label: 'Texto del botón' },
      { key: 'hero_link', label: 'Destino del botón', kind: 'link' },
      { key: 'hero_image', label: 'Imagen de portada', kind: 'image' },
      { key: 'hero_image_alt', label: 'Descripción accesible de la imagen' },
      { key: 'hero_caption', label: 'Nota sobre la imagen (opcional)' },
    ],
  },
  {
    title: 'Colecciones y catálogo',
    fields: [
      { key: 'categories_eyebrow', label: 'Texto superior de colecciones' },
      { key: 'categories_title', label: 'Título de colecciones' },
      { key: 'categories_button', label: 'Texto del enlace al catálogo' },
      { key: 'catalog_eyebrow', label: 'Texto superior del catálogo' },
      { key: 'catalog_title', label: 'Título del catálogo' },
      { key: 'catalog_description', label: 'Descripción del catálogo', kind: 'long' },
    ],
  },
  {
    title: 'Colección destacada',
    fields: [
      { key: 'feature_eyebrow', label: 'Texto superior' },
      { key: 'feature_title', label: 'Título' },
      { key: 'feature_description', label: 'Descripción', kind: 'long' },
      { key: 'feature_button', label: 'Texto del botón' },
      { key: 'feature_link', label: 'Destino del botón', kind: 'link' },
      { key: 'feature_image', label: 'Imagen de la colección', kind: 'image' },
      { key: 'feature_image_alt', label: 'Descripción accesible de la imagen' },
    ],
  },
  {
    title: 'Nosotros',
    fields: [
      { key: 'about_eyebrow', label: 'Texto superior' },
      { key: 'about_title', label: 'Título' },
      { key: 'about_paragraph_1', label: 'Primer párrafo', kind: 'long' },
      { key: 'about_paragraph_2', label: 'Segundo párrafo', kind: 'long' },
      { key: 'about_signature', label: 'Frase final' },
    ],
  },
  {
    title: 'Pie de página',
    fields: [
      { key: 'footer_description', label: 'Descripción de la marca', kind: 'long' },
      { key: 'footer_categories', label: 'Título de categorías' },
      { key: 'footer_contact', label: 'Título de contacto' },
      { key: 'footer_social', label: 'Título de redes' },
      { key: 'footer_note', label: 'Nota inferior' },
    ],
  },
]
