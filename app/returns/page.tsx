import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getCatalog } from "@/lib/data";
import { whatsappContactUrl } from "@/lib/commerce";
import { StoreInfoCard, StoreInfoPage } from "@/components/store-info-page";

export const metadata: Metadata = { title: "Returns" };

export default async function ReturnsPage() {
  const { settings } = await getCatalog();
  const supportUrl = whatsappContactUrl(
    settings.whatsapp_number,
    "Hi, I'd like to request a return. My order ID is: ",
  );

  return (
    <StoreInfoPage
      eyebrow="Returns"
      title="A little more peace of mind"
      description="If something is not quite right, contact us within 7 days of receiving your order to start a return request."
    >
      <StoreInfoCard title="How to start">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Find your order number in <Link href="/account" className="text-primary underline underline-offset-4">My account</Link>.
          </li>
          <li>Message us with your order number and the item you would like to return.</li>
          <li>Our team will confirm the next steps for your request.</li>
        </ol>
      </StoreInfoCard>
      <StoreInfoCard title="Start a return request">
        {supportUrl ? (
          <>
            <p>Use WhatsApp to share your order details with the store.</p>
            <a
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#302c29] px-5 py-3 text-sm text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <MessageCircle size={16} aria-hidden="true" />
              Contact us on WhatsApp
            </a>
          </>
        ) : (
          <p>WhatsApp support is not configured at the moment. Please check back soon.</p>
        )}
      </StoreInfoCard>
      <div className="sm:col-span-2">
        <StoreInfoCard title="Before sending an item">
          <p>Please wait for our team to confirm the next steps before shipping an item back.</p>
        </StoreInfoCard>
      </div>
    </StoreInfoPage>
  );
}
