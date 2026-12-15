import { resourceFromAttributes } from '@opentelemetry/resources'

export const DEFAULT_SERVICE_NAMESPACE = 'virtality'

export type ServiceIdentity = {
  serviceName: string
  serviceNamespace: string
  serviceVersion: string
  deploymentEnvironment: string
}

export function getDeploymentEnvironment() {
  return (
    process.env.OTEL_DEPLOYMENT_ENVIRONMENT ??
    process.env.ENV ??
    process.env.NODE_ENV ??
    'development'
  )
}

/**
 * The deployed commit. `SERVICE_VERSION` is set by our Docker builds, the
 * other two by Vercel and Koyeb.
 */
function getDeployedCommit() {
  return (
    process.env.SERVICE_VERSION ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.KOYEB_GIT_SHA ||
    undefined
  )
}

export function resolveServiceIdentity(options: {
  serviceName: string
  serviceNamespace?: string
  serviceVersion?: string
}): ServiceIdentity {
  return {
    serviceName: options.serviceName,
    serviceNamespace: options.serviceNamespace ?? DEFAULT_SERVICE_NAMESPACE,
    serviceVersion:
      options.serviceVersion ??
      getDeployedCommit() ??
      process.env.npm_package_version ??
      '0.0.0',
    deploymentEnvironment: getDeploymentEnvironment(),
  }
}

// Same names for logs and metrics so Loki stream labels and Prometheus
// series labels line up (service_name, deployment_environment_name, …).
function describeService(identity: ServiceIdentity) {
  return {
    'service.name': identity.serviceName,
    'service.namespace': identity.serviceNamespace,
    'deployment.environment.name': identity.deploymentEnvironment,
  }
}

export function createServiceResource(identity: ServiceIdentity) {
  return resourceFromAttributes({
    ...describeService(identity),
    'service.version': identity.serviceVersion,
  })
}

// No version here: it would be a label on every series, and each deploy would
// start new ones, whose first requests `increase()` does not count.
export function createMetricsResource(identity: ServiceIdentity) {
  return resourceFromAttributes(describeService(identity))
}
