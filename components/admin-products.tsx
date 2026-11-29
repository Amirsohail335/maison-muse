"use client";

import { useState, type FormEvent } from "react";
import { saveCategory, saveProduct } from "@/app/actions/admin";
import type { Category, Product } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const blankProduct = {
  id: "",
  name: "",
  slug: "",
  description: "",
  category_slug: "",
  price: "",
  discount_price: "",
  stock: "0",
  images: "",
  featured: false,
  active: true,
};

export function AdminProducts({ products, categories }: { products: Product[]; categories: Category[] }) {
  const emptyProduct = { ...blankProduct, category_slug: categories[0]?.slug ?? "" };
  const [values, setValues] = useState(emptyProduct);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [categoryMessage, setCategoryMessage] = useState("");

  function edit(product: Product) {
    setValues({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category_slug: product.category_slug,
      price: String(product.price),
      discount_price: product.discount_price === null ? "" : String(product.discount_price),
      stock: String(product.stock),
      images: product.images.join("\n"),
      featured: product.featured,
      active: product.active,
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result = await saveProduct({
        ...values,
        id: values.id || undefined,
        price: Number(values.price),
        discount_price: values.discount_price === "" ? null : Number(values.discount_price),
        stock: Number(values.stock),
        images: values.images.split(/\r?\n/).map((value) => value.trim()).filter(Boolean),
      });
      setMessage("error" in result ? result.error : "Product saved.");
      if ("success" in result) setValues(emptyProduct);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Product save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCategoryMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await saveCategory({
        slug: form.get("slug"),
        name: form.get("name"),
        description: form.get("description"),
        image: form.get("image"),
      });
      setCategoryMessage("error" in result ? result.error : "Category saved.");
      if ("success" in result) formElement.reset();
    } catch (error) {
      setCategoryMessage(error instanceof Error ? error.message : "Category save failed.");
    }
  }

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="border border-border bg-white p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Catalog</p><h2 className="mt-1 font-serif text-3xl">{values.id ? "Edit product" : "Add a product"}</h2></div>
          {values.id && <Button variant="outline" size="sm" onClick={() => setValues(emptyProduct)}>Cancel edit</Button>}
        </div>
        <form onSubmit={submitProduct} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">Product name<Input required minLength={2} maxLength={150} value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} /></label>
          <label className="text-sm">URL slug<Input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={values.slug} onChange={(e) => setValues({ ...values, slug: e.target.value })} /></label>
          <label className="text-sm">Category<select required value={values.category_slug} onChange={(e) => setValues({ ...values, category_slug: e.target.value })} className="mt-2 h-12 w-full border border-border bg-white px-3">{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select></label>
          <label className="text-sm">Price (₹)<Input required type="number" min="0.01" step="0.01" value={values.price} onChange={(e) => setValues({ ...values, price: e.target.value })} /></label>
          <label className="text-sm">Sale price (₹)<Input type="number" min="0" step="0.01" value={values.discount_price} onChange={(e) => setValues({ ...values, discount_price: e.target.value })} /></label>
          <label className="text-sm">Inventory quantity<Input required type="number" min="0" step="1" value={values.stock} onChange={(e) => setValues({ ...values, stock: e.target.value })} /></label>
          <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" checked={values.featured} onChange={(e) => setValues({ ...values, featured: e.target.checked })} />Feature on home page</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.active} onChange={(e) => setValues({ ...values, active: e.target.checked })} />Visible in storefront</label>
          <label className="text-sm sm:col-span-2">Description<textarea required minLength={10} maxLength={5000} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} className="mt-2 min-h-32 w-full border border-border bg-white p-3 outline-none focus:ring-2 focus:ring-ring" /></label>
          <label className="text-sm sm:col-span-2">Image URLs (HTTPS, one per line; up to 8)<textarea required value={values.images} onChange={(e) => setValues({ ...values, images: e.target.value })} className="mt-2 min-h-24 w-full border border-border bg-white p-3 outline-none focus:ring-2 focus:ring-ring" /></label>
          {message && <p role="status" className="text-sm sm:col-span-2">{message}</p>}
          <Button disabled={busy} className="sm:col-span-2">{busy ? "Saving…" : values.id ? "Save changes" : "Add product"}</Button>
        </form>

        <div className="mt-12 border-t border-border pt-7">
          <h3 className="font-serif text-2xl">Add or update category</h3>
          <form onSubmit={submitCategory} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">Name<Input name="name" required minLength={2} maxLength={80} /></label>
            <label className="text-sm">Slug<Input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /></label>
            <label className="text-sm sm:col-span-2">Description<Input name="description" maxLength={200} /></label>
            <label className="text-sm sm:col-span-2">Image URL<Input name="image" type="url" required /></label>
            {categoryMessage && <p role="status" className="text-sm sm:col-span-2">{categoryMessage}</p>}
            <Button variant="outline" className="sm:col-span-2">Save category</Button>
          </form>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-3xl">Products ({products.length})</h2>
        <div className="mt-5 divide-y divide-border border-y border-border">
          {products.map((product) => (
            <div key={product.id} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0"><p className="truncate font-medium">{product.name}</p><p className="mt-1 text-sm text-muted-foreground">₹{product.discount_price ?? product.price} · Stock {product.stock} · {product.active ? "Visible" : "Hidden"}</p><p className="mt-1 text-xs text-muted-foreground">{categories.find((category) => category.slug === product.category_slug)?.name}</p></div>
              <Button variant="outline" size="sm" onClick={() => edit(product)}>Edit</Button>
            </div>
          ))}
          {!products.length && <p className="py-8 text-sm text-muted-foreground">No products yet. Add the first product using the form.</p>}
        </div>
      </section>
    </div>
  );
}
