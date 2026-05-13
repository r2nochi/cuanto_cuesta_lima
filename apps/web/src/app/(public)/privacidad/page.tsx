export const metadata = {
  title: 'Política de privacidad',
  description: 'Cómo Cuánto Cuesta Lima recolecta, usa y protege tus datos.',
};

export default function PrivacyPage() {
  return (
    <article className="prose prose-slate mx-auto max-w-2xl py-8">
      <h1>Política de privacidad</h1>
      <p className="text-sm text-ink-muted">
        Última actualización: {new Date().getFullYear()}
      </p>

      <h2>Quién maneja tus datos</h2>
      <p>
        Cuánto Cuesta Lima es operado por (REGISTRA AQUÍ la entidad / persona responsable
        con RUC o DNI). Esta política aplica a la app móvil para Android y al sitio web{' '}
        <code>cuantocuesta.pe</code>.
      </p>

      <h2>Qué datos recolectamos</h2>
      <ul>
        <li>
          <b>Email y contraseña</b> al crear cuenta. La contraseña se almacena hasheada por
          Supabase Auth — no la vemos.
        </li>
        <li>
          <b>Nombre que eliges mostrar</b> (display name). Puede ser tu nombre real o un
          alias.
        </li>
        <li>
          <b>Ubicación GPS</b> al momento exacto de reportar un precio. No rastreamos tu
          ubicación en segundo plano.
        </li>
        <li>
          <b>Foto del precio</b> que tomas con la cámara o eliges de tu galería. Se almacena
          en Cloudinary.
        </li>
        <li>
          <b>Distrito de residencia</b> que eliges manualmente en tu perfil (opcional).
        </li>
        <li>
          <b>Identificadores técnicos</b>: tu UUID generado por Supabase, IP del request,
          fecha y hora. Usados para auditoría y combate de spam.
        </li>
      </ul>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Mostrarte tu canasta personal con precios medianos de tu zona.</li>
        <li>
          Publicar los reportes en el mapa público compartido por toda la comunidad. La{' '}
          <b>identidad del reportante nunca se muestra públicamente</b>.
        </li>
        <li>Detectar y bloquear reportes fraudulentos o spam.</li>
        <li>
          Generar reportes mensuales agregados de inflación callejera (sin datos
          personales) para medios, investigadores y entidades.
        </li>
      </ul>

      <h2>Con quién los compartimos</h2>
      <ul>
        <li>
          <b>Supabase</b> (proveedor de base de datos): almacena tu cuenta y reportes.
        </li>
        <li>
          <b>Cloudinary</b> (proveedor de imágenes): almacena las fotos que subes.
        </li>
        <li>
          <b>Vercel</b> (hosting web): sirve el sitio.
        </li>
        <li>
          <b>Google AdMob</b> (solo si los anuncios están activos): puede recopilar
          identificadores publicitarios del dispositivo según su propia política.
        </li>
      </ul>
      <p>
        <b>No vendemos tus datos personales.</b> Los datos agregados (sin identidad) sí
        pueden ofrecerse como reportes a terceros (medios, marcas, consultoras).
      </p>

      <h2>Cuánto tiempo guardamos los datos</h2>
      <ul>
        <li>Tu cuenta: hasta que pidas eliminarla.</li>
        <li>Tus reportes: indefinidamente (son data pública agregada).</li>
        <li>Fotos: 2 años desde el reporte (luego se borran automáticamente).</li>
        <li>Logs técnicos: 90 días.</li>
      </ul>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedir copia, corrección o eliminación de tus datos personales escribiendo a{' '}
        <a href="mailto:privacidad@cuantocuesta.pe">privacidad@cuantocuesta.pe</a>. Te
        respondemos en máximo 15 días.
      </p>

      <h2>Cambios a esta política</h2>
      <p>
        Si cambia algo material, te notificamos por email y en la app. La fecha de última
        actualización al inicio de esta página siempre refleja la versión vigente.
      </p>

      <h2>Contacto</h2>
      <p>
        ¿Dudas? Escríbenos a{' '}
        <a href="mailto:contacto@cuantocuesta.pe">contacto@cuantocuesta.pe</a>.
      </p>
    </article>
  );
}
