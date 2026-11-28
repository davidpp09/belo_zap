// Ruta del servidor: la key del proveedor de IA vive solo aquí (variables de entorno). Lógica en lib/ia/servidor.
import { proveedorServidor } from "@/lib/ia/servidor/fabrica";
import { manejarInterpretar } from "@/lib/ia/servidor/rutas";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  return manejarInterpretar(req, proveedorServidor());
}
