import { use } from "react";
import { type Dictionary, getDictionary } from "@/lib/i18n";

// Versión de servidor de useDictionary(). package.json elige entre esta y la de
// dictionary-provider.tsx según dónde se dibuje el componente: así el mismo
// casete o la misma caja sirven en una página y en la vista previa de un formulario.
export const useDictionary = (): Dictionary => use(getDictionary());
