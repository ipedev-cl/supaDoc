import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
import { UploadForm } from "@/components/upload-form";

export const metadata = { title: "Subir documento · SupaDoc" };

export default function NewDocumentPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Subir documento" description="PDF o imagen de hasta 50 MB. Se guarda en privado." />
      <SectionCard>
        <UploadForm />
      </SectionCard>
    </div>
  );
}
