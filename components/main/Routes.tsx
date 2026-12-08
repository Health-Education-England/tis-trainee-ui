import { Suspense } from "react";
import { Switch, Route, Redirect, useLocation } from "react-router-dom";
import { UserFeaturesType } from "../../models/FeatureFlags";
import PageNotFound from "../common/PageNotFound";
import Loading from "../common/Loading";
import { ErrorBoundary } from "../common/ErrorBoundary";
import Home from "../home/Home";
import { useAppSelector } from "../../redux/hooks/hooks";
import { lazyWithReload } from "../../utilities/LazyUtilities";

const ActionSummary = lazyWithReload(
  () => import("../actionSummary/ActionSummary")
);
const MFA = lazyWithReload(() => import("../authentication/setMfa/MFA"));
const Cct = lazyWithReload(() =>
  import("../forms/cct/Cct").then(m => ({ default: m.Cct }))
);
const CojView = lazyWithReload(
  () => import("../forms/conditionOfJoining/CojView")
);
const FormRPartA = lazyWithReload(
  () => import("../forms/form-builder/form-r/part-a/FormRPartA")
);
const FormRPartB = lazyWithReload(
  () => import("../forms/form-builder/form-r/part-b/FormRPartB")
);
const Ltft = lazyWithReload(() =>
  import("../forms/ltft/Ltft").then(m => ({ default: m.Ltft }))
);
const Notifications = lazyWithReload(() =>
  import("../notifications/Notifications").then(m => ({
    default: m.Notifications
  }))
);
const Placements = lazyWithReload(() =>
  import("../placements/Placements").then(m => ({ default: m.Placements }))
);
const Profile = lazyWithReload(() => import("../profile/Profile"));
const Programmes = lazyWithReload(() =>
  import("../programmes/Programmes").then(m => ({ default: m.Programmes }))
);
const OnboardingTracker = lazyWithReload(() =>
  import("../programmes/trackers/OnboardingTracker").then(m => ({
    default: m.OnboardingTracker
  }))
);
const Support = lazyWithReload(() => import("../support/Support"));

const Routes = () => {
  const userFeatures = useAppSelector(state => state.user.features);

  const { pathname } = useLocation();

  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<Loading />}>
        <Switch>
          {userFeatures.actions.enabled && (
            <Route exact path="/action-summary" component={ActionSummary} />
          )}
          <Route exact path="/home" component={Home} />
          {userFeatures.details.placements.enabled && (
            <Route exact path="/placements" component={Placements} />
          )}
          {userFeatures.details.programmes.enabled && (
            <Route exact path="/programmes" component={Programmes} />
          )}
          {userFeatures.details.programmes.enabled && (
            <Route
              exact
              path="/programmes/:id/onboarding-tracker"
              component={OnboardingTracker}
            />
          )}
          {userFeatures.details.programmes.conditionsOfJoining.enabled && (
            <Route exact path="/programmes/:id/sign-coj" component={CojView} />
          )}
          {userFeatures.details.profile.enabled && (
            <Route exact path="/profile" component={Profile} />
          )}
          {userFeatures.forms.formr.enabled && (
            <Route path="/formr-a" component={FormRPartA} />
          )}
          {userFeatures.forms.formr.enabled && (
            <Route path="/formr-b" component={FormRPartB} />
          )}
          <Route exact path="/support" component={Support} />
          <Route path="/mfa" component={MFA} />
          {userFeatures.notifications.enabled && (
            <Route path="/notifications" component={Notifications} />
          )}
          {userFeatures.cct.enabled && <Route path="/cct" component={Cct} />}
          {userFeatures.forms.ltft.enabled && (
            <Route path="/ltft" component={Ltft} />
          )}
          <Redirect exact path="/" to="/home" />
          <Route path="/*" component={PageNotFound} />
        </Switch>
      </Suspense>
    </ErrorBoundary>
  );
};

export default Routes;
