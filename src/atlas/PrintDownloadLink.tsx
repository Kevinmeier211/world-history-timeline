import { useEffect, useState, type ReactNode } from 'react';
import { asset } from './data';
import { loadPrintFiles, type PrintFile } from './print-catalog-data';

export function PrintDownloadLink({
  id,
  printHref,
  children,
  fallbackLabel,
}: {
  id: string;
  printHref: string;
  children: ReactNode;
  fallbackLabel: string;
}) {
  const [files, setFiles] = useState<PrintFile[]>([]);
  useEffect(() => {
    let active = true;
    void loadPrintFiles().then((next) => {
      if (active) setFiles(next);
    });
    return () => {
      active = false;
    };
  }, []);
  const file = files.find((row) => row.id === id);
  return file ? (
    <a href={asset(file.path)} download>
      {children}
    </a>
  ) : (
    <a href={printHref}>{fallbackLabel}</a>
  );
}
