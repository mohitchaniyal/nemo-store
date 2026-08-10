const WHATSAPP_NUMBER = "916396761002";
const WHATSAPP_MESSAGE = "Hi! I'd like to know more about The Nimo Store.";

export default function WhatsAppFloat() {
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact us on WhatsApp"
      title="Contact us on WhatsApp"
      className="fixed z-[60] right-4 bottom-[72px] md:right-6 md:bottom-6 group"
    >
      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 hidden sm:block whitespace-nowrap rounded-full border border-gray-100 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 shadow-md opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        Contact us on WhatsApp
      </span>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-green-500/30 ring-2 ring-white transition-transform hover:scale-105 active:scale-95">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.139-1.633-.807-1.886-.899-.253-.093-.437-.139-.62.139-.184.278-.713.899-.873 1.084-.16.184-.32.208-.597.07-.277-.139-1.17-.431-2.229-1.373-.824-.735-1.381-1.643-1.542-1.921-.16-.278-.017-.428.122-.566.125-.124.278-.323.417-.485.139-.161.185-.278.278-.463.093-.184.046-.347-.023-.485-.07-.139-.62-1.495-.85-2.047-.224-.539-.451-.466-.62-.475l-.528-.01c-.184 0-.485.069-.737.347-.253.278-.966.943-.966 2.3 0 1.357.99 2.667 1.127 2.851.139.184 2.184 3.335 5.292 4.678.74.32 1.318.51 1.768.653.743.237 1.42.203 1.955.123.596-.09 1.633-.668 1.865-1.313.23-.645.23-1.198.161-1.313-.069-.114-.253-.184-.55-.323m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
        </svg>
      </span>
    </a>
  );
}
