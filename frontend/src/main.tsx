import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  document.body.innerHTML = '<h1 style="color:red;padding:30px">EVENTFUL ERROR: Root element not found</h1>';
} else {
  rootElement.innerHTML = '<div style="padding:40px;font-family:Arial;color:#111;background:#fff;min-height:100vh"><h1>Eventful</h1><p>Loading your events...</p></div>';

  class ErrorBoundary extends React.Component<{children: React.ReactNode}, {error: string}> {
    state = { error: '' };

    static getDerivedStateFromError(error: Error) {
      return { error: error.message || String(error) };
    }

    componentDidCatch(error: Error) {
      console.error('EVENTFUL REACT ERROR:', error);
    }

    render() {
      if (this.state.error) {
        return React.createElement(
          'div',
          { style: { padding: 30, color: '#b91c1c', background: '#fff', minHeight: '100vh' } },
          React.createElement('h1', null, 'Eventful rendering error'),
          React.createElement('pre', null, this.state.error)
        );
      }
      return this.props.children;
    }
  }

  try {
    createRoot(rootElement).render(
      React.createElement(ErrorBoundary, null, React.createElement(App))
    );
  } catch (error) {
    rootElement.innerHTML = '<h1 style="color:red;padding:30px">EVENTFUL STARTUP ERROR</h1><pre>' + String(error) + '</pre>';
  }
}
