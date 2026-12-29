/** The states one folder was asked to show, remembered in this browser; the server applies them. */
'use client';
import { useState } from 'react';

export function useStatusFilter(folderId: string) {
  const [chosen, setChosen] = useState(() => read()[folderId]);
  const choose = (value: string) => {
    setChosen(value);
    remember({ ...read(), [folderId]: value });
  };
  return { chosen, choose };
}

/** Folder rows render only after the folder list loads, so storage is always there. */
function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.os_filters ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function remember(filters: Record<string, string>) {
  try {
    localStorage.os_filters = JSON.stringify(filters);
  } catch {
    return; /* Storage may be blocked; retain this-tab state. */
  }
}
