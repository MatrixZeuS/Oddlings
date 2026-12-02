import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { applyCelShading } from './three/painterly/celShading';

// one shared cel-lighting model for every material in the game (must run before anything compiles)
applyCelShading();
import './styles/tokens.css';
import './styles/hud.css';
import './styles/panels.css';
import './styles/title.css';
import './styles/home.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
