// Página estática de servidor: texto legal sin JavaScript de animaciones (carga más rápido).
// Contenido alineado con lo que hace la app de verdad. Recomendado: revisión por un abogado.
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

import { LegalLanguageNotice } from "@/components/legal-language-notice";

const CONTACT = "hola@capitalfourge.com";
const UPDATED = { iso: "2026-12-10", label: "10 de diciembre de 2026" };

function Mail() {
  return (
    <a href={`mailto:${CONTACT}`} className="text-emerald-200 hover:underline">
      {CONTACT}
    </a>
  );
}

export default function PrivacyPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-dashboard px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-25" />

      <div className="relative mx-auto max-w-4xl">
        <div className="mb-8">
          <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-300/10 text-emerald-200">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <p className="eyebrow">Política de Tratamiento de Datos Personales</p>
              <LegalLanguageNotice />
              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">Cómo tratamos tus datos.</h1>
            </div>
          </div>
        </div>

        <div className="panel space-y-8 p-8">
          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">1. Responsable del tratamiento</h2>
            <p className="leading-7 text-slate-300">
              Capital Fourge (en adelante, &ldquo;la Plataforma&rdquo;), proyecto de Fourge con domicilio en Barranquilla, Colombia.
              Contacto para todo lo relacionado con tus datos: <Mail />.
            </p>
            <p className="mt-3 leading-7 text-slate-300">
              Esta política se rige por la Ley Estatutaria 1581 de 2012 y el Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015) de la República de Colombia.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">2. Datos que tratamos</h2>
            <ul className="list-inside list-disc space-y-3 leading-7 text-slate-300">
              <li><strong>Datos de cuenta:</strong> correo electrónico, nombre de usuario y contraseña (guardada cifrada con bcrypt, nunca en texto plano).</li>
              <li><strong>Datos de uso:</strong> portafolios, operaciones simuladas, órdenes y preferencias como el idioma.</li>
              <li><strong>Datos técnicos:</strong> dirección IP, tipo de navegador y registros de seguridad del servidor.</li>
              <li><strong>No tratamos:</strong> datos bancarios, tarjetas, documentos de identidad, claves de brókers ni datos sensibles.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">3. Finalidades y autorización</h2>
            <p className="mb-3 leading-7 text-slate-300">Tratamos tus datos para:</p>
            <ul className="list-inside list-disc space-y-3 leading-7 text-slate-300">
              <li>Crear y mantener tu cuenta y prestar el servicio educativo de simulación.</li>
              <li>Proteger la Plataforma frente a abusos, fraudes y ataques.</li>
              <li>Mostrar en el ranking público los portafolios que tú decidas hacer públicos (solo nombre del portafolio, activos y rendimiento).</li>
              <li>Medir el rendimiento técnico del sitio de forma agregada para mejorarlo.</li>
            </ul>
            <p className="mt-3 leading-7 text-slate-300">
              Al crear tu cuenta nos das tu autorización previa, expresa e informada para este tratamiento, como exige la Ley 1581 de 2012.
              Puedes revocarla en cualquier momento escribiendo a <Mail />.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">4. Encargados y transferencias</h2>
            <p className="mb-3 leading-7 text-slate-300">
              No vendemos ni alquilamos tus datos. Para operar la Plataforma usamos proveedores de alojamiento e infraestructura que tratan datos por cuenta nuestra
              (Vercel, Cloudflare, Oracle Cloud, Supabase, Upstash, MongoDB Atlas, Render y Google para la analítica). Varios tienen servidores fuera de Colombia, por lo que tus datos pueden
              transmitirse internacionalmente, siempre con fines de alojamiento y con las medidas de seguridad de cada proveedor.
            </p>
            <p className="leading-7 text-slate-300">También podremos entregar datos a autoridades cuando una ley o una orden judicial lo exija.</p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">5. Conservación</h2>
            <p className="leading-7 text-slate-300">
              Conservamos tus datos mientras tengas una cuenta activa. Si pides eliminarla, borraremos o anonimizaremos tus datos personales,
              salvo lo que debamos guardar por obligación legal.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">6. Tus derechos (habeas data)</h2>
            <p className="mb-3 leading-7 text-slate-300">Según el artículo 8 de la Ley 1581 de 2012, puedes:</p>
            <ul className="list-inside list-disc space-y-2 leading-7 text-slate-300">
              <li>Conocer, actualizar y rectificar tus datos.</li>
              <li>Solicitar prueba de la autorización que nos diste.</li>
              <li>Ser informado sobre el uso que les damos.</li>
              <li>Revocar la autorización y pedir la supresión de tus datos.</li>
              <li>Acceder gratuitamente a tus datos.</li>
              <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
            </ul>
            <p className="mt-3 leading-7 text-slate-300">
              Para ejercerlos, escribe a <Mail /> con el asunto &ldquo;Habeas data&rdquo;. Respondemos las consultas en máximo 10 días hábiles y los reclamos
              en máximo 15 días hábiles, como establece la ley.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">7. Seguridad</h2>
            <p className="leading-7 text-slate-300">
              Toda la comunicación va cifrada por HTTPS. Las contraseñas se guardan con bcrypt, las sesiones usan tokens con caducidad y el inicio de sesión
              tiene límite de intentos. Ningún sistema es infalible: si detectamos un incidente que afecte tus datos, te lo comunicaremos y lo reportaremos a la SIC
              cuando corresponda.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">8. Cookies y medición</h2>
            <ul className="list-inside list-disc space-y-2 leading-7 text-slate-300">
              <li><strong>Necesarias:</strong> mantener tu sesión iniciada y recordar tu idioma.</li>
              <li><strong>Seguridad:</strong> Cloudflare usa cookies técnicas para proteger el sitio frente a bots y ataques.</li>
              <li>
                <strong>Rendimiento:</strong> usamos Vercel Speed Insights, que mide la velocidad de carga de forma agregada y sin cookies.
              </li>
              <li>
                <strong>Analítica:</strong> usamos Google Tag Manager y Google Analytics para saber qué páginas se visitan y cómo se usa la Plataforma.
                Google guarda cookies propias de este sitio (por ejemplo, <code>_ga</code>). Puedes bloquearlas en tu navegador o con el complemento de
                exclusión de Google Analytics.
              </li>
            </ul>
            <p className="mt-3 leading-7 text-slate-300">No usamos cookies de publicidad.</p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">9. Menores de edad</h2>
            <p className="leading-7 text-slate-300">La Plataforma es para mayores de 18 años. No recopilamos a sabiendas datos de menores.</p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">10. Cambios en esta política</h2>
            <p className="leading-7 text-slate-300">
              Publicaremos cualquier cambio en esta página con su fecha de actualización. Si cambian las finalidades del tratamiento, te pediremos una nueva autorización.
              Última actualización: <time dateTime={UPDATED.iso}>{UPDATED.label}</time>.
            </p>
          </section>
        </div>

        <div className="mt-10 text-center">
          <Link href="/" className="inline-flex items-center gap-2 font-medium text-white transition hover:text-emerald-200">
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
