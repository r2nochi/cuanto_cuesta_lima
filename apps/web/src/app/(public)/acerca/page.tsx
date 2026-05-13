export const metadata = {
  title: 'Acerca de',
  description: 'Qué es Cuánto Cuesta Lima y por qué existe.',
};

export default function AcercaPage() {
  return (
    <article className="prose prose-slate mx-auto max-w-2xl py-8">
      <h1>¿Qué es esto?</h1>
      <p>
        <b>Cuánto Cuesta Lima</b> es una plataforma cívica donde los limeños reportan y
        consultan precios reales de productos básicos (alimentos, combustibles, gas,
        pasajes) en mercados, supermercados, bodegas y grifos de toda Lima Metropolitana.
      </p>

      <h2>Por qué existe</h2>
      <p>
        La inflación callejera no se siente igual en todos lados. El INEI publica un
        índice mensual general, pero no te dice cuánto subió el pollo en{' '}
        <i>tu mercado</i> esta semana. Esta app cruza data pública de supermercados
        online con reportes de la comunidad para mostrarte la realidad de tu zona.
      </p>

      <h2>Cómo funciona</h2>
      <ul>
        <li>Eliges los productos que compras frecuente (tu canasta).</li>
        <li>
          Te mostramos el precio mediano de los últimos 7 días en tu distrito —
          con data de usuarios y scraper.
        </li>
        <li>
          Si quieres ayudar, tomas foto del precio en la bodega o mercado, captura GPS,
          eliges el producto. 15 segundos. Ganas puntos.
        </li>
        <li>
          Los reportes con desviación &gt; 40% vs. la mediana entran a moderación
          automáticamente.
        </li>
      </ul>

      <h2>¿Es gratis?</h2>
      <p>Sí. Para siempre.</p>

      <h2>¿Cómo te financias?</h2>
      <p>
        Anuncios (cuando tengamos volumen), patrocinios de mercados/bodegas que quieran
        aparecer destacados, y venta de reportes mensuales agregados (sin datos
        personales) a medios y consultoras.
      </p>

      <h2>Contacto</h2>
      <p>
        <a href="mailto:contacto@cuantocuesta.pe">contacto@cuantocuesta.pe</a>
      </p>
    </article>
  );
}
