import { shallowReactive, type Component } from 'vue'

export type Page = () => Promise<{ default: Component } | Component>
export interface Options {
  baseURL?: string
  title?: string
  subtitle?: string
  logo?: string
  pages?: Record<string, Page>
  messages?: Record<string, Record<string, unknown>>
  header?: { before?: Component; after?: Component; right?: Component }
  reverb?: { key: string; host?: string; port?: number; scheme?: 'https' | 'http' }
}

export const options = shallowReactive({
  baseURL: '/admin',
  title: 'Laravel Admin',
  subtitle: '',
  logo: '',
  pages: {} as Record<string, Page>,
  header: {} as NonNullable<Options['header']>,
  reverb: undefined as Options['reverb']
})

export type Site = Pick<Options, 'title' | 'logo' | 'subtitle'>
let overrides: Site = {}
export function configure(config: Options) {
  overrides = config
  Object.assign(options, config)
  options.baseURL = options.baseURL.replace(/\/$/, '')
}
export function applySite(site: Site) {
  options.title = overrides.title ?? (site.title || 'Laravel Admin')
  options.logo = overrides.logo ?? site.logo ?? ''
  options.subtitle = overrides.subtitle ?? site.subtitle ?? ''
}
