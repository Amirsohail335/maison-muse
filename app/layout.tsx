import type { Metadata } from "next";
import "./globals.css";
import { getCatalog, getViewer } from "@/lib/data";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { WhatsAppChat } from "@/components/whatsapp-chat";
import { RegisterServiceWorker } from "@/components/register-service-worker";

export const metadata: Metadata = {
  title: { default: "Maison & Muse", template: "%s | Maison & Muse" },
  description: "Thoughtfully chosen pieces for everyday life.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [{ settings, categories }, viewer] = await Promise.all([getCatalog(), getViewer()]);
  return (
    <html lang="en">
      <body id="top" className="min-h-screen font-sans" suppressHydrationWarning>
        <Header
          storeName={settings.store_name}
          categories={categories}
          viewer={viewer}
          freeDeliveryThreshold={settings.free_delivery_threshold}
          codEnabled={settings.cod_enabled}
        />
        <main className="min-h-[70vh]">{children}</main>
        <Footer
          storeName={settings.store_name}
          categories={categories}
          whatsappNumber={settings.whatsapp_number}
        />
        <WhatsAppChat number={settings.whatsapp_number} />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}

