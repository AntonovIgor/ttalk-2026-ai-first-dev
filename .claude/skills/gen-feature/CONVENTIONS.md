# Конвенции фронтенда — шаблоны кода

Шаблоны для генерации React-фичи. Адаптируй под конкретную сущность.
Для backend-шаблонов смотри `../gen-module/CONVENTIONS.md`.

---

## 1. Domain Types (`entities/<entity>/types.ts`)

```typescript
// apps/frontend/src/entities/product/types.ts

export type ProductStatus = 'draft' | 'active' | 'archived';

export interface Product {
  id: number;
  name: string;
  price: number;
  status: ProductStatus;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// Тип для создания — без серверных полей
export type CreateProductData = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

// Тип для обновления — все поля optional
export type UpdateProductData = Partial<CreateProductData>;
```

Правила:
- Типы отражают структуру API-ответа (поля совпадают с backend entity)
- Enum-значения — строковые union types, не TypeScript enum
- `createdAt` / `updatedAt` — `string` (ISO 8601 из JSON)
- Только типы, никакой логики и импортов

---

## 2. Базовый HTTP-клиент (`shared/api/http.ts`)

Создаётся один раз, используется всеми API-клиентами:

```typescript
// apps/frontend/src/shared/api/http.ts

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }

  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
};
```

---

## 3. API-клиент (`features/<module>/api/<entity>.api.ts`)

```typescript
// apps/frontend/src/features/products/api/product.api.ts

import { http } from '../../../shared/api/http.js';
import type { Product, CreateProductData, UpdateProductData } from '../../../entities/product/types.js';

const PATH = '/products';

export const productApi = {
  getAll: (): Promise<Product[]> =>
    http.get<Product[]>(PATH),

  getById: (id: number): Promise<Product> =>
    http.get<Product>(`${PATH}/${id}`),

  create: (data: CreateProductData): Promise<Product> =>
    http.post<Product>(PATH, data),

  update: (id: number, data: UpdateProductData): Promise<Product> =>
    http.put<Product>(`${PATH}/${id}`, data),

  delete: (id: number): Promise<void> =>
    http.delete(`${PATH}/${id}`),
};
```

Правила:
- Объект `productApi` — чистые функции, без состояния
- Импорт типов через `import type`
- Путь API в константе `PATH` — не дублировать в каждом методе
- Возвращаемые типы явно аннотированы

---

## 4. Хуки состояния (`features/<module>/model/use-products.ts`)

```typescript
// apps/frontend/src/features/products/model/use-products.ts

import { useState, useEffect, useCallback } from 'react';
import { productApi } from '../api/product.api.js';
import type { Product, CreateProductData, UpdateProductData } from '../../../entities/product/types.js';

interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  create: (data: CreateProductData) => Promise<void>;
  update: (id: number, data: UpdateProductData) => Promise<void>;
  remove: (id: number) => Promise<void>;
  refresh: () => Promise<void>;
}

export function useProducts(): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productApi.getAll();
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(async (data: CreateProductData) => {
    await productApi.create(data);
    await refresh();
  }, [refresh]);

  const update = useCallback(async (id: number, data: UpdateProductData) => {
    await productApi.update(id, data);
    await refresh();
  }, [refresh]);

  const remove = useCallback(async (id: number) => {
    await productApi.delete(id);
    await refresh();
  }, [refresh]);

  return { products, loading, error, create, update, remove, refresh };
}
```

Правила:
- Экспортируется именованный интерфейс `UseXxxReturn`
- `refresh` — через `useCallback` для стабильной ссылки
- `useEffect` вызывает `void refresh()` — не `async` колбэк
- `error` — строка, не объект Error
- Хук не знает про UI (нет toast, модалок и т.д.)

---

## 5. Компонент-список (`features/<module>/ui/<Entity>List.tsx`)

