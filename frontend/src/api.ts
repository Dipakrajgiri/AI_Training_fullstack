import { API_URL } from './config';
import type {
  AuthToken,
  Category,
  DashboardStats,
  Inventory,
  Item,
  ItemCreate,
  ItemUpdate,
  User,
} from './types';

const TOKEN_KEY = 'inventrack_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function redirectToLogin() {
  window.location.assign('/login');
}

function normalizeDetail(detail: unknown): string {
  if (typeof detail === 'string') {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((entry) => {
        if (entry && typeof entry === 'object' && 'msg' in entry) {
          return String((entry as { msg?: unknown }).msg ?? 'Error');
        }
        return typeof entry === 'string' ? entry : 'Error';
      })
      .join(', ');
  }

  if (detail && typeof detail === 'object') {
    return JSON.stringify(detail);
  }

  return 'Request failed';
}

async function requestJson<T>(path: string, options: RequestInit = {}, requiresAuth = false): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();

  if (requiresAuth) {
    if (!token) {
      clearToken();
      redirectToLogin();
      throw new Error('Unauthorized');
    }

    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearToken();
    redirectToLogin();
  }

  if (!response.ok) {
    let detail = response.statusText || 'Request failed';

    try {
      const body = await response.json();
      detail = normalizeDetail((body as { detail?: unknown }).detail ?? body);
    } catch {
      try {
        const text = await response.text();
        if (text) {
          detail = text;
        }
      } catch {
        // Ignore parse errors from the fallback path.
      }
    }

    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function login(email: string, password: string) {
  const body = new URLSearchParams({
    username: email,
    password,
  });

  return requestJson<AuthToken>('/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
}

export function register(email: string, password: string, name?: string) {
  return requestJson<AuthToken>('/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password, name }),
  });
}

export function getMe() {
  return requestJson<User>('/auth/me', {}, true);
}

export function getDashboardStats() {
  return requestJson<DashboardStats>('/dashboard/stats', {}, true);
}

export function getInventories() {
  return requestJson<Inventory[]>('/inventories', {}, true);
}

export function createInventory(name: string, description?: string) {
  return requestJson<Inventory>(
    '/inventories',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, description }),
    },
    true
  );
}

export function updateInventory(id: string, name: string, description?: string) {
  return requestJson<Inventory>(
    `/inventories/${id}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, description }),
    },
    true
  );
}

export function deleteInventory(id: string) {
  return requestJson<void>(
    `/inventories/${id}`,
    {
      method: 'DELETE',
    },
    true
  );
}

export function getInventory(id: string) {
  return requestJson<Inventory>(`/inventories/${id}`, {}, true);
}

export function getCategories(invId: string) {
  return requestJson<Category[]>(`/inventories/${invId}/categories`, {}, true);
}

export function createCategory(invId: string, name: string, description?: string) {
  return requestJson<Category>(
    `/inventories/${invId}/categories`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, description }),
    },
    true
  );
}

export function updateCategory(invId: string, catId: string, name: string, description?: string) {
  return requestJson<Category>(
    `/inventories/${invId}/categories/${catId}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, description }),
    },
    true
  );
}

export function deleteCategory(invId: string, catId: string) {
  return requestJson<void>(
    `/inventories/${invId}/categories/${catId}`,
    {
      method: 'DELETE',
    },
    true
  );
}

export function getItems(params?: { cat_id?: string; inv_id?: string }) {
  const query = new URLSearchParams();

  if (params?.cat_id) {
    query.set('cat_id', params.cat_id);
  }

  if (params?.inv_id) {
    query.set('inv_id', params.inv_id);
  }

  const queryString = query.toString();
  return requestJson<Item[]>(`/items${queryString ? `?${queryString}` : ''}`, {}, true);
}

export function getItem(id: string) {
  return requestJson<Item>(`/items/${id}`, {}, true);
}

export function createItem(data: ItemCreate) {
  return requestJson<Item>(
    '/items',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    },
    true
  );
}

export function updateItem(id: string, data: ItemUpdate) {
  return requestJson<Item>(
    `/items/${id}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    },
    true
  );
}

export function deleteItem(id: string) {
  return requestJson<void>(
    `/items/${id}`,
    {
      method: 'DELETE',
    },
    true
  );
}
