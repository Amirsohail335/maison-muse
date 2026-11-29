import { MessageCircle } from "lucide-react";

export function WhatsAppChat({ number }: { number: string }) {
  if (!/^[1-9]\d{7,14}$/.test(number)) return null;

  const text = encodeURIComponent("Hi, I have a question about your products.");
  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-[#20bd5a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
    >
      <MessageCircle size={19} aria-hidden="true" />
      <span>WhatsApp Chat</span>
    </a>
  );
}
