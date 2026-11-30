import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { getCatalog } from "@/lib/data";
import { whatsappContactUrl } from "@/lib/commerce";
import { StoreInfoCard, StoreInfoPage } from "@/components/store-info-page";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const { settings } = await getCatalog();
  const supportUrl = whatsappContactUrl(
    settings.whatsapp_number,
    "Hi, I have a question about my account data and privacy.",
  );

  return (
    <StoreInfoPage
      eyebrow="Privacy"
      title="Your information, handled with care"
      description="We use the details you share to manage your account, fulfill orders, verify payments, and help with customer support."
    >
      <StoreInfoCard title="Information used">
        <p>
          This can include your account email, name, phone number, delivery address, order details, and payment method.
          If you pay by UPI, a payment proof image is also submitted for verification.
        </p>
      </StoreInfoCard>
      <StoreInfoCard title="How it is protected">
        <p>
          Account and order data are stored using Supabase. Customers can access their own orders after signing in;
          store administrators can access order information to manage purchases. UPI payment proof images are kept
          private and are available to store administrators for verification.
        </p>
      </StoreInfoCard>
      <StoreInfoCard title="Your browser and other services">
        <p>
          Your shopping bag is saved in this browser so it is available as you browse. If you contact the store through
          WhatsApp, that conversation is handled by WhatsApp and subject to its privacy terms.
        </p>
      </StoreInfoCard>
      <StoreInfoCard title="Questions or account requests">
        <p>
          This site does not currently offer a self-service account deletion control. Contact the store for help with
          account or privacy requests.
        </p>
        {supportUrl ? (
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#302c29] px-5 py-3 text-sm text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <MessageCircle size={16} aria-hidden="true" />
            Ask us on WhatsApp
          </a>
        ) : (
          <p className="mt-3">WhatsApp support is not configured at the moment.</p>
        )}
      </StoreInfoCard>
    </StoreInfoPage>
  );
}
