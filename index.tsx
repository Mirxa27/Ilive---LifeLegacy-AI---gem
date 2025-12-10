import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

try {
  const root = ReactDOM.createRoot(rootElement);

  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (error) {
  console.error('Failed to render app:', error);
  rootElement.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: center; height: 100vh; font-family: system-ui; padding: 20px;">
      <div style="max-width: 600px; text-align: center;">
        <h1 style="color: #dc2626; margin-bottom: 16px;">Application Error</h1>
        <p style="color: #4b5563; margin-bottom: 8px;">Failed to initialize the application.</p>
        <pre style="background: #f3f4f6; padding: 16px; border-radius: 8px; text-align: left; overflow: auto; font-size: 12px;">${error}</pre>
        <button onclick="location.reload()" style="margin-top: 16px; background: #0ea5e9; color: white; padding: 12px 24px; border: none; border-radius: 8px; cursor: pointer;">Reload Page</button>
      </div>
    </div>
  `;
}