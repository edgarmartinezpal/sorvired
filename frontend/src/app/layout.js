import '../css/globals.css'
import LayoutWrapper from './LayoutWrapper'
import { poppins } from '../fuentes'

export const metadata = {
  title: 'SorviRed — Red Social Inclusiva',
  description: 'SorviRed es una red social inclusiva diseñada para personas con diversidad funcional visual y auditiva.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo-sorvired-2.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={poppins.className}>
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
      </body>
    </html>
  )
}
