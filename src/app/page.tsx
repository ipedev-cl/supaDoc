const features = [
  {
    title: "Todo en un solo lugar",
    text: "Certificados, licencias, recetas y permisos digitalizados, organizados por tipo.",
  },
  {
    title: "Control de vigencia",
    text: "Fechas de expiración opcionales y avisos por correo antes de que venzan.",
  },
  {
    title: "Compartición segura",
    text: "Permisos por usuario y grupo, y enlaces temporales que puedes revocar.",
  },
];

import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-12 px-6 py-16">
      <section className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">SupaDoc</h1>
        <p className="max-w-2xl text-lg text-neutral-600 dark:text-neutral-400">
          Plataforma para administrar tus documentos digitalizados, controlar su
          vigencia y compartirlos de forma segura.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
            Iniciar sesión
          </Link>
          <Link href="/register" className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700">
            Crear cuenta
          </Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((f) => (
          <article
            key={f.title}
            className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800"
          >
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{f.text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
