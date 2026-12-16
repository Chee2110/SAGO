const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  roleCode: string;
  roleName: string;
  permissions?: Record<string, unknown>;
  avatarUrl?: string;
  twoFactorEnabled?: boolean;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sago_token');
}

export function getStoredUser(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  const userJson = localStorage.getItem('sago_user');
  if (!userJson) return null;
  try {
    return JSON.parse(userJson) as UserProfile;
  } catch {
    return null;
  }
}

export function storeAuth(token: string, user: UserProfile) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('sago_token', token);
  localStorage.setItem('sago_user', JSON.stringify(user));
}

export function clearAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('sago_token');
  localStorage.removeItem('sago_user');
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (token) {
      clearAuth();
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login')) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/auth/login');
      }
    }
    throw new Error('Phiên đăng nhập đã hết hạn');
  }

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string | string[];
    };
    const message = Array.isArray(errorData.message)
      ? errorData.message.join(', ')
      : errorData.message || `Lỗi yêu cầu: ${response.statusText}`;
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}
