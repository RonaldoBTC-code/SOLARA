const remoteOrigin = document.getElementById('root')?.dataset.assetOrigin

export function storefrontAsset(path: string) {
  return remoteOrigin && path.startsWith('/') && !path.startsWith('//')
    ? new URL(path, remoteOrigin).href
    : path
}
