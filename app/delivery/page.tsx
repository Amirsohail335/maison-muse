import type { Metadata } from "next";
import { getCatalog } from "@/lib/data";
import { StoreInfoCard, StoreInfoPage } from "@/components/store-info-page";
import { formatDeliveryLocation } from "@/lib/validation";

export const metadata: Metadata = { title: "Delivery information" };

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default async function DeliveryPage() {
  const { settings } = await getCatalog();
  const paymentMethods = [
    settings.upi_id ? "UPI" : null,
    settings.whatsapp_number ? "WhatsApp order confirmation" : null,
    settings.cod_enabled ? "Cash on delivery" : null,
  ].filter((method): method is string => method !== null);

  return (
    <StoreInfoPage
      eyebrow="Delivery"
      title="From our store to your door"
      description="Here is what to expect when your order is on its way."
    >
      <StoreInfoCard title="Dispatch">
        <p>Orders are dispatched within 24 hours.</p>
        <p className="mt-3">Delivery time after dispatch can vary by destination.</p>
      </StoreInfoCard>
      <StoreInfoCard title="Delivery charges">
        {settings.free_delivery_threshold === 0 ? (
          <p>Delivery is free on every order.</p>
        ) : (
          <p>Delivery is free on orders of {inr.format(settings.free_delivery_threshold)} or more.</p>
        )}
        {settings.delivery_charge === 0 ? (
          <p className="mt-3">There is no delivery charge below the free-delivery threshold.</p>
        ) : (
          <p className="mt-3">
            Orders below the threshold have a delivery charge of {inr.format(settings.delivery_charge)}.
          </p>
        )}
      </StoreInfoCard>
      <StoreInfoCard title="Delivery locations">
        {settings.delivery_locations.length ? (
          <ul className="list-inside list-disc space-y-2">
            {settings.delivery_locations.map((location) => (
              <li key={location}>{formatDeliveryLocation(location)}</li>
            ))}
          </ul>
        ) : (
          <p>Delivery locations have not been configured yet. Please contact the store to check availability.</p>
        )}
      </StoreInfoCard>
      <StoreInfoCard title="Payment at checkout">
        {paymentMethods.length ? (
          <p>Available payment options: {paymentMethods.join(", ")}.</p>
        ) : (
          <p>No payment methods are currently configured. Please check back before placing an order.</p>
        )}
      </StoreInfoCard>
      <StoreInfoCard title="Need help with an order?">
        <p>Keep your order number handy when contacting the store about delivery.</p>
      </StoreInfoCard>
    </StoreInfoPage>
  );
}
