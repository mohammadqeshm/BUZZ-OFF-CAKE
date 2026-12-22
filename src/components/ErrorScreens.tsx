import React from 'react';

/**
 * Friendly full-screen messages for situations where the game cannot run.
 * Deliberately styled with plain inline styles (no Tailwind / custom fonts) so they still
 * look right even if something else in the app is broken.
 */

type FatalKind = 'no-webgl' | 'crash';

interface FatalScreenProps {
  kind: FatalKind;
  detail?: string;
}

const wrap: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  background: 'radial-gradient(circle at 50% 30%, #4A2E1B 0%, #2B1810 70%)',
  fontFamily: "'Nunito', ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif",
  color: '#2B1810',
  overflowY: 'auto',
};

const card: React.CSSProperties = {
  width: '100%',
  maxWidth: 420,
  background: '#FFF9EE',
  border: '3px solid #2B1810',
  borderRadius: 24,
  boxShadow: '0 6px 0 #2B1810, 0 14px 28px rgba(0,0,0,0.35)',
  padding: '24px 20px',
  textAlign: 'center',
};

const button: React.CSSProperties = {
  marginTop: 18,
  cursor: 'pointer',
  background: '#22C55E',
  color: '#FFF9EE',
  border: '3px solid #2B1810',
  borderRadius: 16,
  boxShadow: '0 4px 0 #2B1810',
  padding: '12px 28px',
  fontSize: 18,
  fontWeight: 900,
  fontFamily: 'inherit',
  letterSpacing: '0.02em',
};

export const FatalScreen: React.FC<FatalScreenProps> = ({ kind, detail }) => {
  const noGl = kind === 'no-webgl';
  return (
    <div style={wrap} role="alert">
      <div style={card}>
        <div style={{ fontSize: 56, lineHeight: 1 }} aria-hidden>
          {noGl ? '🍰' : '🐛'}
        </div>
        <h1 style={{ margin: '12px 0 6px', fontSize: 24, fontWeight: 900 }}>
          {noGl ? "Your browser can't show 3D" : 'Oops! The bugs got into the game'}
        </h1>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.5, color: '#4A2E1B' }}>
          {noGl
            ? 'BUZZ OFF CAKE needs WebGL to draw its 3D world. Please enable hardware acceleration, update your browser, or try another one (Chrome, Edge, Firefox, Safari).'
            : 'Something went wrong while running the game. Your saved progress is safe — reloading usually fixes it.'}
        </p>
        <p
          dir="rtl"
          style={{ margin: '10px 0 0', fontSize: 14, fontWeight: 700, lineHeight: 1.7, color: '#7C5E4C' }}
        >
          {noGl
            ? 'مرورگر شما از ۳D (WebGL) پشتیبانی نمی‌کند. لطفاً مرورگر را به‌روز کنید یا مرورگر دیگری را امتحان کنید.'
            : 'مشکلی پیش آمد. پیشرفت شما ذخیره شده است؛ صفحه را دوباره بارگذاری کنید.'}
        </p>
        {detail && !noGl && (
          <pre
            style={{
              margin: '12px 0 0',
              padding: 8,
              maxHeight: 90,
              overflow: 'auto',
              textAlign: 'left',
              fontSize: 11,
              background: '#F6ECDC',
              border: '2px solid #E5D9C5',
              borderRadius: 10,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              userSelect: 'text',
            }}
          >
            {detail}
          </pre>
        )}
        <button type="button" style={button} onClick={() => window.location.reload()}>
          {noGl ? 'TRY AGAIN' : 'RELOAD GAME'}
        </button>
      </div>
    </div>
  );
};

/** Small non-blocking banner shown while the browser has taken the GPU context away (it is restored automatically). */
export const ContextLostBanner: React.FC = () => (
  <div
    role="status"
    style={{
      position: 'fixed',
      top: 12,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 90,
      background: '#FFF9EE',
      border: '3px solid #2B1810',
      borderRadius: 14,
      padding: '8px 16px',
      fontFamily: "'Fredoka', ui-rounded, system-ui, sans-serif",
      fontWeight: 700,
      fontSize: 14,
      color: '#2B1810',
      boxShadow: '0 4px 0 #2B1810',
    }}
  >
    Graphics paused — restoring…
  </div>
);

interface BoundaryProps {
  children: React.ReactNode;
}
interface BoundaryState {
  error: Error | null;
}

/** App-wide safety net: any render/runtime error shows a friendly screen instead of a blank page. */
export class ErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[BUZZ OFF CAKE] Unhandled error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <FatalScreen kind="crash" detail={this.state.error.message} />;
    }
    return this.props.children;
  }
}
