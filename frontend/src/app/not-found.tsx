import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold tracking-wide" aria-hidden="true">
        404
      </p>
      <h1 className="mt-3 text-3xl font-bold">
        পৃষ্ঠাটি পাওয়া যায়নি / Page not found
      </h1>
      <p className="mt-4 text-base leading-relaxed">
        আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি নেই বা সরানো হয়েছে। / The page you are
        looking for does not exist or has been moved.
      </p>
      <Link href="/" className="btn-primary mt-8 inline-flex items-center px-6">
        হোমে ফিরুন / Back to home
      </Link>
    </section>
  );
}
