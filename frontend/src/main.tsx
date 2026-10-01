/** Mount the React application and its global providers and styles. */
import '@gouvfr/dsfr/dist/dsfr.min.css';
import './design-system/dsfr.css';
import favicon from '@gouvfr/dsfr/dist/favicon/favicon.svg?url';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { Providers } from './app/providers';
import { router } from './app/router';

document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href = favicon;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
