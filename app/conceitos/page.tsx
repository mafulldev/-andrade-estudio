// /conceitos foi unido ao Portfólio. Os estudos de caso continuam em
// /conceitos/<slug>.

import { permanentRedirect } from "next/navigation";

export default function PaginaConceitos() {
  permanentRedirect("/portfolio#sistemas");
}
