import { getTranslations } from 'next-intl/server'

// Eerste focusbare element op de pagina: slaat de navigatie in SiteHeader /
// PubliekeKop over, zodat een toetsenbord- of schermlezergebruiker niet eerst
// door het hele menu hoeft (WCAG 2.4.1 "Bypass Blocks", AFG-1099).
export async function SkipLink({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Header' })

  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2.5 focus:font-medium focus:text-white focus:shadow-sm focus:outline-none focus:ring-2 focus:ring-accent/40"
    >
      {t('skipToContent')}
    </a>
  )
}