```typescript
// apps/frontend/src/features/products/ui/ProductList.tsx

import { useState } from 'react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/shared/ui/table';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { ProductForm } from './ProductForm.js';
import { ProductDeleteDialog } from './ProductDeleteDialog.js';
import type { Product, CreateProductData, UpdateProductData } from '../../../entities/product/types.js';

interface ProductListProps {
  products: Product[];
  loading: boolean;
  onCreate: (data: CreateProductData) => Promise<void>;
  onUpdate: (id: number, data: UpdateProductData) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function ProductList({ products, loading, onCreate, onUpdate, onDelete }: ProductListProps) {
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const handleCreate = async (data: CreateProductData) => {
    await onCreate(data);
    setFormOpen(false);
  };

  const handleUpdate = async (data: UpdateProductData) => {
    if (!editTarget) return;
    await onUpdate(editTarget.id, data);
    setEditTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await onDelete(deleteTarget.id);
    setDeleteTarget(null);
  };

  if (loading) return <div className="p-4 text-muted-foreground">Загрузка...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Продукты</h2>
        <Button onClick={() => setFormOpen(true)}>Добавить</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Название</TableHead>
            <TableHead>Цена</TableHead>
            <TableHead>Статус</TableHead>
            <TableHead className="text-right">Действия</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              <TableCell>{product.id}</TableCell>
              <TableCell className="font-medium">{product.name}</TableCell>
              <TableCell>{product.price}</TableCell>
              <TableCell>
                <Badge variant="outline">{product.status}</Badge>
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button variant="ghost" size="sm" onClick={() => setEditTarget(product)}>
                  Изменить
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(product)}>
                  Удалить
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ProductForm
        open={formOpen || editTarget !== null}
        product={editTarget ?? undefined}
        onSubmit={editTarget ? handleUpdate : handleCreate}
        onClose={() => { setFormOpen(false); setEditTarget(null); }}
      />

      <ProductDeleteDialog
        product={deleteTarget ?? undefined}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
```

Правила:
- Props-интерфейс с явными типами, экспортировать не нужно
- Колбэки `onCreate`/`onUpdate`/`onDelete` принимаются снаружи — компонент не импортирует хук напрямую
- Состояние диалогов локальное
- Для enum-полей использовать `<Badge>`

---

## 6. Форма в диалоге (`features/<module>/ui/<Entity>Form.tsx`)

```typescript
// apps/frontend/src/features/products/ui/ProductForm.tsx

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import type { Product, CreateProductData } from '../../../entities/product/types.js';

interface ProductFormProps {
  open: boolean;
  product?: Product;
  onSubmit: (data: CreateProductData) => Promise<void>;
  onClose: () => void;
}

export function ProductForm({ open, product, onSubmit, onClose }: ProductFormProps) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CreateProductData>();

  useEffect(() => {
    if (product) {
      reset({ name: product.name, price: product.price, status: product.status });
    } else {
      reset({});
    }
  }, [product, reset]);

  const handleClose = () => { reset({}); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product ? 'Редактировать продукт' : 'Новый продукт'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="name">Название</Label>
            <Input id="name" {...register('name', { required: 'Обязательное поле' })} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="price">Цена</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              {...register('price', { required: 'Обязательное поле', valueAsNumber: true })}
            />
            {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Отмена</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

Правила:
- `react-hook-form` для управления формой — без `useState` на каждое поле
- `reset()` при открытии/закрытии — форма всегда в чистом состоянии
- Ошибки отображаются под полем, не в тосте
- `isSubmitting` блокирует кнопку во время запроса

---

## 7. Диалог удаления (`features/<module>/ui/<Entity>DeleteDialog.tsx`)

```typescript
// apps/frontend/src/features/products/ui/ProductDeleteDialog.tsx

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import type { Product } from '../../../entities/product/types.js';

interface ProductDeleteDialogProps {
  product?: Product;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ProductDeleteDialog({ product, onConfirm, onClose }: ProductDeleteDialogProps) {
  return (
    <AlertDialog open={product !== undefined} onOpenChange={(o) => { if (!o) onClose(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить продукт?</AlertDialogTitle>
          <AlertDialogDescription>
            «{product?.name}» будет удалён без возможности восстановления.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Отмена</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Удалить</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

---

## 8. Публичный реэкспорт (`features/<module>/index.ts`)

```typescript
// apps/frontend/src/features/products/index.ts

export { ProductList } from './ui/ProductList.js';
export { useProducts } from './model/use-products.js';
```

Только то, что нужно снаружи. Внутренние `api/` и отдельные диалоги не экспортируются.

---

## 9. Страница (`pages/<Feature>Page.tsx`)

```typescript
// apps/frontend/src/pages/ProductsPage.tsx

import { useProducts } from '../features/products/index.js';
import { ProductList } from '../features/products/index.js';

export function ProductsPage() {
  const { products, loading, create, update, remove } = useProducts();

  return (
    <main className="container mx-auto py-8 px-4">
      <ProductList
        products={products}
        loading={loading}
        onCreate={create}
        onUpdate={update}
        onDelete={remove}
      />
    </main>
  );
}
```

Правила:
- Страница — тонкий клей между хуком и компонентом
- Никакой бизнес-логики, только пробрасывание props
- Добавить маршрут в роутер приложения (`App.tsx` или `router.tsx`)
