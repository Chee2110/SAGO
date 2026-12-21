'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch } from './api';

/**
 * Đọc và lưu dữ liệu danh sách trực tiếp trên PostgreSQL (bảng company_settings: DATASET_<KEY>).
 * Không chứa bất kỳ mảng dữ liệu mẫu gán cứng nào trên frontend.
 */
export function usePgDataset<T>(key: string): [T[], React.Dispatch<React.SetStateAction<T[]>>, boolean] {
  const [data, setDataState] = useState<T[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);
  const loadedRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ key: string; data: T[] }>(`/datasets/${encodeURIComponent(key)}`)
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setDataState(rows);
        loadedRef.current = true;
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        loadedRef.current = true;
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [key]);

  const setData: React.Dispatch<React.SetStateAction<T[]>> = useCallback(
    (action) => {
      setDataState((prev) => {
        const next = typeof action === 'function' ? (action as (p: T[]) => T[])(prev) : action;
        if (loadedRef.current) {
          apiFetch(`/datasets/${encodeURIComponent(key)}`, {
            method: 'PUT',
            body: JSON.stringify({ data: next }),
          }).catch(() => {
            // keep local state if network hiccups
          });
        }
        return next;
      });
    },
    [key],
  );

  return [data, setData, loaded];
}
