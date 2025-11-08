export type AppContentRoute =
  | 'Welcome'
  | 'Login'
  | 'Dashboard'
  | 'Challenge'
  | 'Badge'
  | 'MentalHealth'
  | 'WellnessReferrals';

export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Home: undefined;
  Dashboard: undefined;
  Challenge: undefined;
  Badge: undefined;
  MentalHealth: undefined;
  WellnessReferrals: undefined;
  HealthConnectInstall: { nextRoute: AppContentRoute };
  HealthDebug: undefined;
};
