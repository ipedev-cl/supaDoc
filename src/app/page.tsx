import Link from "next/link";
import { BellRing, FolderLock, Link2, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/logo";

const features = [
  {
    icon: FolderLock,
    title: "Todo en un solo lugar",
    text: "Certificados, licencias, recetas y permisos digitalizados, ordenados por tipo y siempre privados.",
  },
  {
    icon: BellRing,
    title: "Nunca se te vence nada",
    text: "Fecha de expiración opcional y un aviso por correo antes de que llegue el día.",
  },
  {
    icon: Users,
    title: "Con quien tú decidas",
    text: "Comparte con personas o grupos y elige qué puede hacer cada uno con el documento.",
  },
  {
    icon: Link2,
    title: "Enlaces que caducan",
    text: "Envía un enlace temporal a quien no tiene cuenta y revócalo cuando quieras.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo className="text-lg" />
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          Iniciar sesión
        </Link>
      </header>

      <main className="flex-1">
        <section className="bg-gradient-to-b from-secondary/70 to-background">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 sm:py-28">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Tus documentos importantes, <span className="text-primary">ordenados y bajo control</span>
            </h1>
            <p className="max-w-xl text-lg text-pretty text-muted-foreground">
              Guarda tus certificados y licencias, sabe cuándo vencen y compártelos de forma segura.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className={buttonVariants({ size: "lg" })}>
                Crear cuenta gratis
              </Link>
              <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Ya tengo cuenta
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-4 px-4 py-12 sm:grid-cols-2 sm:px-6">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-xl border bg-card p-5 shadow-xs">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon className="size-5" />
              </div>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">SupaDoc</footer>
    </div>
  );
}
