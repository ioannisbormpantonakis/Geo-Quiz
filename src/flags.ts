const files = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/??.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})

const urls = new Map(Object.entries(files).map(([path, url]) => [path.slice(-6, -4).toUpperCase(), url]))

export const flagUrl = (code: string) => urls.get(code)
