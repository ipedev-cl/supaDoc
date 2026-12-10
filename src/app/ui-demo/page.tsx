import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Toaster } from "@/components/ui/sonner";

export const metadata = { title: "UI demo", robots: { index: false } };

export default function UiDemo() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Componentes UI</h1>
      <div className="space-y-2">
        <Label htmlFor="demo">Etiqueta</Label>
        <Input id="demo" placeholder="Input" />
      </div>
      <Dialog>
        <DialogTrigger render={<Button />}>Abrir dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog de prueba</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Documento</TableHead>
            <TableHead>Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Receta</TableCell>
            <TableCell>Vigente</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Toaster />
    </main>
  );
}
