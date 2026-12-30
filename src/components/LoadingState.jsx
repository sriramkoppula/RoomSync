import React from 'react';

export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="spinner spinner-lg" />
      <span className="text-sm">{message}</span>
    </div>
  );
}
