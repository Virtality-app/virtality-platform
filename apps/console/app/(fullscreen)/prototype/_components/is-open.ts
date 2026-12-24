// PROTOTYPE: throwaway. Where the prototype can be opened: locally and on PR
// previews. Staging deploys from dev and may count as a preview on Vercel, so
// that branch is left out by name.
export const isPrototypeOpen = (env: Record<string, string | undefined>) =>
  env.NODE_ENV !== 'production' ||
  (env.VERCEL_ENV === 'preview' &&
    Boolean(env.VERCEL_GIT_COMMIT_REF) &&
    !['dev', 'main'].includes(env.VERCEL_GIT_COMMIT_REF ?? ''))
