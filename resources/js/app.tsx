import '../css/app.css'
import '../css/login.css'
import '../css/layout.css'
import '../css/AnalysisShow.css'
import '../css/ReportsIndex.css'
import '../css/switchmfa.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'


import './http'                     
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

createInertiaApp({
  resolve: (name) =>
    resolvePageComponent(`./Pages/${name}.tsx`, {
      ...import.meta.glob('./Pages/**/*.tsx'),
      ...import.meta.glob('./Pages/**/*.jsx'),
    }),
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
});
