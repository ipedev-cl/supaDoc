import { UploadForm } from "@/components/upload-form";

export const metadata = { title: "Subir documento · SupaDoc" };

export default function NewDocumentPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Subir documento</h1>
      <UploadForm />
    </div>
  );
}
