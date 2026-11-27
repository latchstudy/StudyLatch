import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'

// Build absolute SEO URLs only when the deployment supplies its real public origin.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || process.env.VITE_SITE_URL || '').replace(/\/+$/, '')
  const searchFiles = {
    name: 'search-index-files',
    apply: 'build' as const,
    async closeBundle() {
      if (!siteUrl) {
        console.info('VITE_SITE_URL is unset; skipping absolute sitemap generation.')
        return
      }
      let origin: string
      try {
        const parsed = new URL(siteUrl)
        if (parsed.protocol !== 'https:') throw new Error('URL must use HTTPS.')
        origin = parsed.origin
      } catch (error) {
        throw new Error(`Invalid VITE_SITE_URL: ${error instanceof Error ? error.message : 'expected an HTTPS URL'}`)
      }
      const publicPaths = ['/', '/about', '/faq', '/contact', '/privacy', '/terms']
      const entries = publicPaths.map((path) => `  <url><loc>${origin}${path}</loc></url>`).join('\n')
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
      const outDir = resolve(process.cwd(), 'dist-deploy')
      await writeFile(resolve(outDir, 'sitemap.xml'), sitemap, 'utf8')
      const robotsPath = resolve(outDir, 'robots.txt')
      const robots = await readFile(robotsPath, 'utf8')
      const withoutOldSitemap = robots.replace(/^Sitemap:\s*.*\r?\n?/gim, '').trimEnd()
      await writeFile(robotsPath, `${withoutOldSitemap}\n\nSitemap: ${origin}/sitemap.xml\n`, 'utf8')
    },
  }

  return {
    plugins: [react(), tailwindcss(), searchFiles],
    build: { outDir: 'dist-deploy' },
    server: {
      proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } },
    },
  }
})
