import React from 'react';
import './styles/tokens.css';
import ReactDOM from 'react-dom/client';
import '@fontsource/source-sans-3/400.css';
import '@fontsource/source-sans-3/600.css';
import '@fontsource/source-serif-4/400.css';
import '@fontsource/source-serif-4/600.css';
import './atlas/font-subset-priority.css';

import { Atlas } from './atlas/App';
const PrintAtlas = React.lazy(() =>
  import('./atlas/PrintAtlas').then((m) => ({ default: m.PrintAtlas })),
);
const AtlasRoot = React.lazy(() =>
  import('./ui/root').then((m) => ({ default: m.AtlasRoot })),
);
const query = new URLSearchParams(window.location.search);
const printMode = query.get('print');
const chartMode = query.get('chart') === '1';

const root = document.getElementById('root');
if (!root) throw new Error('missing root');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    {printMode ? (
      <React.Suspense fallback={<p>Preparing print view…</p>}>
        <PrintAtlas />
      </React.Suspense>
    ) : chartMode ? (
      <React.Suspense fallback={<p>Opening the lineage chart…</p>}>
        <AtlasRoot search={window.location.search} />
      </React.Suspense>
    ) : (
      <Atlas />
    )}
  </React.StrictMode>,
);
