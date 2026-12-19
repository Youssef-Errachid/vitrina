import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import './index.css'
import NotFound from './NotFound.jsx'
import AdminLayout from './admin/AdminLayout.jsx'
import LoginPage from './admin/LoginPage.jsx'
import RequireAuth from './admin/RequireAuth.jsx'
import CategoriesPage from './admin/categories/CategoriesPage.jsx'
import OrdersPage from './admin/orders/OrdersPage.jsx'
import StatsPage from './admin/stats/StatsPage.jsx'
import ProductFormPage from './admin/products/ProductFormPage.jsx'
import PreviewPage from './admin/products/PreviewPage.jsx'
import TemplateDemoPage from './admin/products/TemplateDemoPage.jsx'
import ProductsPage from './admin/products/ProductsPage.jsx'
import ProductPage from './store/ProductPage.jsx'
import StoreLayout from './store/StoreLayout.jsx'
import StorePage from './store/StorePage.jsx'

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
  {
    element: <StoreLayout />,
    children: [
      { path: '/', element: <StorePage /> },
      { path: '/p/:slug', element: <ProductPage /> },
    ],
  },
  { path: '/admin/login', element: <LoginPage /> },
  {
    path: '/admin',
    element: <RequireAuth />,
    children: [
      {
        element: <StoreLayout />,
        children: [
          { path: 'products/:id/preview', element: <PreviewPage /> },
          { path: 'templates/:code/demo', element: <TemplateDemoPage /> },
        ],
      },
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="orders" replace /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'products', element: <ProductsPage /> },
          { path: 'products/new', element: <ProductFormPage /> },
          { path: 'products/:id', element: <ProductFormPage /> },
          { path: 'categories', element: <CategoriesPage /> },
          { path: 'stats', element: <StatsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)

