import type { NavigationProp, ParamListBase } from '@react-navigation/native';

/** Walk up navigators until we can reset to Login (root stack). */
export function resetToLogin(navigation: NavigationProp<ParamListBase>) {
  let nav: NavigationProp<ParamListBase> | undefined = navigation;
  while (nav) {
    const names = nav.getState().routeNames;
    if (names.includes('Login')) {
      nav.reset({ index: 0, routes: [{ name: 'Login' }] });
      return;
    }
    nav = nav.getParent() ?? undefined;
  }
}

/** @deprecated Use resetToLogin */
export const resetToLanding = resetToLogin;
