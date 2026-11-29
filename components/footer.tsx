export function Footer({ storeName }: { storeName: string }) {
  return (
    <footer className="mt-20 border-t border-border bg-[#f4efe8]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-3 lg:px-8">
        <div><p className="font-serif text-xl">{storeName}</p><p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">Thoughtfully chosen pieces for everyday rituals.</p></div>
        <div><p className="mb-3 text-xs uppercase tracking-[0.2em]">Shop</p><p className="text-sm">Clothing</p><p className="mt-2 text-sm">Bags & Accessories</p><p className="mt-2 text-sm">Jewellery</p></div>
        <div><p className="mb-3 text-xs uppercase tracking-[0.2em]">Information</p><p className="text-sm">Delivery</p><p className="mt-2 text-sm">Returns</p><p className="mt-2 text-sm">Privacy</p></div>
      </div>
      <div className="border-t border-border px-5 py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} {storeName}</div>
    </footer>
  );
}

