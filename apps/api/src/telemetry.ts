import type { Env } from '@rentalos-website/env';

/**
 * Starts OpenTelemetry export to Azure Application Insights when
 * APPLICATIONINSIGHTS_CONNECTION_STRING is set; otherwise does nothing.
 * Call before importing the Nest application so HTTP and Express are instrumented.
 */
export async function startTelemetry(env: Env): Promise<boolean> {
  const connectionString = env.APPLICATIONINSIGHTS_CONNECTION_STRING;
  if (connectionString === undefined) return false;
  const { useAzureMonitor } = await import('@azure/monitor-opentelemetry');
  useAzureMonitor({ azureMonitorExporterOptions: { connectionString } });
  return true;
}
