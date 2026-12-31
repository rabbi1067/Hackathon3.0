export default function Loading() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center"
    >
      <p className="text-lg font-semibold">
        লোড হচ্ছে… / Loading…
      </p>
      <p className="mt-2 text-base">
        অনুগ্রহ করে একটু অপেক্ষা করুন। / Please wait a moment.
      </p>
    </section>
  );
}
