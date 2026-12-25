const accountScreen = '/account'
let lastScreen = '/'

export function rememberScreen(pathname: string) {
  if (pathname !== accountScreen) lastScreen = pathname
}

export function readLastScreen() {
  return lastScreen
}
