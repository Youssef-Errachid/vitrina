import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import StoreLayout from './store/StoreLayout.jsx'

const loadComponent = (loader) => async () => {
  const module = await loader()
  return { Component: module.default }
}

const loadNamed = (loader, name) => async () => {
  const module = await loader()
  return { Component: module[name] }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Retry only server/network errors, not 4xx answers.
      retry: (count, error) => count < 2 && !(error?.status >= 400 && error?.status < 500),
    },
  },
})

const router = createBrowserRouter([
  // Initial loads of "/" use the self-contained landing entry in main.jsx.
  // This route keeps client-side links to "/" working from the rest of the app.
  {
    path: '/',
    lazy: loadComponent(() => import('./landing/LandingRoot.jsx')),
  },
  {
    element: <StoreLayout />,
    children: [
      { path: '/p/:slug', lazy: loadComponent(() => import('./store/ProductPage.jsx')) },
      { path: '/privacy', lazy: loadComponent(() => import('./store/PrivacyPage.jsx')) },
      {
        path: '*',
        lazy: loadNamed(() => import('./notfound/NotFound.jsx'), 'PageNotFound'),
      },
    ],
  },
  {
    path: '/admin/login',
    lazy: loadComponent(() => import('./admin/LoginPage.jsx')),
  },
  {
    path: '/admin',
    lazy: loadComponent(() => import('./admin/RequireAuth.jsx')),
    children: [
      {
        element: <StoreLayout />,
        children: [
          {
            path: 'products/:id/preview',
            lazy: loadComponent(() => import('./admin/products/PreviewPage.jsx')),
          },
          {
            path: 'templates/:code/demo',
            lazy: loadComponent(() => import('./admin/products/TemplateDemoPage.jsx')),
          },
        ],
      },
      {
        lazy: loadComponent(() => import('./admin/AdminLayout.jsx')),
        children: [
          { index: true, element: <Navigate to="orders" replace /> },
          {
            path: 'orders',
            lazy: loadComponent(() => import('./admin/orders/OrdersPage.jsx')),
          },
          {
            path: 'products',
            lazy: loadComponent(() => import('./admin/products/ProductsPage.jsx')),
          },
          {
            path: 'products/new',
            lazy: loadComponent(() => import('./admin/products/ProductFormPage.jsx')),
          },
          {
            path: 'products/:id',
            lazy: loadComponent(() => import('./admin/products/ProductFormPage.jsx')),
          },
          {
            path: 'categories',
            lazy: loadComponent(() => import('./admin/categories/CategoriesPage.jsx')),
          },
          {
            path: 'stats',
            lazy: loadComponent(() => import('./admin/stats/StatsPage.jsx')),
          },
          {
            path: 'settings',
            lazy: loadComponent(() => import('./admin/settings/SettingsPage.jsx')),
          },
          {
            path: '*',
            lazy: loadNamed(() => import('./notfound/NotFound.jsx'), 'AdminNotFound'),
          },
        ],
      },
    ],
  },
])

export default function AppRoot() {
  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>
  )
}
