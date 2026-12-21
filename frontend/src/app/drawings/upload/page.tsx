'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DrawingsUploadRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/drawings');
  }, [router]);

  return null;
}
